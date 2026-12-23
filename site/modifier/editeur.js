// Éditeur de textes : on clique sur un texte du site, on le change, puis on publie dans site/index.html sur GitHub.
// La clé d'accès reste en mémoire dans cet onglet : elle n'est ni enregistrée ni envoyée ailleurs que vers api.github.com.
const API = 'https://api.github.com/repos/frenchotaku/frenchotaku.github.io/contents/site/index.html';
const AUTEUR = { name: 'frenchotaku', email: '372133197+frenchotaku@users.noreply.github.com' };
const $ = s => document.querySelector(s), page = $('#page');
const LANGUES = ['fr', 'en'];
const changes = new Map(); // « numéro|langue » → { avant, apres }
let doc, choisi = null, jeton = '', publication = false;

const dire = t => { $('#etat').textContent = t };
const els = (n, l) => [...doc.querySelectorAll(`[data-t="${n}"]`)].filter(e => (e.getAttribute('lang') || '') === l);
const compter = () => {
  const n = new Set([...changes.keys()].map(k => k.split('|')[0])).size;
  $('#publier').disabled = $('#annuler').disabled = !n || publication;
  dire(n ? `${n} texte${n > 1 ? 's' : ''} modifié${n > 1 ? 's' : ''}, pas encore publié${n > 1 ? 's' : ''}.` : 'Clique sur un texte pour le changer.');
};
const ecrire = (n, l, texte) => {
  const k = `${n}|${l}`, cible = els(n, l); if (!cible.length) return;
  const avant = changes.get(k)?.avant ?? cible[0].textContent;
  for (const e of cible) e.textContent = texte;
  if (texte === avant) changes.delete(k); else changes.set(k, { avant, apres: texte });
  compter();
};

/* Choisir un texte */
const fermer = () => { choisi = null; $('#panneau').hidden = true; doc.querySelectorAll('.ed-choisi').forEach(e => e.classList.remove('ed-choisi')) };
const choisir = el => {
  fermer(); choisi = el.dataset.t;
  const seul = !el.getAttribute('lang');
  $('#c-en').hidden = seul; $('#c-fr label').textContent = seul ? 'Texte (le même dans les deux langues)' : 'Français';
  $('#fr').value = els(choisi, seul ? '' : 'fr')[0].textContent;
  if (!seul) $('#en').value = els(choisi, 'en')[0].textContent;
  doc.querySelectorAll(`[data-t="${choisi}"]`).forEach(e => e.classList.add('ed-choisi'));
  $('#panneau').hidden = false;
  $(!seul && el.lang === 'en' ? '#en' : '#fr').focus();
  el.scrollIntoView({ block: 'center' });
};
const saisie = id => () => { if (choisi) ecrire(choisi, $('#c-en').hidden ? '' : id, $('#' + id).value.replace(/\s*\n\s*/g, ' ').trim()) };
$('#fr').addEventListener('input', saisie('fr')); $('#en').addEventListener('input', saisie('en'));
$('#fermer').addEventListener('click', fermer);
$('#panneau').addEventListener('keydown', e => { if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey && e.target.matches('textarea'))) { e.preventDefault(); fermer() } });
$('#retablir').addEventListener('click', () => {
  for (const l of [...LANGUES, '']) { const c = changes.get(`${choisi}|${l}`); if (c) ecrire(choisi, l, c.avant) }
  choisir(els(choisi, doc.documentElement.lang)[0] || els(choisi, '')[0]);
});
$('#annuler').addEventListener('click', () => { for (const [k, c] of [...changes]) ecrire(...k.split('|'), c.avant); fermer() });

