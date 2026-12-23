{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, MAIL = 'frenchotakuoff@gmail.com';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const T = (fr, en) => `<span lang="fr">${esc(fr)}</span><span lang="en">${esc(en)}</span>`;
const lang = () => root.dataset.lang, pick = (fr, en) => lang() === 'fr' ? fr : en;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fade = f => !calm && document.startViewTransition ? document.startViewTransition(f) : f();

/* Vues : #miniatures, #montage, #photo, #conditions, #mentions */
const NAMES = { miniatures: ['Miniatures', 'Thumbnails'], montage: ['Montage vidéo', 'Video editing'], photo: ['Photographie cosplay', 'Cosplay photography'], conditions: ['Conditions', 'Terms'], mentions: ['Mentions légales', 'Legal notice'] };
const label = () => {
  const v = root.dataset.view; document.title = `${pick(...NAMES[v])} | TheFrenchOtaku`;
  $$('nav a').forEach(a => a.hash === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
};
const show = (v, focus) => { root.dataset.view = v; label(); if (focus) { scrollTo({ top: 0, behavior: 'instant' }); $(`#v-${v} h1`).focus({ preventScroll: true }) } };
const route = () => {
  const h = location.hash.slice(1);
  if (NAMES[h]) return h === root.dataset.view ? show(h, true) : fade(() => show(h, true));
  const el = h ? document.getElementById(h) : null, view = el?.closest('.view');
  if (view) { const v = view.id.slice(2); if (v !== root.dataset.view) show(v); el.scrollIntoView() }
};
addEventListener('hashchange', route);
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a && a.hash === location.hash) route() });

/* Langue */
const setLang = l => {
  root.lang = root.dataset.lang = l; $('#l-' + l).checked = true; label();
  $$('option[data-fr]').forEach(o => { o.textContent = o.dataset[l] });
  $$('img[data-fr]').forEach(i => { i.alt = i.dataset[l] });
  $$('time').forEach(t => { t.textContent = new Date(t.dateTime + 'T12:00').toLocaleDateString(l === 'fr' ? 'fr-FR' : 'en-GB', { month: 'long', year: 'numeric' }) });
};
$$('[name=lang]').forEach(r => r.addEventListener('change', () => { try { localStorage.setItem('lang', r.value) } catch (e) {} fade(() => setLang(r.value)) }));

/* Contenu mis à jour automatiquement */
const url = v => `https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}`;
const img = (x, alt, eager) => `<img class="wait" src="${esc(x.src)}" width="${+x.w || 1280}" height="${+x.h || 720}" ${alt ? `alt="${esc(alt[lang()])}" data-fr="${esc(alt.fr)}" data-en="${esc(alt.en)}"` : 'alt=""'} ${eager ? '' : 'loading="lazy"'} decoding="async">`;
const reveal = () => $$('img.wait').forEach(i => { const ok = () => i.classList.remove('wait'); i.complete ? ok() : (i.onload = i.onerror = ok) });
const load = async n => { const r = await fetch(`data/${n}.json`, { cache: 'no-cache' }); if (!r.ok) throw 0; return (await r.json()).elements };
const cap = v => `<span class="t">${T(v.fr, v.en)}</span><time datetime="${esc(v.date)}"></time>`;
const failed = (sel, link, fr, en) => { $(sel).innerHTML = `<li><a href="${link}">${T(fr, en)}</a></li>` };
const CHANNEL = 'https://www.youtube.com/channel/UCgnpV-HAdABE_9xGtPZVfEA';
const videos = load('videos').then(list => {
  const alt = v => ({ fr: `Miniature : ${v.fr}`, en: `Thumbnail: ${v.en}` });
  $('[data-list=videos]').innerHTML = list.map((v, i) => `<li><a href="${url(v)}"><span class="im">${img(v, alt(v), !i)}</span><span class="cap">${cap(v)}</span></a></li>`).join('');
  const [a, ...rest] = list, big = list[1] || a;
  $('#stage').innerHTML = `<img src="${esc(big.src)}" width="1280" height="720" alt="${esc(alt(big)[lang()])}" data-fr="${esc(alt(big).fr)}" data-en="${esc(alt(big).en)}" loading="lazy">`;
  $('[data-list=featured]').innerHTML = `<div class="feature"><a href="${url(a)}"><span class="im play">${img(a)}</span><span class="cap">${cap(a)}</span></a></div>`;
  $('[data-list=rows]').innerHTML = rest.map(v => `<li><a href="${url(v)}"><span class="im">${img(v)}</span>${cap(v)}</a></li>`).join('');
}).catch(() => failed('[data-list=videos]', CHANNEL, 'Voir mes miniatures sur YouTube', 'See my thumbnails on YouTube'));
const who = q => `<a href="https://www.instagram.com/${encodeURIComponent(q)}/">@${esc(q)}</a>`;
const photos = load('photos').then(list => {
  if (!list.length) throw 0;
  $('[data-list=photos]').innerHTML = list.map((p, i) => `<li><figure style="margin:0"><a class="im" href="${esc(p.lien)}">${img(p, p.alt, !i)}</a><figcaption class="cap">${p.titre ? `<strong>${esc(p.titre)}</strong>` : ''}${p.lieu ? `<small>${esc(p.lieu)}</small>` : ''}
    <dl>${p.credits.map(c => `<div><dt>${T(c.fr, c.en)}</dt><dd>${c.qui.map(who).join(', ')}</dd></div>`).join('')}<div><dt>Photo</dt><dd>${who('frenchotaku.photo')}</dd></div></dl></figcaption></figure></li>`).join('');
}).catch(() => { $('[data-list=photos]').innerHTML = `<li><a class="insta" href="https://www.instagram.com/frenchotaku.photo/"><strong>${T('Mes photos sont sur Instagram', 'My photos are on Instagram')}</strong><span>@frenchotaku.photo</span></a></li>` });
Promise.allSettled([videos, photos]).then(() => { setLang(lang()); reveal(); route() });

