// Récupère les dernières miniatures YouTube et la première photo de chaque post Instagram.
// Lancé toutes les heures par GitHub (voir .github/workflows/site.yml). Aucune dépendance.
import { readFile, writeFile, mkdir, readdir, unlink } from 'node:fs/promises';
import { createHash, createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const RACINE = new URL('../', import.meta.url);
const ici = p => new URL(p, RACINE);
const YT = process.env.YT_BASE || 'https://www.youtube.com';
const YT_IMG = process.env.YT_IMG_BASE || 'https://i.ytimg.com';
const IG = process.env.IG_BASE || 'https://graph.instagram.com';
const JOUR = 864e5;

const reglages = JSON.parse(await readFile(ici('reglages.json'), 'utf8'));
const masquer = new Set(reglages.masquer), sansCredit = new Set(reglages.sansCredit);
const erreurs = [];
for (const d of ['site/media/youtube/', 'site/media/instagram/', 'etat/']) await mkdir(ici(d), { recursive: true }); // git ne garde pas les dossiers vides
const lire = async (p, defaut) => { try { return JSON.parse(await readFile(ici(p), 'utf8')) } catch { return defaut } };
const va = async url => {
  const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`réponse ${r.status}`); // jamais l'adresse : elle peut contenir le jeton
  return r;
};

/* ---------- images ---------- */
const taille = b => { // largeur et hauteur d'un JPEG
  for (let i = 2; i < b.length - 9;) {
    if (b[i] !== 0xff) { i++; continue }
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    i += 2 + b.readUInt16BE(i + 2);
  }
  return {};
};
const enregistrer = async (dossier, id, urls) => {
  for (const url of urls) {
    let r; try { r = await va(url) } catch { continue }
    const b = Buffer.from(await r.arrayBuffer());
    if (b[0] !== 0xff || b[1] !== 0xd8) continue; // seulement du JPEG
    const chemin = `media/${dossier}/${id}.jpg`, cible = ici('site/' + chemin);
    const avant = await readFile(cible).catch(() => null);
    if (!avant || !avant.equals(b)) await writeFile(cible, b);
    return { src: `${chemin}?v=${createHash('sha256').update(b).digest('hex').slice(0, 8)}`, ...taille(b) };
  }
  throw new Error(`image introuvable pour ${id}`);
};
const nettoyer = async (dossier, liste) => {
  const garde = new Set(liste.map(x => x.src.split('?')[0].split('/').pop()));
  for (const f of await readdir(ici(`site/media/${dossier}/`))) if (f.endsWith('.jpg') && !garde.has(f)) await unlink(ici(`site/media/${dossier}/${f}`));
};
const ecrire = async (nom, elements) => { // réécrit si le contenu change, ou une fois par semaine
  const p = `site/data/${nom}.json`, avant = await lire(p, null);
  if (avant && JSON.stringify(avant.elements) === JSON.stringify(elements) && Date.now() - Date.parse(avant.maj) < 7 * JOUR) return;
  await writeFile(ici(p), JSON.stringify({ maj: new Date().toISOString(), elements }, null, 1) + '\n');
};

