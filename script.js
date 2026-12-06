(() => {
const MAX = 10;
const THEMES = {
  Auto:{a:'#ff8a5c',t:'rgba(0,0,0,.4)'},
  Ember:{a:'#ff8a5c',t:'rgba(30,14,10,.45)'},
  Ocean:{a:'#4cc9f0',t:'rgba(5,20,40,.5)'},
  Moss:{a:'#8fd18a',t:'rgba(8,24,12,.5)'},
  Violet:{a:'#b794f6',t:'rgba(22,10,40,.5)'},
  Rose:{a:'#ff7aa8',t:'rgba(40,8,22,.45)'},
  Mono:{a:'#e8e8e8',t:'rgba(0,0,0,.4)'}
};
const DEF = {theme:'Auto',eng:'g',city:'',cat:'nature',curl:'',ukey:'',dim:45,fresh:false,h24:true,name:'',
  links:[{n:'YouTube',u:'https://www.youtube.com'},{n:'Gmail',u:'https://mail.google.com'},{n:'GitHub',u:'https://github.com'}]};
const $ = id => document.getElementById(id);
const load = () => { try { return {...DEF, ...JSON.parse(localStorage.getItem('hp') || '{}')}; } catch { return {...DEF}; } };
let S = load();
const save = () => { try { localStorage.setItem('hp', JSON.stringify(S)); } catch {} };

/* clock + greeting */
function tick(){
  const d = new Date();
  $('clock').textContent = d.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',hour12:!S.h24}).replace(/^0(?=\d:)/,'');
  const h = d.getHours();
  const g = h<5?'Still up':h<12?'Good morning':h<18?'Good afternoon':'Good evening';
  $('greet').textContent = S.name ? `${g}, ${S.name}` : g;
  $('date').textContent = d.toLocaleDateString([], {weekday:'long', day:'numeric', month:'long'});
}
setInterval(tick, 1000);

let photoColor = null;
const acc = () => (S.theme === 'Auto' && photoColor) ? photoColor : (THEMES[S.theme] || THEMES.Ember).a;
function lift(hex){
  const n = parseInt(hex.slice(1),16), r = (n>>16)/255, g = (n>>8&255)/255, b = (n&255)/255;
  const M = Math.max(r,g,b), m = Math.min(r,g,b), l = (M+m)/2; let h = 0, s = 0;
  if (M !== m){ const d = M-m; s = d/(1-Math.abs(2*l-1)); h = M===r ? ((g-b)/d)%6 : M===g ? (b-r)/d+2 : (r-g)/d+4; }
  return `hsl(${Math.round(h*60+360)%360} ${Math.max(55,Math.round(s*100))}% 66%)`;
}
/* theme */
function applyTheme(){
  const t = THEMES[S.theme] || THEMES.Ember;
  const r = document.documentElement.style;
  r.setProperty('--accent', acc());
  const fav = $('fav');
  if (fav) fav.href = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#14141a"/><circle cx="32" cy="32" r="17" fill="none" stroke="${acc()}" stroke-width="8"/><circle cx="32" cy="32" r="6" fill="#fff"/></svg>`);
  r.setProperty('--tint', `rgba(0,0,0,${S.dim/100})`);
  $('shade').style.background = `radial-gradient(ellipse at center,transparent 30%,rgba(0,0,0,.55)),${t.t.replace(/[\d.]+\)$/, (S.dim/100)+')')}`;
  document.querySelectorAll('#themes button').forEach(b => b.classList.toggle('on', b.dataset.t === S.theme));
  if (onGradient) setBg(grad(), true);
}
$('themes').innerHTML = Object.entries(THEMES).map(([n,t]) => `<button data-t="${n}" title="${n}" aria-label="${n}" style="background:${n==='Auto'?'conic-gradient(#ff8a5c,#4cc9f0,#8fd18a,#b794f6,#ff7aa8,#ff8a5c)':t.a}"></button>`).join('');
$('themes').onclick = e => { const b = e.target.closest('button'); if (b){ S.theme = b.dataset.t; save(); applyTheme(); } };

/* background images */
let front = $('bg'), back = $('bg2'), onGradient = false;
const grad = () => `linear-gradient(135deg,${acc()},#14141a 70%)`;
function setBg(val, isGradient){
  onGradient = !!isGradient;
  back.style.backgroundImage = isGradient ? val : `url("${val}")`;
  back.style.opacity = 1; front.style.opacity = 0;
  [front, back] = [back, front];
}
const preload = url => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(url); i.onerror = rej; i.src = url; });
function toast(msg){
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 4500);
}
function setCredit(c){
  const el = $('credit');
  el.innerHTML = c ? `Photo by <a href="${esc(c.l)}" target="_blank" rel="noopener">${esc(c.n)}</a> on <a href="https://unsplash.com/?utm_source=homepage&utm_medium=referral" target="_blank" rel="noopener">Unsplash</a>` : '';
}
async function fetchUnsplash(){
  const r = await fetch(`https://api.unsplash.com/photos/random?orientation=landscape&query=${encodeURIComponent(S.cat)}&client_id=${encodeURIComponent(S.ukey)}`);
  if (r.status === 401) throw new Error('Unsplash rejected that key. Check it in Customize.');
  if (r.status === 403) throw new Error('Unsplash limit reached. Free keys allow 50 requests an hour.');
  if (!r.ok) throw new Error('Unsplash error ' + r.status);
  const p = await r.json();
  return {c:p.color, u:p.urls.regular, n:p.user.name, l:p.links.html + '?utm_source=homepage&utm_medium=referral'};
}
async function newBackground(forceNew){
  setCredit(null);
  if (S.cat === 'none'){ setBg(grad(), true); return; }
  try {
    if (S.cat === 'custom'){
      if (!S.curl){ setBg(grad(), true); return; }
      await preload(S.curl); setBg(S.curl); return;
    }
    if (!S.ukey){ setBg(grad(), true); toast('Add your Unsplash access key in Customize to load photos.'); return; }
    let img = null;
    if (!forceNew && !S.fresh){ try { img = JSON.parse(localStorage.getItem('hp_last')); } catch {} }
    if (!img || !img.u){ img = await fetchUnsplash(); }
    await preload(img.u);
    setBg(img.u); setCredit(img); photoColor = img.c ? lift(img.c) : null; applyTheme();
    try { localStorage.setItem('hp_last', JSON.stringify(img)); } catch {}
  } catch (e) {
    setBg(grad(), true);
    toast(e && e.message && !/^undefined/.test(e.message) ? e.message : 'Could not load an image. Check your connection.');
  }
}

