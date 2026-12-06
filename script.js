(() => {
const MAX = 10;
const THEMES = {
  Ember:{a:'#ff8a5c',t:'rgba(30,14,10,.45)'},
  Ocean:{a:'#4cc9f0',t:'rgba(5,20,40,.5)'},
  Moss:{a:'#8fd18a',t:'rgba(8,24,12,.5)'},
  Violet:{a:'#b794f6',t:'rgba(22,10,40,.5)'},
  Rose:{a:'#ff7aa8',t:'rgba(40,8,22,.45)'},
  Mono:{a:'#e8e8e8',t:'rgba(0,0,0,.4)'}
};
const DEF = {theme:'Ember',cat:'nature',curl:'',ukey:'',dim:45,fresh:true,h24:true,name:'',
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
}
setInterval(tick, 1000);

/* theme */
function applyTheme(){
  const t = THEMES[S.theme] || THEMES.Ember;
  const r = document.documentElement.style;
  r.setProperty('--accent', t.a);
  r.setProperty('--tint', `rgba(0,0,0,${S.dim/100})`);
  $('shade').style.background = `radial-gradient(ellipse at center,transparent 30%,rgba(0,0,0,.55)),${t.t.replace(/[\d.]+\)$/, (S.dim/100)+')')}`;
  document.querySelectorAll('#themes button').forEach(b => b.classList.toggle('on', b.dataset.t === S.theme));
  if (S.cat === 'none') setBg(`linear-gradient(135deg,${t.a},#14141a 70%)`, true);
}
$('themes').innerHTML = Object.entries(THEMES).map(([n,t]) => `<button data-t="${n}" title="${n}" aria-label="${n}" style="background:${t.a}"></button>`).join('');
$('themes').onclick = e => { const b = e.target.closest('button'); if (b){ S.theme = b.dataset.t; save(); applyTheme(); } };

/* background images */
let front = $('bg'), back = $('bg2');
function setBg(val, isGradient){
  back.style.backgroundImage = isGradient ? val : `url("${val}")`;
  back.style.opacity = 1; front.style.opacity = 0;
  [front, back] = [back, front];
}
function preload(url){
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(url); i.onerror = rej; i.src = url; });
}
async function pickImage(){
  if (S.cat === 'none') return null;
  if (S.cat === 'custom') return S.curl || null;
  if (S.ukey){
    try {
      const r = await fetch(`https://api.unsplash.com/photos/random?orientation=landscape&query=${encodeURIComponent(S.cat)}&client_id=${encodeURIComponent(S.ukey)}`);
      if (r.ok){ const j = await r.json(); return j.urls.regular; }
    } catch {}
  }
  return `https://loremflickr.com/1920/1080/${encodeURIComponent(S.cat)}?lock=${Math.floor(Math.random()*99999)}`;
}
async function newBackground(forceNew){
  if (S.cat === 'none'){ applyTheme(); return; }
  let url = (!forceNew && !S.fresh) ? localStorage.getItem('hp_last') : null;
  if (!url) url = await pickImage();
  if (!url) return;
  try {
    await preload(url);
    setBg(url);
    try { localStorage.setItem('hp_last', url); } catch {}
  } catch {
    setBg(`linear-gradient(135deg,${(THEMES[S.theme]||THEMES.Ember).a},#14141a 70%)`, true);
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
    return `<div class="tile"><a href="${esc(l.u)}" class="tl" style="color:inherit;text-decoration:none"><div class="ic"><img alt="" data-host="${esc(host)}"></div><span>${esc(l.n)}</span></a><button class="x" data-i="${i}" aria-label="Remove ${esc(l.n)}">×</button></div>`;
  }).join('') + (S.links.length < MAX ? `<button class="tile add" id="addBtn"><div class="ic">+</div><span>Add link</span></button>` : '');
  box.querySelectorAll('img[data-host]').forEach(loadIcon);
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
$('edit').onclick = () => { editing = !editing; document.body.classList.toggle('editing', editing); $('edit').textContent = editing ? 'Done editing' : 'Edit links'; };

/* settings panel */
const P = $('panel');
$('gear').onclick = () => P.classList.toggle('open');
$('close').onclick = () => P.classList.remove('open');
$('refresh').onclick = () => newBackground(true);
function syncUI(){
  $('cat').value = S.cat; $('curl').value = S.curl; $('ukey').value = S.ukey;
  $('dim').value = S.dim; $('fresh').checked = S.fresh; $('h24').checked = S.h24; $('name').value = S.name;
  $('customBox').hidden = S.cat !== 'custom';
}
$('cat').onchange = e => { S.cat = e.target.value; $('customBox').hidden = S.cat !== 'custom'; save(); newBackground(true); };
$('curl').onchange = e => { S.curl = e.target.value.trim(); save(); newBackground(true); };
$('ukey').onchange = e => { S.ukey = e.target.value.trim(); save(); newBackground(true); };
$('dim').oninput = e => { S.dim = +e.target.value; save(); applyTheme(); };
$('fresh').onchange = e => { S.fresh = e.target.checked; save(); };
$('h24').onchange = e => { S.h24 = e.target.checked; save(); tick(); };
$('name').oninput = e => { S.name = e.target.value.trim().slice(0,30); save(); tick(); };
$('reset').onclick = () => { try { localStorage.removeItem('hp'); localStorage.removeItem('hp_last'); } catch {} S = {...DEF}; syncUI(); applyTheme(); renderLinks(); newBackground(true); tick(); };

/* keyboard: "/" focuses search */
document.addEventListener('keydown', e => { if (e.key === '/' && document.activeElement.tagName !== 'INPUT'){ e.preventDefault(); $('q').focus(); } });

/* boot */
syncUI(); applyTheme(); renderLinks(); tick();
const minWait = new Promise(r => setTimeout(r, 1400));
Promise.all([newBackground(false), minWait]).finally(() => $('loader').classList.add('done'));
})();
