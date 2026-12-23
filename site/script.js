{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, MAIL = 'frenchotakuoff@gmail.com';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const T = (fr, en) => `<span lang="fr">${esc(fr)}</span><span lang="en">${esc(en)}</span>`;
const lang = () => root.dataset.lang, pick = (fr, en) => lang() === 'fr' ? fr : en;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fade = f => !calm && document.startViewTransition ? document.startViewTransition(f) : f();

/* Vues : #accueil, #miniatures, #montage, #photo, #conditions, #mentions */
const NAMES = { accueil: ['', ''], miniatures: ['Miniatures', 'Thumbnails'], montage: ['Montage vidéo', 'Video editing'], photo: ['Photographie cosplay', 'Cosplay photography'], conditions: ['Conditions', 'Terms'], mentions: ['Mentions légales', 'Legal notice'] };
const label = () => {
  const v = root.dataset.view; document.title = [pick(...NAMES[v]), 'TheFrenchOtaku'].filter(Boolean).join(' | ');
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
  $('[data-list=videos]').innerHTML = list.map((v, i) => `<li><a href="${url(v)}"><span class="im">${img(v, alt(v), i < 3)}</span><span class="cap">${cap(v)}</span></a></li>`).join('');
  $('[data-list=wall]').innerHTML = [...list, ...list, ...list, ...list].slice(0, 24).map(v => `<img src="${esc(v.src)}" width="1280" height="720" alt="">`).join('');
  const [a, ...rest] = list, big = list[1] || a;
  $('#stage').innerHTML = `<img src="${esc(big.src)}" width="1280" height="720" alt="${esc(alt(big)[lang()])}" data-fr="${esc(alt(big).fr)}" data-en="${esc(alt(big).en)}" loading="lazy">`;
  $('[data-list=featured]').innerHTML = `<div class="glow" aria-hidden="true"><img src="${esc(a.src)}" alt=""></div><div class="feature"><button class="im play" type="button" data-lire="${esc(a.id)}" aria-describedby="h-yt">${img(a)}<span class="vh">${T(`Lire la vidéo : ${esc(a.fr)}`, `Play the video: ${esc(a.en)}`)}</span></button><a href="${url(a)}"><span class="cap">${cap(a)}</span></a><p class="note" id="h-yt">${T("La vidéo se lance avec YouTube, qui reçoit alors votre adresse IP et peut déposer des cookies.", "The video plays through YouTube, which then receives your IP address and may set cookies.")}</p></div>`;
  $('[data-list=rows]').innerHTML = rest.map(v => `<li><a href="${url(v)}"><span class="im">${img(v)}</span>${cap(v)}</a></li>`).join('');
}).catch(() => failed('[data-list=videos]', CHANNEL, 'Voir mes miniatures sur YouTube', 'See my thumbnails on YouTube'));
/* Posts Instagram (data/instagram.json) : rien n'est chargé depuis Instagram avant le clic */
const INSTA = 'https://www.instagram.com/';
const posts = load('instagram').then(list => {
  const ok = list.map(p => ({ ...p, code: /instagram\.com\/(?:[\w.]+\/)?((?:p|reel)\/[\w-]+)/.exec(p.lien)?.[1] })).filter(p => p.code);
  if (!ok.length) throw 0;
  $('#h-meta').hidden = false;
  $('[data-list=posts]').innerHTML = ok.map(p => `<li><div class="post"><p><strong>${T(p.fr || 'Séance cosplay', p.en || 'Cosplay session')}</strong>${(p.credits || []).map(q => `<a href="${INSTA}${encodeURIComponent(q)}/">@${esc(q)}</a>`).join(' ')}</p><button class="btn" type="button" aria-describedby="h-meta" data-post="${esc(p.code)}">${T('Afficher le post', 'Show the post')}</button></div></li>`).join('');
}).catch(() => { $('[data-list=posts]').innerHTML = `<li><a class="insta" href="${INSTA}frenchotaku.photo/"><strong>${T('Mes photos sont sur Instagram', 'My photos are on Instagram')}</strong><span>@frenchotaku.photo</span></a></li>` });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-post]'); if (!b) return;
  const li = b.closest('li'), lien = `${INSTA}${b.dataset.post}/`;
  li.innerHTML = `<blockquote class="instagram-media" data-instgrm-permalink="${lien}" data-instgrm-version="14"><a href="${lien}">${T('Voir ce post sur Instagram', 'See this post on Instagram')}</a></blockquote>`;
  li.tabIndex = -1; li.focus();
  if (window.instgrm) return window.instgrm.Embeds.process();
  if (!$('#ig')) document.body.append(Object.assign(document.createElement('script'), { id: 'ig', src: INSTA + 'embed.js', async: true }));
});
Promise.allSettled([videos, posts]).then(() => { setLang(lang()); reveal(); route() });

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
/* Lecture dans la page : YouTube n'est contacté qu'après le clic */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-lire]'); if (!b) return;
  const f = Object.assign(document.createElement('iframe'), { src: `https://www.youtube-nocookie.com/embed/${b.dataset.lire}?autoplay=1&rel=0&playsinline=1`, title: document.documentElement.dataset.lang === 'en' ? 'YouTube video' : 'Vidéo YouTube', allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture', allowFullscreen: true, className: 'lecteur' });
  b.replaceWith(f); f.focus();
});