/* quick links */
let editing = false;
function norm(u){
  u = u.trim(); if (!u) return null;
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  try { const x = new URL(u); return /^https?:$/.test(x.protocol) && x.hostname.includes('.') ? x.href : null; } catch { return null; }
}
const esc = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function iconSources(host){
  return [
    `https://www.google.com/s2/favicons?domain=${host}&sz=64`,
    `https://icons.duckduckgo.com/ip3/${host}.ico`,
    `https://${host}/favicon.ico`
  ];
}
function loadIcon(img){
  const host = img.dataset.host, srcs = iconSources(host);
  let i = 0;
  const next = () => {
    if (i >= srcs.length){
      const l = document.createElement('div');
      l.className = 'ltr';
      l.textContent = host.replace(/^www\./,'')[0].toUpperCase();
      img.replaceWith(l);
      return;
    }
    img.src = srcs[i++];
  };
  img.referrerPolicy = 'no-referrer';
  img.onerror = next;
  img.onload = () => { if (img.naturalWidth < 2) next(); };
  next();
}
function renderLinks(){
  const box = $('links');
  box.innerHTML = S.links.map((l,i) => {
    const host = new URL(l.u).hostname;
    return `<div class="tile" data-i="${i}"><span class="n">${(i+1)%10}</span><a href="${esc(l.u)}" class="tl" style="color:inherit;text-decoration:none"><div class="ic"><img alt="" data-host="${esc(host)}"></div><span>${esc(l.n)}</span></a><button class="x" data-i="${i}" aria-label="Remove ${esc(l.n)}">×</button></div>`;
  }).join('') + (S.links.length < MAX ? `<button class="tile add" id="addBtn"><div class="ic">+</div><span>Add link</span></button>` : '');
  box.querySelectorAll('img[data-host]').forEach(loadIcon);
  box.querySelectorAll('.tile[data-i]').forEach(t => t.draggable = editing);
}
$('links').onclick = e => {
  const x = e.target.closest('.x');
  if (x){ S.links.splice(+x.dataset.i, 1); save(); renderLinks(); return; }
  if (e.target.closest('#addBtn')){ $('lf').reset(); $('err').textContent=''; $('dlg').showModal(); $('lname').focus(); }
  if (editing && e.target.closest('.tl')) e.preventDefault();
};
$('lf').onsubmit = e => {
  const u = norm($('lurl').value), n = $('lname').value.trim();
  if (!u){ e.preventDefault(); $('err').textContent = 'Enter a valid address, like github.com'; return; }
  if (S.links.length >= MAX){ e.preventDefault(); $('err').textContent = `Limit is ${MAX} links.`; return; }
  S.links.push({n, u}); save(); renderLinks();
};
$('lcancel').onclick = () => $('dlg').close();
$('edit').onclick = () => { editing = !editing; document.body.classList.toggle('editing', editing); $('edit').textContent = editing ? 'Done editing' : 'Edit links'; renderLinks(); };