/* ---------- YouTube : flux public, vidéos longues seulement (UULF = sans les Shorts) ---------- */
const xml = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const titreCourt = t => {
  const parts = t.replace(/#\S+/g, '').replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, '').split('|').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
  return parts.length > 1 && parts.at(-1).length >= 15 ? parts.at(-1) : parts[0] || 'Vidéo';
};
try {
  const flux = await (await va(`${YT}/feeds/videos.xml?playlist_id=UULF${reglages.youtube.chaine.slice(2)}`)).text();
  const liste = [];
  for (const [, e] of flux.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const id = e.match(/<yt:videoId>([\w-]{11})</)?.[1];
    if (!id || masquer.has(id) || liste.length >= reglages.youtube.maximum) continue;
    const titre = titreCourt(xml(e.match(/<title>([\s\S]*?)<\/title>/)?.[1] || ''));
    const image = await enregistrer('youtube', id, ['maxresdefault', 'sddefault', 'hqdefault'].map(q => `${YT_IMG}/vi/${id}/${q}.jpg`));
    liste.push({ id, date: e.match(/<published>([^<]{10})/)?.[1], fr: titre, en: titre, ...reglages.titres[id], ...image });
  }
  if (!liste.length) throw new Error('le flux est vide');
  await ecrire('videos', liste); await nettoyer('youtube', liste);
  console.log(`YouTube : ${liste.length} miniatures`);
} catch (e) { erreurs.push(`YouTube : ${e.message}. Les anciennes miniatures restent en ligne.`) }

/* ---------- Instagram : API officielle ---------- */
// Le jeton expire au bout de 60 jours. Il est renouvelé chaque semaine et gardé chiffré dans etat/jeton.json,
// avec une clé tirée du secret INSTAGRAM_TOKEN.
const secret = process.env.INSTAGRAM_TOKEN?.trim();
const cle = secret && createHash('sha256').update('site-frenchotaku:' + secret).digest();
const dechiffrer = async () => {
  const j = await lire('etat/jeton.json', null); if (!j) return null;
  try {
    const [iv, tag, data] = ['iv', 'tag', 'data'].map(k => Buffer.from(j[k], 'base64'));
    const d = createDecipheriv('aes-256-gcm', cle, iv); d.setAuthTag(tag);
    return { date: j.date, jeton: Buffer.concat([d.update(data), d.final()]).toString() };
  } catch { return null } // le secret a été remplacé : on repart du nouveau
};
const chiffrer = async jeton => {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', cle, iv), data = Buffer.concat([c.update(jeton), c.final()]);
  await writeFile(ici('etat/jeton.json'), JSON.stringify({ date: new Date().toISOString(), iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), data: data.toString('base64') }) + '\n');
};
const jetonActuel = async () => {
  const garde = await dechiffrer(), jeton = garde?.jeton || secret;
  if (garde && Date.now() - Date.parse(garde.date) < 7 * JOUR) return jeton;
  try {
    const r = await (await va(`${IG}/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(jeton)}`)).json();
    if (r.access_token) { await chiffrer(r.access_token); return r.access_token }
  } catch { console.log('Instagram : jeton pas encore renouvelable, on garde l’actuel') }
  return jeton;
};

