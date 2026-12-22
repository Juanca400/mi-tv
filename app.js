'use strict';

/* ================= Utilidades ================= */
const $ = id => document.getElementById(id);
const $$ = sel => [...document.querySelectorAll(sel)];
const icon = n => `<svg class="ui-icon"><use href="#i-${n}"/></svg>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plain = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const store = {
  get(k, d) { try { const v = localStorage.getItem('mitv.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('mitv.' + k, JSON.stringify(v)); } catch { /* sin espacio */ } },
};
async function getJSON(url, ms = 15000) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { signal: c.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}
let toastTimer;
function toast(msg, ms = 2600) {
  $('toast').textContent = msg; $('toast').classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.add('hidden'), ms);
}

/* ================= Estado ================= */
// Un "título" (item) es un canal {kind:'tv', id, name, info, url} (con web:true si es una página que se abre aparte) o una película {kind:'movie', id, name, info, thumb}.
const CATS = [['todos', 'Todos'], ['futbol', 'Fútbol'], ['nacional', 'Nacionales'], ['regional', 'Regionales'], ['noticias', 'Noticias'], ['musica', 'Música'], ['otros', 'Otros'], ['mios', 'Mis canales']];
let custom = store.get('custom', []);
let favs = store.get('favs', []);       // [{kind,id,...}]; de los canales de la lista solo importa el id
let resume = store.get('resume', {});   // id de película -> {t, d, at, item, src}
let view = 'home', tvCat = 'todos';

const channels = () => [...CHANNELS, ...custom].map(c => ({ kind: 'tv', ...c }));
const keyOf = i => i.kind + ':' + i.id;
const isFav = i => favs.some(f => keyOf(f) === keyOf(i));
// Los canales favoritos se leen de la lista actual: si cambia el enlace, el favorito sigue sirviendo.
function favItems() {
  const all = channels();
  return favs.map(f => f.kind === 'tv' ? all.find(c => c.id === f.id) : f).filter(Boolean);
}
function toggleFav(i) {
  if (isFav(i)) { favs = favs.filter(f => keyOf(f) !== keyOf(i)); toast('Quitado de Mi lista'); }
  else { favs = [i.kind === 'tv' ? { kind: 'tv', id: i.id } : { kind: 'movie', id: i.id, name: i.name, info: i.info, thumb: i.thumb }, ...favs]; toast('Agregado a Mi lista'); }
  store.set('favs', favs);
  renderAll();
}

/* ================= Tarjetas y filas ================= */
const initials = n => n.replace(/^(Canal|El|La) /i, '').split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const art = i => i.kind === 'movie'
  ? `<span class="cover poster">${esc(i.name[0] || '?')}<img src="${esc(i.thumb)}" alt="" loading="lazy" onerror="this.remove()"></span>`
  : `<span class="cover chan" style="--c:${/^#[0-9a-f]{6}$/i.test(i.color) ? i.color : '#2e6040'}">${esc(initials(i.name))}</span>`;

function openItem(i, list) {
  if (i.kind === 'movie') { setView('cine'); openMovie(i); }
  else if (i.web) window.open(i.url, '_blank', 'noopener');
  else playChannel(i, list);
}
function card(i, list) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'media-card ' + (i.kind === 'movie' ? 'movie-card' : 'chan-card') + (isCurrent(i) ? ' playing' : '');
  b.innerHTML = art(i) + `<b>${esc(i.name)}</b><small>${esc(i.info)}</small>`;
  b.onclick = () => openItem(i, list);
  return b;
}
function row(i, list) {
  const d = document.createElement('div');
  d.className = 'row' + (isCurrent(i) ? ' playing' : '');
  const on = isFav(i);
  const mine = i.kind === 'tv' && custom.some(c => c.id === i.id);
  d.innerHTML = `<button type="button" class="row-main">${art(i)}<span class="row-text"><span class="t">${esc(i.name)}</span><span class="a">${esc(i.info)}</span></span></button>` +
    (mine ? `<button type="button" class="icon-btn line dim" data-edit aria-label="Editar ${esc(i.name)}">${icon('edit')}</button>` : '') +
    `<button type="button" class="icon-btn line heart ${on ? 'fav-on' : 'dim'}" data-fav aria-pressed="${on}" aria-label="${on ? 'Quitar de' : 'Agregar a'} Mi lista: ${esc(i.name)}">${icon('heart')}</button>`;
  d.querySelector('.row-main').onclick = () => openItem(i, list);
  d.querySelector('[data-fav]').onclick = () => toggleFav(i);
  if (mine) d.querySelector('[data-edit]').onclick = () => openEditor(custom.find(c => c.id === i.id));
  return d;
}
function linkRow(l) {
  const a = document.createElement('a');
  a.className = 'row row-link'; a.href = l.url; a.target = '_blank'; a.rel = 'noopener';
  a.innerHTML = `<span class="row-main"><span class="cover chan">${esc(initials(l.name))}</span><span class="row-text"><span class="t">${esc(l.name)}</span><span class="a wrap">${esc(l.info)}</span></span></span><span class="icon-btn line dim">${icon('out')}</span>`;
  return a;
}

/* ================= Pantallas ================= */
const TITLES = { home: 'Mi TV', futbol: 'Fútbol', tv: 'Televisión', cine: 'Películas', fav: 'Mi lista' };
function setView(v) {
  view = v;
  Object.keys(TITLES).forEach(k => $(k).classList.toggle('hidden', k !== v));
  $('viewTitle').textContent = TITLES[v];
  $$('.bottom-nav button').forEach(b => {
    const on = b.dataset.view === v;
    b.classList.toggle('on', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  if (v === 'cine') { closeMovie(); if (!cine.loaded) searchMovies(true); }
  if (v === 'home' || v === 'futbol') loadMatches();
  scrollTo(0, 0);
}
function renderShelves() {
  const all = channels();
  const resumeItems = Object.values(resume).sort((a, b) => b.at - a.at).slice(0, 12).map(r => r.item);
  const src = {
    futbol: all.filter(c => c.cat === 'futbol'),
    colombia: all.filter(c => c.cat === 'nacional' || c.cat === 'regional' || c.cat === 'noticias'),
    favs: favItems().slice(0, 15),
    resume: resumeItems,
  };
  $$('[data-shelf]').forEach(el => {
    const items = src[el.dataset.shelf];
    el.replaceChildren(...items.map(i => card(i, items.filter(x => x.kind === 'tv'))));
  });
  $$('[data-hide-empty]').forEach(el => el.classList.toggle('hidden', !src[el.dataset.hideEmpty].length));
  const last = all.find(c => c.id === store.get('last', '') && !c.web) || all[0];
  $('heroPlay').querySelector('span').textContent = 'Ver ' + last.name;
  $('heroPlay').onclick = () => playChannel(last, last.cat === 'futbol' ? src.futbol : all);
}
function renderTV() {
  const cats = CATS.filter(([k]) => k === 'mios' ? custom.length : k !== 'otros' || custom.some(c => c.cat === 'otros'));
  if (!cats.some(c => c[0] === tvCat)) tvCat = 'todos';
  chips($('tvCats'), cats, tvCat, k => { tvCat = k; renderTV(); });
  const q = plain($('tvQ').value.trim());
  const list = channels().filter(c => (tvCat === 'todos' || (tvCat === 'mios' ? custom.some(x => x.id === c.id) : c.cat === tvCat)) && (!q || plain(c.name + ' ' + c.info).includes(q)));
  if (list.length) $('tvList').replaceChildren(...list.map(c => row(c, list)));
  else $('tvList').innerHTML = '<p class="hint muted">Ningún canal con ese nombre. Prueba en los enlaces de abajo o agrégalo con el botón Agregar canal.</p>';
}
function renderFavs() {
  const items = favItems();
  $('favList').replaceChildren(...items.map(i => row(i, items.filter(x => x.kind === 'tv'))));
  $('favEmpty').classList.toggle('hidden', items.length > 0);
}
function chips(el, opts, cur, pick) {
  el.replaceChildren(...opts.map(([k, label]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label;
    b.classList.toggle('on', k === cur); b.setAttribute('aria-pressed', k === cur);
    b.onclick = () => pick(k);
    return b;
  }));
}
function renderAll() { renderShelves(); renderTV(); renderFavs(); updatePlayerUI(); if (movie) paintMovieFav(); }

/* ================= Marcadores de fútbol ================= */
let matches = null, matchesAt = 0, matchesBusy = false;
const byDay = new Map(); // fecha -> partidos de ese día
const DAYS = 6;
const ymd = d => d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
const leagueOf = e => LEAGUES.findIndex(l => l[0] === +(/~l:(\d+)/.exec(e.uid || '') || [])[1]);
function parseEvent(e, li) {
  const c = e.competitions?.[0];
  const side = h => {
    const t = c?.competitors?.find(x => x.homeAway === h);
    return { name: t?.team?.shortDisplayName || t?.team?.displayName || 'Por definir', logo: t?.team?.logo || '', score: t?.score ?? '' };
  };
  const st = e.status?.type || {};
  return { id: e.id, at: new Date(e.date), li, state: st.state || 'pre', clock: st.shortDetail || '', off: /POSTPONED|CANCEL/i.test(st.name || ''), home: side('home'), away: side('away') };
}
async function loadMatches(force) {
  if (matchesBusy || (!force && Date.now() - matchesAt < 60000)) return;
  matchesBusy = true;
  if (!matches) $$('[data-matches]').forEach(el => { el.innerHTML = '<p class="hint muted spin">Buscando partidos…</p>'; });
  const now = new Date();
  const days = Array.from({ length: DAYS }, (_, n) => ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n)));
  [...byDay.keys()].forEach(k => { if (!days.includes(k)) byDay.delete(k); });
  // El primer pedido trae toda la semana; después solo se refresca hoy, que es lo que cambia.
  const ask = days.filter((d, n) => force || n === 0 || !byDay.has(d));
  const res = await Promise.allSettled(ask.map(async d => {
    const j = await getJSON(`https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard?dates=${d}&limit=300`);
    byDay.set(d, (j.events || []).map(e => [e, leagueOf(e)]).filter(x => x[1] >= 0).map(x => parseEvent(...x)));
  }));
  matchesBusy = false;
  const ok = res.filter(r => r.status === 'fulfilled');
  if (ok.length) { matches = [...new Map([...byDay.values()].flat().map(m => [m.id, m])).values()]; matchesAt = Date.now(); }
  renderMatches(!ok.length);
}
const ORDER = { in: 0, pre: 1, post: 2 };
const dayKey = d => d.toDateString();
function matchTime(m) {
  if (m.off) return 'Aplazado';
  if (m.state === 'in') return m.clock === 'HT' ? 'Descanso' : m.clock;
  if (m.state === 'post') return 'Final';
  return m.at.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });
}
function matchCard(m) {
  const team = (t, showScore) => `<span class="team"><span class="crest">${t.logo ? `<img src="${esc(t.logo)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span><span class="tn">${esc(t.name)}</span>${showScore ? `<b>${esc(t.score)}</b>` : ''}</span>`;
  const sc = m.state !== 'pre';
  return `<div class="match ${m.state}"><div class="m-meta"><span>${esc(LEAGUES[m.li][1])}</span><span class="m-time">${esc(matchTime(m))}</span></div>${team(m.home, sc)}${team(m.away, sc)}</div>`;
}
function renderMatches(failed) {
  const today = dayKey(new Date()), tomorrow = dayKey(new Date(Date.now() + 864e5));
  const dayName = d => dayKey(d) === today ? 'Hoy' : dayKey(d) === tomorrow ? 'Mañana'
    : d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, c => c.toUpperCase());
  $$('[data-matches]').forEach(el => {
    if (!matches) { el.innerHTML = `<p class="hint muted">${failed ? 'No se pudieron cargar los partidos. Revisa tu internet y toca Actualizar en Fútbol.' : ''}</p>`; return; }
    const max = +el.dataset.matches;
    const list = matches.slice().sort((a, b) =>
      (a.state === 'in' ? 0 : 1) - (b.state === 'in' ? 0 : 1) ||
      new Date(a.at).setHours(0, 0, 0, 0) - new Date(b.at).setHours(0, 0, 0, 0) ||
      ORDER[a.state] - ORDER[b.state] || a.li - b.li || a.at - b.at).slice(0, max);
    if (!list.length) { el.innerHTML = '<p class="hint muted">No hay partidos de estos torneos en los próximos días.</p>'; return; }
    let html = '', group = '';
    list.forEach(m => {
      const g = m.state === 'in' ? 'En vivo ahora' : dayName(m.at);
      if (g !== group) { html += (group ? '</div>' : '') + `<h3 class="m-day${m.state === 'in' ? ' live' : ''}">${esc(g)}</h3><div class="m-grid">`; group = g; }
      html += matchCard(m);
    });
    el.innerHTML = html + '</div>';
  });
}