/* settings panel */
const P = $('panel');
$('gear').onclick = () => P.classList.toggle('open');
$('close').onclick = () => P.classList.remove('open');
$('refresh').onclick = () => newBackground(true);
function syncUI(){
  $('cat').value = S.cat; $('curl').value = S.curl; $('ukey').value = S.ukey;
  $('dim').value = S.dim; $('fresh').checked = S.fresh; $('h24').checked = S.h24; $('name').value = S.name; $('city').value = S.city;
  $('curl').hidden = S.cat !== 'custom';
}
$('ksave').onclick = () => {
  S.ukey = $('ukey').value.trim(); save();
  if (!S.ukey){ toast('Paste your Unsplash access key first.'); return; }
  if (S.cat === 'none' || S.cat === 'custom'){ S.cat = 'nature'; $('cat').value = 'nature'; $('curl').hidden = true; save(); }
  newBackground(true);
};
$('cat').onchange = e => { S.cat = e.target.value; $('curl').hidden = S.cat !== 'custom'; save(); newBackground(true); };
$('curl').onchange = e => { S.curl = e.target.value.trim(); save(); newBackground(true); };
$('dim').oninput = e => { S.dim = +e.target.value; save(); applyTheme(); };
$('fresh').onchange = e => { S.fresh = e.target.checked; save(); };
$('h24').onchange = e => { S.h24 = e.target.checked; save(); tick(); };
$('name').oninput = e => { S.name = e.target.value.trim().slice(0,30); save(); tick(); };
$('reset').onclick = () => { try { localStorage.removeItem('hp'); localStorage.removeItem('hp_last'); } catch {} S = {...DEF}; photoColor = null; renderEng(); weather(); syncUI(); applyTheme(); renderLinks(); newBackground(true); tick(); };

/* search engines: pills, and "!y cats" style prefixes */
const ENG = {
  g:{n:'Google', u:'https://www.google.com/search?q='},
  i:{n:'Images', u:'https://www.google.com/search?tbm=isch&q='},
  y:{n:'YouTube', u:'https://www.youtube.com/results?search_query='},
  m:{n:'Maps', u:'https://www.google.com/maps/search/'},
  h:{n:'GitHub', u:'https://github.com/search?q='}
};
function renderEng(){
  if (!ENG[S.eng]) S.eng = 'g';
  $('eng').innerHTML = Object.entries(ENG).map(([k,v]) => `<button type="button" class="pill${k===S.eng?' on':''}" data-k="${k}" title="Type !${k} before a search">${v.n}</button>`).join('');
  $('q').placeholder = 'Search ' + ENG[S.eng].n;
}
$('eng').onclick = e => { const b = e.target.closest('.pill'); if (b){ S.eng = b.dataset.k; save(); renderEng(); $('q').focus(); } };
$('sf').onsubmit = e => {
  e.preventDefault();
  let v = $('q').value.trim(), k = S.eng; if (!v) return;
  const m = v.match(/^!(\w)\s+(.+)/);
  if (m && ENG[m[1]]){ k = m[1]; v = m[2]; }
  else if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(v)){ const u = norm(v); if (u){ location.href = u; return; } }
  location.href = ENG[k].u + encodeURIComponent(v);
};