$('#size').addEventListener('input', e => { const i = $('#stage img'); if (i) i.style.width = e.target.value + '%' });

const int = id => { const i = $(id); return Math.min(+i.max, Math.max(+i.min, Math.round(+i.value || 0))) };
const kind = () => { const short = $('#v-type').selectedIndex === 5; $('.field.short').hidden = !short; $('.field.long').hidden = short; $('#v-level').closest('.field').hidden = short };
$('#v-type').addEventListener('change', kind); kind();

/* Demandes : le texte est préparé ici, rien n'est envoyé */
const HELLO = { miniatures: ['Bonjour ! Je cherche quelqu’un pour mes miniatures.', 'Hi! I’m looking for someone to make my thumbnails.', 'Miniatures', 'Thumbnails'], video: ['Bonjour ! J’ai une vidéo à monter.', 'Hi! I have a video to edit.', 'Montage vidéo', 'Video editing'], photo: ['Bonjour ! Je voudrais réserver une séance photo.', 'Hi! I’d like to book a photo session.', 'Séance photo', 'Photo session'] };
$$('[data-ask]').forEach(f => {
  const h = HELLO[f.dataset.ask], sep = () => pick(' : ', ': ');
  const text = () => {
    const row = i => pick(...i.dataset.l.split('|')) + sep() + (i.tagName === 'SELECT' ? i.selectedOptions[0].textContent : int('#' + i.id));
    const out = [pick(h[0], h[1]), ...$$('[data-l]', f).filter(i => !i.closest('[hidden]')).map(row)];
    const more = $('textarea', f).value.trim(); if (more) out.push('', more);
    return out.join('\n');
  };
  $('[data-mail]', f).addEventListener('click', e => { e.currentTarget.href = `mailto:${MAIL}?subject=${encodeURIComponent(pick(h[2], h[3]))}&body=${encodeURIComponent(text())}` });
  $('[data-copy]', f).addEventListener('click', async () => {
    let ok = true; try { await navigator.clipboard.writeText(text()) } catch (e) { ok = false }
    $('[role=status]', f).innerHTML = ok ? T('Demande copiée. Collez-la sur Discord ou dans un email.', 'Request copied. Paste it in Discord or an email.') : T(`Votre navigateur a bloqué la copie. Écrivez-moi à ${MAIL}.`, `Your browser blocked the copy. Write to me at ${MAIL}.`);
  });
  f.addEventListener('submit', e => e.preventDefault());
});
setLang(lang());
}