/* ================= Películas (Internet Archive) ================= */
// Solo películas marcadas por quien las subió como dominio público o Creative Commons.
const FREE = '(licenseurl:*publicdomain* OR licenseurl:*creativecommons*)';
const CLEAN = 'NOT subject:(erotic OR erotica OR adult OR porn OR sex OR nudity OR nude OR nudist OR softcore OR sexploitation) ' +
  'NOT title:(sex OR sexual OR sexy OR erotic OR nude OR nudist OR porn OR sexuellement OR pleasure OR masajista)';
const GENRES = [
  ['pop', 'Populares', ''],
  ['es', 'En español', `identifier:(${MOVIES_ES.map(i => `"${i}"`).join(' OR ')})`],
  ['mudo', 'Cine mudo', 'subject:silent'],
  ['accion', 'Acción', 'subject:(action OR adventure OR war)'],
  ['comedia', 'Comedia', 'subject:(comedy OR comedia)'],
  ['terror', 'Terror', 'subject:(horror OR terror)'],
  ['scifi', 'Ciencia ficción', 'subject:("sci-fi" OR "science fiction")'],
  ['western', 'Vaqueros', 'subject:western'],
  ['suspenso', 'Suspenso', 'subject:(noir OR "film noir" OR thriller OR mystery)'],
  ['anim', 'Animación', 'subject:(animation OR cartoon)'],
];
const GENRE_HINT = { es: 'Hay pocas películas libres en español. En Retina Latina y RTVCPlay, más abajo, hay muchas más.', mudo: 'Clásicos sin diálogos: se entienden en cualquier idioma.' };
const cine = { genre: 'pop', q: '', page: 0, items: [], loaded: false, seq: 0 };
async function searchMovies(reset) {
  const seq = ++cine.seq;
  if (reset) { cine.page = 0; cine.items = []; $('cineGrid').replaceChildren(); }
  $('cineMore').classList.add('hidden');
  $('cineHint').textContent = 'Buscando películas…';
  chips($('cineCats'), GENRES, cine.q ? '' : cine.genre, k => { cine.genre = k; cine.q = ''; $('cineQ').value = ''; searchMovies(true); });
  const words = cine.q.replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().split(/\s+/).filter(Boolean);
  const parts = ['collection:feature_films', 'mediatype:movies', FREE, CLEAN];
  if (words.length) parts.push(`(title:(${words.join(' AND ')}) OR creator:(${words.join(' AND ')}))`);
  else { const g = GENRES.find(x => x[0] === cine.genre)[2]; if (g) parts.push(g); }
  const url = 'https://archive.org/advancedsearch.php?q=' + encodeURIComponent(parts.join(' AND ')) +
    '&fl[]=identifier&fl[]=title&fl[]=year&sort[]=' + encodeURIComponent('downloads desc') + `&rows=30&page=${cine.page + 1}&output=json`;
  try {
    const j = await getJSON(url, 20000);
    if (seq !== cine.seq) return; // ya se pidió otra búsqueda
    const items = (j.response?.docs || []).map(d => ({
      kind: 'movie', id: d.identifier, name: String([].concat(d.title)[0] || d.identifier), info: String(d.year || 'Cine libre'),
      thumb: 'https://archive.org/services/img/' + encodeURIComponent(d.identifier),
    }));
    cine.page++; cine.loaded = true;
    cine.items.push(...items);
    $('cineGrid').append(...items.map(i => card(i)));
    $('cineHint').textContent = cine.items.length ? (cine.q ? '' : GENRE_HINT[cine.genre] || 'Cine clásico y libre. La mayoría está en inglés; prueba también En español y Cine mudo.')
      : 'No encontramos películas libres con ese nombre. Prueba con otra palabra o con las plataformas de abajo.';
    $('cineMore').classList.toggle('hidden', cine.items.length >= (j.response?.numFound || 0) || !items.length);
  } catch {
    if (seq !== cine.seq) return;
    $('cineHint').textContent = 'No se pudo conectar con Internet Archive. Revisa tu internet y vuelve a buscar.';
    $('cineMore').classList.toggle('hidden', !cine.items.length);
  }
}