/* weather (Open-Meteo, no key) */
const WX = {0:'Clear',1:'Mostly clear',2:'Partly cloudy',3:'Overcast',45:'Fog',48:'Fog',51:'Drizzle',53:'Drizzle',55:'Drizzle',61:'Light rain',63:'Rain',65:'Heavy rain',71:'Light snow',73:'Snow',75:'Heavy snow',80:'Showers',81:'Showers',82:'Heavy showers',95:'Thunderstorm'};
async function weather(){
  const el = $('wx');
  if (!S.city){ el.textContent = ''; return; }
  try {
    let g = null; try { g = JSON.parse(localStorage.getItem('hp_geo')); } catch {}
    if (!g || g.q !== S.city){
      const [nm, cc] = S.city.split(',').map(s => s.trim());
      const code = cc ? (cc.toUpperCase() === 'UK' ? 'GB' : cc.toUpperCase()) : '';
      const r = await (await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&name=' + encodeURIComponent(nm) + (/^[A-Z]{2}$/.test(code) ? '&countryCode=' + code : ''))).json();
      const p = r.results && r.results[0];
      if (!p){ el.textContent = 'City not found'; return; }
      g = {q:S.city, lat:p.latitude, lon:p.longitude, n:p.name};
      try { localStorage.setItem('hp_geo', JSON.stringify(g)); } catch {}
    }
    const w = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${g.lat}&longitude=${g.lon}&current=temperature_2m,weather_code`)).json();
    el.textContent = `${Math.round(w.current.temperature_2m)}°C, ${WX[w.current.weather_code] || 'Unsettled'} in ${g.n.replace(/londonderry/i, 'Derry')}`;
  } catch { el.textContent = ''; }
}
$('city').onchange = e => { S.city = e.target.value.trim(); save(); weather(); };

/* backup */
$('exp').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({...S, ukey:''}, null, 2)], {type:'application/json'}));
  a.download = 'homepage-backup.json'; a.click();
};
$('imp').onclick = () => $('impf').click();
$('impf').onchange = async e => {
  try {
    const d = JSON.parse(await e.target.files[0].text());
    S = {...DEF, ...d, ukey:S.ukey};
    S.links = (Array.isArray(S.links) ? S.links : []).filter(l => l && typeof l.u === 'string' && norm(l.u)).slice(0, MAX);
    save(); syncUI(); applyTheme(); renderLinks(); renderEng(); tick(); weather(); newBackground(true); toast('Backup imported.');
  } catch { toast('That file is not a valid backup.'); }
  e.target.value = '';
};

/* drag to reorder (in edit mode) */
let dragI = null; const LB = $('links');
LB.addEventListener('dragstart', e => { const t = e.target.closest('.tile[data-i]'); if (t && editing){ dragI = +t.dataset.i; e.dataTransfer.effectAllowed = 'move'; } });
LB.addEventListener('dragover', e => { if (dragI !== null) e.preventDefault(); });
LB.addEventListener('drop', e => {
  const t = e.target.closest('.tile[data-i]'); if (dragI === null || !t) return;
  e.preventDefault(); const [m] = S.links.splice(dragI, 1); S.links.splice(+t.dataset.i, 0, m);
  dragI = null; save(); renderLinks();
});
LB.addEventListener('dragend', () => { dragI = null; });

/* gentle parallax */
if (!matchMedia('(prefers-reduced-motion: reduce)').matches){
  document.addEventListener('mousemove', e => {
    const r = document.documentElement.style;
    r.setProperty('--px', ((e.clientX/innerWidth - .5) * -22) + 'px');
    r.setProperty('--py', ((e.clientY/innerHeight - .5) * -22) + 'px');
  });
}

/* keyboard: "/" focuses search */
document.addEventListener('keydown', e => { if (e.key === '/' && document.activeElement.tagName !== 'INPUT'){ e.preventDefault(); $('q').focus(); return; }
  if (!/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName) && !e.ctrlKey && !e.altKey && !e.metaKey && /^\d$/.test(e.key)){
    const l = S.links[(+e.key + 9) % 10]; if (l) location.href = l.u;
  }
});

/* boot */
const hideLoader = () => $('loader').classList.add('done');
setTimeout(hideLoader, 6000); // failsafe so the loader can never hang
try {
  syncUI(); applyTheme(); renderLinks(); renderEng(); weather(); tick();
  const minWait = new Promise(r => setTimeout(r, 1400));
  Promise.all([newBackground(false), minWait]).catch(() => {}).finally(() => {
    hideLoader();
    if (!S.ukey && S.cat !== 'none' && S.cat !== 'custom') P.classList.add('open');
  });
} catch (e) { console.error(e); hideLoader(); }
})();