/* Aperçu : le vrai site, où un clic choisit un texte au lieu d'ouvrir un lien */
page.addEventListener('load', () => {
  doc = page.contentDocument; if (!doc?.querySelector('[data-t]')) return dire('Le site ne s’est pas chargé. Recharge la page.');
  const st = doc.createElement('style');
  st.textContent = '*,*::before,*::after{animation:none!important}[data-t]{cursor:pointer!important;border-radius:2px}[data-t]:hover{outline:2px dashed #f0a500!important;outline-offset:4px}.ed-choisi{outline:3px solid #f0a500!important;outline-offset:4px}';
  doc.head.append(st);
  doc.addEventListener('click', e => {
    if (e.target.closest('header')) return fermer(); // les onglets et FR/EN marchent normalement
    e.preventDefault(); e.stopImmediatePropagation();
    const lien = e.target.closest('a,button,label,summary');
    const dedans = z => [...z.querySelectorAll('[data-t]')].filter(x => x.getClientRects().length);
    const autour = dedans(e.target); // clic juste à côté des mots : on prend le texte s'il est seul dans ce bloc
    const t = e.target.closest('[data-t]') || (lien ? dedans(lien)[0] : autour.length === 1 && autour[0]);
    if (t) return choisir(t);
    fermer();
    if (lien) dire('Ce texte ne se change pas ici.');
  }, true);
  page.inert = false;
  compter();
});
page.src = '../?edition=' + Date.now();
addEventListener('beforeunload', e => { if (changes.size) e.preventDefault() });

/* Publier */
const html = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const appliquer = source => {
  for (const [k, { apres }] of changes) {
    const [n, l] = k.split('|'); let trouve = 0;
    source = source.replace(new RegExp(`(<[a-z0-9]+\\b[^>]*\\bdata-t="${n}"[^>]*>)([^<]*)(?=</)`, 'g'), (tout, balise) => {
      if ((balise.match(/\blang="(\w+)"/)?.[1] || '') !== l) return tout;
      trouve++; return balise + html(apres);
    });
    if (!trouve) throw new Error('Le site a changé entre-temps. Recharge la page et refais ta modification.');
  }
  return source;
};
const github = async (options = {}) => {
  let r;
  try { r = await fetch(API + (options.method ? '' : '?ref=main'), { cache: 'no-store', ...options, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${jeton}` } }) }
  catch { throw new Error('GitHub ne répond pas. Vérifie ta connexion et réessaie.') }
  if (r.ok) return r.json();
  if (r.status === 401) { jeton = ''; throw new Error('GitHub refuse cette clé. Elle est peut-être expirée ou mal copiée.') }
  if (r.status === 403 || r.status === 404) { jeton = ''; throw new Error('Cette clé n’a pas le droit de modifier le site. Vérifie le dépôt choisi et la permission « Contents ».') }
  throw Object.assign(new Error('GitHub n’a pas accepté la modification. Réessaie dans un instant.'), { status: r.status });
};
const envoyer = async () => {
  const f = await github(), octets = Uint8Array.from(atob(f.content.replace(/\s/g, '')), c => c.charCodeAt(0));
  const neuf = new TextEncoder().encode(appliquer(new TextDecoder().decode(octets)));
  let bin = ''; for (const o of neuf) bin += String.fromCharCode(o);
  await github({ method: 'PUT', body: JSON.stringify({ message: 'Textes modifiés depuis le site', content: btoa(bin), sha: f.sha, branch: 'main', author: AUTEUR, committer: AUTEUR }) });
};
const publier = async () => {
  if (publication || !changes.size) return;
  if ([...changes.values()].some(c => !c.apres)) { $('#cle').close(); return dire('Un texte est vide. Remplis-le ou rétablis-le avant de publier.') }
  publication = true; $('#publier').disabled = $('#annuler').disabled = true; $('#erreur').textContent = ''; dire('Publication…');
  try {
    await envoyer().catch(e => { if (e.status === 409) return envoyer(); throw e }); // 409 : le fichier vient de changer, on repart de la dernière version
    changes.clear(); publication = false; $('#jeton').value = ''; $('#cle').close(); fermer(); compter();
    dire('Publié. Le site se met à jour dans une à deux minutes.');
  } catch (e) {
    publication = false; compter(); dire(e.message);
    if (!jeton) { if (!$('#cle').open) $('#cle').showModal(); $('#erreur').textContent = e.message; $('#jeton').focus() } else if ($('#cle').open) $('#erreur').textContent = e.message;
  }
};
$('#publier').addEventListener('click', () => { fermer(); if (jeton) publier(); else { $('#erreur').textContent = ''; $('#cle').showModal(); $('#jeton').focus() } });
$('#plus-tard').addEventListener('click', () => $('#cle').close());
$('#f-cle').addEventListener('submit', e => { e.preventDefault(); jeton = $('#jeton').value.trim(); if (jeton) publier() });