// Les crédits viennent de la légende : « Cosplay : @compte », « Wig styled by @compte », ou un simple @compte.
const ROLES = /cosplay|mod[eè]le|model|edit|retouche|wig|perruque|ears|oreilles|costume|make ?up|maquillage|avec|with|props?|accessoires?/i;
export const lireCredits = (legende, moi) => {
  const avecArobase = legende.includes('@'), credits = [];
  for (const brut of legende.split('\n')) {
    const ligne = brut.replace(/#\S+/g, '').trim();
    if (!ligne || /^tags?\b/i.test(ligne)) continue;
    let qui = [...ligne.matchAll(/@([\w.]{2,30})/g)].map(m => m[1].replace(/\.$/, ''));
    let role = ligne.split(/@/)[0];
    if (!avecArobase) { // l'API retire parfois les @ : on lit alors « rôle : compte »
      const m = ligne.match(/^([^:]{2,40}):\s*([\w.]{2,30})\s*$/);
      if (!m || !ROLES.test(m[1])) continue;
      role = m[1]; qui = [m[2]];
    }
    qui = [...new Set(qui)].filter(q => q.toLowerCase() !== moi);
    if (!qui.length) continue;
    role = role.replace(/[^\p{L}\p{N}\s/&'’+-]/gu, '').replace(/\s+/g, ' ').trim();
    if (!role || role.length > 32) role = null;
    credits.push({ fr: role || 'Avec', en: role || 'With', qui });
  }
  return credits;
};
const code = lien => lien?.match(/\/(?:p|reel)\/([\w-]+)/)?.[1];

const photos = [];
for (const p of reglages.photos) {
  if (masquer.has(code(p.lien))) continue;
  const b = await readFile(ici('site/' + p.fichier));
  photos.push({ code: code(p.lien), lien: p.lien, date: p.date, titre: p.titre, lieu: p.lieu, credits: p.credits, alt: p.alt, src: p.fichier, ...taille(b) });
}
const deja = new Set(photos.map(p => p.code));
let igOk = !secret;
if (secret) try {
  const jeton = encodeURIComponent(await jetonActuel()), champs = 'id,caption,media_type,media_url,permalink,timestamp,children{media_type,media_url}';
  const demande = c => va(`${IG}/me/media?fields=${c}&limit=50&access_token=${jeton}`).then(r => r.json());
  const { data } = await demande(champs + ',alt_text').catch(() => demande(champs));
  for (const m of data) {
    const c = code(m.permalink);
    if (!c || deja.has(c) || masquer.has(c) || photos.length >= reglages.instagram.maximum) continue;
    const image = m.media_type === 'CAROUSEL_ALBUM' ? m.children?.data?.find(x => x.media_type === 'IMAGE')?.media_url : m.media_type === 'IMAGE' ? m.media_url : null;
    if (!image) continue; // reels et vidéos
    if (/#horssite\b/i.test(m.caption || '')) { console.log(`::notice::Photo ${c} non affichée : #horssite dans la légende.`); continue }
    const legende = m.caption || '', credits = lireCredits(legende, reglages.instagram.compte.toLowerCase());
    if (!credits.length && !sansCredit.has(c)) { console.log(`::notice::Photo ${c} non affichée : personne n’est crédité dans la légende.`); continue }
    const noms = credits.flatMap(x => x.qui).map(q => '@' + q).join(', ');
    const titre = legende.split('\n').map(l => l.replace(/[#@]\S+/g, '').replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, '').trim()).find(l => /\p{L}{3}/u.test(l) && l.length < 60 && !l.includes(':')) || null;
    try {
      photos.push({ code: c, lien: m.permalink, date: m.timestamp?.slice(0, 10), titre, lieu: legende.match(/📍\s*:?\s*(.{3,50})/u)?.[1]?.replace(/\s*[#@].*/, '').trim() || null, credits,
        alt: { fr: m.alt_text || `Photo${titre ? ` « ${titre} »` : ''}${noms ? `, avec ${noms}` : ''}`, en: m.alt_text || `Photo${titre ? ` “${titre}”` : ''}${noms ? `, with ${noms}` : ''}` },
        ...await enregistrer('instagram', c, [image]) });
    } catch (e) { erreurs.push(`Instagram : ${e.message}`) }
  }
  igOk = true;
} catch (e) { erreurs.push(`Instagram : ${e.message}. Les anciennes photos restent en ligne ; si cela continue, créez un nouveau jeton (voir LISEZMOI).`) }
if (igOk) {
  photos.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  await ecrire('photos', photos); await nettoyer('instagram', photos.filter(p => p.src.includes('/instagram/')));
  console.log(`Photos : ${photos.length}${secret ? '' : ' (Instagram pas encore relié)'}`);
}

for (const e of erreurs) console.log(`::warning::${e}`);
// Email seulement si la panne dure : les données sont réécrites au moins une fois par semaine quand tout va bien.
const derniere = Date.parse((await lire('site/data/videos.json', {})).maj) || 0;
const longue = erreurs.some(e => e.startsWith('Instagram')) || Date.now() - derniere > 10 * JOUR;
const alerter = erreurs.length > 0 && longue && new Date().getUTCHours() === 8; // une fois par jour au plus
if (process.env.GITHUB_OUTPUT) await writeFile(process.env.GITHUB_OUTPUT, `erreur=${alerter ? 'oui' : 'non'}\n`, { flag: 'a' });