let movie = null;
const fileURL = (id, name) => 'https://archive.org/download/' + encodeURIComponent(id) + '/' + name.split('/').map(encodeURIComponent).join('/');
const FMT = [/^h\.264 IA$/i, /^h\.264/i, /^MPEG4$/i, /^512Kb MPEG4$/i];
// De cada video original deja una sola versión MP4 (la mejor que abre en el teléfono).
function movieParts(files) {
  const groups = new Map();
  files.filter(f => /\.mp4$/i.test(f.name) && !/(^|[_\- .])(trailer|sample)([_\- .]|$)/i.test(f.name)).forEach(f => {
    const rank = FMT.findIndex(r => r.test(f.format || ''));
    const k = f.source === 'derivative' && f.original ? f.original : f.name;
    const cand = { name: f.name, k, rank: rank < 0 ? FMT.length : rank, secs: clockSecs(f.length) };
    if (!groups.has(k) || cand.rank < groups.get(k).rank) groups.set(k, cand);
  });
  return [...groups.values()].sort((a, b) => a.k.localeCompare(b.k, 'es', { numeric: true }));
}
function clockSecs(v) {
  if (!v) return 0;
  return String(v).split(':').reduce((a, x) => a * 60 + (parseFloat(x) || 0), 0);
}
const human = s => s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.floor(s % 3600 / 60)} min` : s >= 60 ? `${Math.floor(s / 60)} min` : '';
function closeMovie() { movie = null; $('cineDetail').classList.add('hidden'); $('cineBrowse').classList.remove('hidden'); }
function paintMovieFav() {
  const b = $('mFav'); if (!b) return;
  b.textContent = isFav(movie) ? 'En Mi lista' : 'Agregar a Mi lista';
  b.classList.toggle('on', isFav(movie));
}
async function openMovie(i) {
  movie = i;
  const el = $('cineDetail');
  $('cineBrowse').classList.add('hidden'); el.classList.remove('hidden');
  scrollTo(0, 0);
  el.innerHTML = `<button id="mBack" class="back" type="button">Volver a películas</button>
    <div class="m-head">${art(i)}<div><h2>${esc(i.name)}</h2><p id="mInfo" class="muted">${esc(i.info)}</p><div id="mActions" class="m-actions"><p class="hint muted spin">Preparando la película…</p></div></div></div>
    <p id="mDesc" class="m-desc"></p>`;
  $('mBack').onclick = () => { closeMovie(); if (!cine.loaded) searchMovies(true); };
  let meta;
  try { meta = await getJSON('https://archive.org/metadata/' + encodeURIComponent(i.id), 20000); } catch { meta = null; }
  if (movie !== i) return;
  const parts = meta ? movieParts(meta.files || []) : [];
  const act = $('mActions');
  act.replaceChildren();
  if (!parts.length) act.innerHTML = `<p class="hint">${meta ? 'Esta película no tiene un video que se pueda ver aquí.' : 'No se pudo abrir la película. Revisa tu internet.'} <a href="https://archive.org/details/${encodeURIComponent(i.id)}" target="_blank" rel="noopener">Verla en Internet Archive</a></p>`;
  const sub = meta && pickSubs(meta.files || []);
  const saved = resume[i.id];
  parts.slice(0, 40).forEach((p, n) => {
    const b = document.createElement('button');
    const src = fileURL(i.id, p.name);
    const cont = saved && saved.src === src;
    b.type = 'button'; b.className = n ? 'pill' : 'primary-btn';
    b.innerHTML = (n ? '' : icon('play')) + `<span>${cont ? 'Seguir viendo' : parts.length > 1 ? 'Ver parte ' + (n + 1) : 'Ver película'}</span>`;
    b.onclick = () => playMovie(i, src, sub && parts.length === 1 ? fileURL(i.id, sub.name) : null);
    act.append(b);
  });
  const f = document.createElement('button');
  f.type = 'button'; f.id = 'mFav'; f.className = 'pill'; f.onclick = () => toggleFav(i);
  act.append(f); paintMovieFav();
  if (!meta) return;
  const dur = parts.length === 1 ? human(parts[0].secs) : parts.length ? parts.length + ' partes' : '';
  $('mInfo').textContent = [i.info, dur, sub ? 'subtítulos en español' : ''].filter(Boolean).join(', ');
  // La descripción viene con HTML: se lee solo el texto, sin ejecutar nada.
  const raw = [].concat(meta.metadata?.description || '').join('\n').replace(/<br\s*\/?>|<\/p>|<\/div>/gi, '\n');
  $('mDesc').textContent = (new DOMParser().parseFromString(raw, 'text/html').body.textContent || '').replace(/\n{3,}/g, '\n\n').trim().slice(0, 900);
}
function pickSubs(files) {
  const subs = files.filter(f => /\.(srt|vtt)$/i.test(f.name));
  return subs.find(f => /(^|[^a-z])(es|spa|esp|spanish|español|espanol)([^a-z]|$)/i.test(f.name.replace(/\.(srt|vtt)$/i, ''))) || null;
}

/* ================= Reproductor ================= */
const video = $('video');
let current = null, queue = [], hls = null, playSeq = 0, startTimer = 0, curSrc = '', subURL = '';
const isCurrent = i => !!current && keyOf(current) === keyOf(i);
// En iPhone, iPad y Safari se usa el reproductor del sistema (permite AirPlay y no exige CORS).
const isApple = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ||
  /^((?!chrome|chromium|android|edg).)*safari/i.test(navigator.userAgent);
let hlsLoad;
function loadHls() {
  hlsLoad ??= new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'vendor/hls.light.min.js';
    s.onload = () => res(window.Hls);
    s.onerror = () => { hlsLoad = null; s.remove(); rej(new Error('hls')); };
    document.head.append(s);
  });
  return hlsLoad;
}
function resetVideo() {
  clearTimeout(startTimer);
  if (hls) { hls.destroy(); hls = null; }
  video.querySelectorAll('track').forEach(t => t.remove());
  if (subURL) { URL.revokeObjectURL(subURL); subURL = ''; }
  video.pause();
  video.removeAttribute('src');
  video.load();
  curSrc = '';
}
function showMsg(html) { $('pMsg').innerHTML = html; $('pMsg').classList.toggle('hidden', !html); }
function play() {
  video.play().catch(e => { if (e.name === 'NotAllowedError') showMsg(''); }); // el usuario toca ▶ en los controles
}
function fail(seq) {
  if (seq !== playSeq || !current) return;
  clearTimeout(startTimer);
  if (hls) { hls.destroy(); hls = null; }
  const tv = current.kind === 'tv';
  showMsg(`<b>${tv ? 'Este canal no tiene señal ahora' : 'No se pudo reproducir la película'}</b><span>${tv ? 'Puede estar fuera del aire o no permitir verse en este dispositivo.' : 'Revisa tu internet e intenta otra vez.'}</span><div><button type="button" class="pill" id="msgRetry">Reintentar</button>${tv && queue.length > 1 ? '<button type="button" class="pill" id="msgNext">Canal siguiente</button>' : ''}</div>`);
  $('msgRetry').onclick = retry;
  if ($('msgNext')) $('msgNext').onclick = () => zap(1);
}
let retry = () => {};

function playChannel(c, list) {
  saveResume();
  retry = () => playChannel(c, queue);
  queue = (list && list.length ? list : channels()).filter(x => x.kind === 'tv' && !x.web);
  current = c;
  const seq = ++playSeq;
  resetVideo(); showPlayer(); showMsg('<span class="spin">Conectando…</span>');
  store.set('last', c.id);
  curSrc = c.url;
  // Si en 25 s no hay imagen, avisa.
  startTimer = setTimeout(() => fail(seq), 25000);
  if (isApple) { video.src = c.url; play(); }
  else loadHls().then(Hls => {
    if (seq !== playSeq) return;
    if (!Hls.isSupported()) { video.src = c.url; play(); return; }
    hls = new Hls({ manifestLoadingTimeOut: 12000, manifestLoadingMaxRetry: 1 });
    let media = 0, net = 0;
    hls.on(Hls.Events.ERROR, (_, d) => {
      if (!d.fatal || seq !== playSeq) return;
      if (d.type === Hls.ErrorTypes.MEDIA_ERROR && media++ < 2) hls.recoverMediaError();
      else if (d.type === Hls.ErrorTypes.NETWORK_ERROR && video.readyState > 2 && net++ < 3) hls.startLoad();
      else fail(seq);
    });
    hls.on(Hls.Events.MANIFEST_PARSED, play);
    hls.loadSource(c.url); hls.attachMedia(video);
  }).catch(() => fail(seq));
  renderAll();
}
function playMovie(i, src, sub) {
  saveResume();
  retry = () => playMovie(i, src, sub);
  queue = [];
  current = i;
  const seq = ++playSeq;
  const from = resume[i.id]?.src === src ? resume[i.id].t : 0;
  resetVideo(); showPlayer(); showMsg('<span class="spin">Cargando…</span>');
  curSrc = src;
  if (from) video.addEventListener('loadedmetadata', () => { if (seq === playSeq) video.currentTime = from; }, { once: true });
  video.src = src;
  play();
  if (sub) addSubs(sub, seq);
  renderAll();
}
async function addSubs(url, seq) {
  try {
    const r = await fetch(url);
    if (!r.ok) return;
    let t = new TextDecoder('utf-8').decode(await r.arrayBuffer()).replace(/^\uFEFF/, '').replace(/\r/g, '');
    if (seq !== playSeq) return;
    if (!/^WEBVTT/.test(t)) t = 'WEBVTT\n\n' + t.replace(/(\d{1,2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
    subURL = URL.createObjectURL(new Blob([t], { type: 'text/vtt' }));
    const tr = document.createElement('track');
    tr.kind = 'subtitles'; tr.label = 'Subtítulos'; tr.srclang = 'es'; tr.src = subURL; tr.default = true;
    video.append(tr);
    tr.track.mode = 'showing';
  } catch { /* la película sigue sin subtítulos */ }
}
function saveResume() {
  if (!current || current.kind !== 'movie' || !curSrc || !video.duration) return;
  const t = video.currentTime, d = video.duration;
  if (t < 30) return;
  if (t > d * 0.96) delete resume[current.id];
  else resume[current.id] = { t, d, at: Date.now(), src: curSrc, item: { kind: 'movie', id: current.id, name: current.name, info: current.info, thumb: current.thumb } };
  const keep = Object.entries(resume).sort((a, b) => b[1].at - a[1].at).slice(0, 20);
  resume = Object.fromEntries(keep);
  store.set('resume', resume);
}
function zap(step) {
  if (queue.length < 2 || !current) return;
  const at = queue.findIndex(c => c.id === current.id);
  playChannel(queue[(at + step + queue.length) % queue.length], queue);
}
function showPlayer() {
  $('player').className = 'tvp open'; video.controls = true;
  document.body.classList.add('player-open');
  $('player').scrollTop = 0;
}
function dockPlayer() {
  if (!current) return;
  $('player').className = 'tvp dock'; video.controls = false;
  document.body.classList.remove('player-open');
}
function closePlayer() {
  saveResume();
  playSeq++; current = null; queue = [];
  resetVideo(); showMsg('');
  $('player').className = 'tvp';
  document.body.classList.remove('player-open');
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = null;
  renderAll();
}
function updatePlayerUI() {
  if (!current) return;
  const tv = current.kind === 'tv';
  $('pLabel').textContent = tv ? 'En vivo' : 'Película';
  $('pLabel').classList.toggle('live', tv);
  $('pTitle').textContent = current.name;
  $('pSub').textContent = current.info;
  $('pFav').textContent = isFav(current) ? 'En Mi lista' : 'Agregar a Mi lista';
  $('pFav').classList.toggle('on', isFav(current));
  const multi = tv && queue.length > 1;
  $('pPrev').classList.toggle('hidden', !multi);
  $('pNext').classList.toggle('hidden', !multi);
  $('pQueueWrap').classList.toggle('hidden', !multi);
  if (multi) $('pQueue').replaceChildren(...queue.map(c => row(c, queue)));
  if ('mediaSession' in navigator && window.MediaMetadata) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: current.name, artist: 'Mi TV', artwork: current.thumb ? [{ src: current.thumb }] : [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] });
    const set = (a, f) => { try { navigator.mediaSession.setActionHandler(a, f); } catch { /* no soportado */ } };
    set('previoustrack', multi ? () => zap(-1) : null);
    set('nexttrack', multi ? () => zap(1) : null);
  }
}
video.addEventListener('playing', () => { clearTimeout(startTimer); showMsg(''); });
video.addEventListener('loadeddata', () => { clearTimeout(startTimer); showMsg(''); });
video.addEventListener('error', () => { if (video.getAttribute('src') && !hls) fail(playSeq); });
let lastSave = 0;
video.addEventListener('timeupdate', () => { if (Date.now() - lastSave > 10000) { lastSave = Date.now(); saveResume(); } });
video.addEventListener('pause', saveResume);
video.addEventListener('ended', () => { if (current?.kind === 'movie') { delete resume[current.id]; store.set('resume', resume); renderShelves(); } });
addEventListener('pagehide', saveResume);

/* ================= Eventos ================= */
$$('.bottom-nav button').forEach(b => { b.onclick = () => { if ($('player').classList.contains('open')) dockPlayer(); setView(b.dataset.view); }; });
$$('[data-go]').forEach(b => { b.onclick = () => setView(b.dataset.go); });
$$('[data-links]').forEach(el => el.replaceChildren(...LINKS.filter(l => l.cat === el.dataset.links).map(linkRow)));
$('tvQ').oninput = renderTV;
$('cineForm').onsubmit = e => { e.preventDefault(); $('cineQ').blur(); cine.q = $('cineQ').value.trim(); if (!cine.q) cine.genre = 'pop'; searchMovies(true); };
$('cineMore').onclick = () => searchMovies(false);
$('reloadMatches').onclick = async () => { await loadMatches(true); toast('Partidos actualizados'); };
$('pMin').onclick = dockPlayer;
$('pClose').onclick = closePlayer;
$('pInfo').onclick = () => { if ($('player').classList.contains('dock')) showPlayer(); };
$('pPrev').onclick = () => zap(-1);
$('pNext').onclick = () => zap(1);
$('pFav').onclick = () => current && toggleFav(current);
addEventListener('keydown', e => {
  if (!$('player').classList.contains('open') || $('addDlg').open) return;
  if (e.key === 'Escape') dockPlayer();
  else if (current.kind === 'tv' && (e.key === 'PageUp' || e.key === 'PageDown')) { e.preventDefault(); zap(e.key === 'PageUp' ? -1 : 1); }
});

/* ================= Mis canales: agregar, editar, probar y borrar ================= */
const MY_CATS = CATS.filter(([k]) => k !== 'todos' && k !== 'mios');
[$('addCat'), $('manyCat')].forEach(el => el.replaceChildren(...MY_CATS.map(([k, l]) => new Option(l, k))));
let editing = null, testHls = null, testSeq = 0;

// Entiende la dirección escrita. Devuelve {url, web} o {error}.
function readAddress(text, direct) {
  let t = text.trim();
  if (!t) return { error: 'Escribe la dirección del canal.' };
  if (!/^[a-z][a-z0-9+.-]*:/i.test(t) || /^[\w.-]+:\d+(\/|$)/.test(t)) t = 'https://' + t.replace(/^\/+/, '');
  let u;
  try { u = new URL(t); } catch { return { error: 'Esa dirección no es válida. Revisa que esté completa.' }; }
  const video = direct || /\.(m3u8|mp4)($|[?#&/])/i.test(u.href);
  if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) return { error: 'La dirección debe empezar por https://' };
  // Una página https no puede reproducir video http (el navegador lo bloquea): esas señales se abren aparte.
  const http = u.protocol === 'http:' && video;
  return { url: u.href, web: !video || http, http };
}
function stopTest() {
  testSeq++;
  if (testHls) { testHls.destroy(); testHls = null; }
  const v = $('addVideo');
  v.pause(); v.removeAttribute('src'); v.load();
  $('addTest').hidden = true;
}
// Intenta reproducir la señal sin sonido y dice si llegó imagen.
async function testSignal(url) {
  stopTest();
  const seq = testSeq, v = $('addVideo');
  $('addTest').hidden = false;
  const Hls = !isApple && !/\.mp4/i.test(url) ? await loadHls().catch(() => null) : null;
  if (seq !== testSeq) return null;
  return new Promise(done => {
    let timer = 0;
    const end = ok => { clearTimeout(timer); v.onplaying = v.onerror = null; done(seq === testSeq ? ok : null); };
    timer = setTimeout(() => end(false), 15000);
    v.onplaying = () => end(true);
    v.onerror = () => { if (v.getAttribute('src') && !testHls) end(false); };
    if (Hls?.isSupported()) {
      testHls = new Hls({ manifestLoadingMaxRetry: 0 });
      testHls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) end(false); });
      testHls.loadSource(url); testHls.attachMedia(v);
    } else v.src = url;
    v.play().catch(() => {});
  });
}
function describeAddress() {
  const text = $('addUrl').value.trim();
  const a = readAddress(text, $('addDirect').checked);
  $('addKind').textContent = !text ? 'Pega la dirección de la señal (.m3u8) o de la página del canal.'
    : a.error ? '' : a.http ? 'Esta señal es http: el navegador no la deja ver dentro de la app, así que se abrirá aparte.' : a.web ? 'Es una página: se abrirá aparte, fuera de la app.' : 'Es una señal: se verá dentro de la app.';
  $('addDirectWrap').hidden = !text || (a.http && !$('addDirect').checked) || (!a.web && !$('addDirect').checked) || !!a.error && !$('addDirect').checked;
  $('addTry').hidden = !!text && !a.error && a.web;
}
function addMode(m) {
  $$('#addTabs button').forEach(b => { b.classList.toggle('on', b.dataset.mode === m); b.setAttribute('aria-pressed', b.dataset.mode === m); });
  $('addForm').hidden = m !== 'one'; $('manyForm').hidden = m !== 'many';
  stopTest();
}
function openEditor(c) {
  editing = c || null;
  $('addForm').reset(); $('manyForm').reset();
  $('addErr').textContent = $('manyErr').textContent = '';
  $('addErr').className = 'dlg-err';
  $('addTitle').textContent = c ? 'Editar canal' : 'Agregar canal';
  $('addSave').textContent = c ? 'Guardar cambios' : 'Agregar canal';
  $('addTabs').hidden = !!c; $('addDel').hidden = !c;
  if (c) {
    $('addName').value = c.name; $('addUrl').value = c.url;
    $('addCat').value = MY_CATS.some(([k]) => k === c.cat) ? c.cat : 'otros';
    $('addDirect').checked = !c.web && readAddress(c.url).web;
  } else $('addCat').value = MY_CATS.some(([k]) => k === tvCat) && view === 'tv' ? tvCat : 'futbol';
  addMode('one'); describeAddress();
  $('addDlg').showModal();
}
const COLORS = ['#0f766e', '#1d4ed8', '#7c3aed', '#be185d', '#b45309', '#15803d', '#b91c1c', '#0369a1'];
let made = 0;
const newChannel = (name, a, cat) => ({
  id: 'mio-' + Date.now().toString(36) + '-' + (made++).toString(36), cat, name: name.slice(0, 60),
  info: a.web ? 'Agregado por ti, se abre aparte' : 'Agregado por ti', color: COLORS[(custom.length + made) % COLORS.length], url: a.url, ...(a.web ? { web: true } : {}),
});
function saveCustom() { store.set('custom', custom); renderAll(); }
function showMine() { tvCat = 'mios'; $('tvQ').value = ''; setView('tv'); renderTV(); }

// Acepta "nombre, dirección" por línea, direcciones solas y listas M3U.
function parseMany(text, cat) {
  const out = [], seen = new Set(custom.map(c => c.url));
  let name = '', bad = 0, dup = 0;
  text.split(/\r?\n/).map(l => l.trim()).filter(Boolean).forEach(l => {
    if (/^#EXTINF/i.test(l)) { name = l.replace(/"[^"]*"/g, '').split(',').slice(1).join(',').trim(); return; }
    if (l[0] === '#') return;
    const m = /^(.*?)[\s,;|]*((?:https?:)\/\/\S+)$/i.exec(l);
    const a = m ? readAddress(m[2]) : { error: true };
    const n = (m && m[1].trim()) || name;
    name = '';
    if (a.error) { bad++; return; }
    if (seen.has(a.url)) { dup++; return; }
    seen.add(a.url);
    out.push(newChannel(n || new URL(a.url).hostname.replace(/^www\./, ''), a, cat));
  });
  return { out, bad, dup };
}

$('addBtn').onclick = () => openEditor();
$('addCancel').onclick = () => $('addDlg').close();
$('addDlg').addEventListener('close', () => { stopTest(); editing = null; });
$$('#addTabs button').forEach(b => { b.onclick = () => addMode(b.dataset.mode); });
$('addUrl').oninput = $('addDirect').onchange = () => { stopTest(); $('addErr').textContent = ''; $('addErr').className = 'dlg-err'; describeAddress(); };
$('addTry').onclick = async () => {
  const a = readAddress($('addUrl').value, $('addDirect').checked), e = $('addErr');
  e.className = 'dlg-err';
  if (a.error) { e.textContent = a.error; return; }
  e.className = 'dlg-err muted'; e.textContent = 'Probando la señal…';
  const ok = await testSignal(a.url);
  if (ok === null) return;
  e.className = 'dlg-err' + (ok ? ' good' : '');
  e.textContent = ok ? 'Funciona: llegó imagen.' : 'No llegó imagen. Puede estar apagada, vencida o no permitir verse en otras apps. Igual puedes guardarla.';
  if (!ok) stopTest();
};
$('addForm').onsubmit = e => {
  e.preventDefault();
  const err = m => { $('addErr').className = 'dlg-err'; $('addErr').textContent = m; };
  const name = $('addName').value.trim(), a = readAddress($('addUrl').value, $('addDirect').checked), cat = $('addCat').value;
  if (!name) { err('Escribe el nombre del canal.'); $('addName').focus(); return; }
  if (a.error) { err(a.error); $('addUrl').focus(); return; }
  const same = channels().find(c => c.url === a.url && c.id !== editing?.id);
  if (same) { err(`Esa dirección ya está en la app: ${same.name}.`); return; }
  const was = editing;
  if (was) custom = custom.map(c => c.id === was.id ? { ...newChannel(name, a, cat), id: was.id, color: was.color } : c);
  else custom.push(newChannel(name, a, cat));
  $('addDlg').close();
  saveCustom();
  if (!was) showMine();
  toast(was ? 'Cambios guardados' : 'Canal agregado');
};
$('addDel').onclick = () => {
  const c = editing;
  if (!c || !confirm(`¿Borrar el canal "${c.name}"?`)) return;
  custom = custom.filter(x => x.id !== c.id);
  favs = favs.filter(f => keyOf(f) !== 'tv:' + c.id); store.set('favs', favs);
  $('addDlg').close();
  if (current && current.kind === 'tv' && current.id === c.id) closePlayer();
  saveCustom(); toast('Canal borrado');
};
$('manyForm').onsubmit = e => {
  e.preventDefault();
  const { out, bad, dup } = parseMany($('manyText').value, $('manyCat').value);
  if (!out.length) {
    $('manyErr').textContent = dup ? 'Esos canales ya los tienes.' : bad ? 'Ninguna dirección sirve. Revisa que estén completas y empiecen por http o https.' : 'Escribe al menos un canal con su dirección.';
    return;
  }
  custom.push(...out);
  $('addDlg').close(); saveCustom(); showMine();
  toast([out.length === 1 ? '1 canal agregado' : out.length + ' canales agregados', dup ? dup + ' ya los tenías' : '', bad ? bad + ' con dirección que no sirve' : ''].filter(Boolean).join(', '), 4500);
};

// Los marcadores se refrescan solos mientras la app está a la vista.
setInterval(() => { if (!document.hidden && (view === 'home' || view === 'futbol')) loadMatches(); }, 65000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && (view === 'home' || view === 'futbol')) loadMatches(); });

renderAll();
loadMatches();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
