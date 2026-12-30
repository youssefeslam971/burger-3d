import * as THREE from './assets/vendor/three.module.js';

/* ============ الإعدادات — غيّر اسم المطعم من هنا وبس ============ */
const CONFIG = {
  brand: 'BURGER',
  brandAr: 'برجر',
  currency: 'ج',
  items: [
    { id:'classic', name:'كلاسيك برجر', desc:'لحمة ١٥٠ جرام، جبنة شيدر، خس، طماطم، صوص البيت.', price:120 },
    { id:'double',  name:'دبل تشيز',    desc:'طبقتين لحمة وطبقتين جبنة سايحة على بعض.', price:165 },
    { id:'smoky',   name:'سموكي برجر',  desc:'لحمة مدخنة، بصل كراميل، وصوص باربكيو.', price:185 },
    { id:'combo',   name:'كومبو فرایز', desc:'فرایز كبيرة مقرمشة + كولا مثلجة.', price:60 }
  ]
};

document.querySelectorAll('[data-brand]').forEach(el => el.textContent = CONFIG.brand);
document.querySelectorAll('[data-brand-ar]').forEach(el => el.textContent = CONFIG.brandAr);

const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
if (gsap && ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

/* ============ Lenis ============ */
let lenis = null;
if (window.Lenis) {
  lenis = new window.Lenis({ duration: 1.1, smoothWheel: true, touchMultiplier: 1.6 });
  if (gsap) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const t = document.querySelector(a.getAttribute('href'));
    if (!t) return; e.preventDefault(); lenis.scrollTo(t, { offset: -10, duration: 1.4 });
  }));
}

/* ============ المنيو ============ */
const cardsEl = document.getElementById('cards');
CONFIG.items.forEach(it => {
  const el = document.createElement('article');
  el.className = 'card';
  el.innerHTML = `<div class="c-top"><h3>${it.name}</h3><span class="price">${it.price} ${CONFIG.currency}</span></div>
    <p>${it.desc}</p><button class="add" data-id="${it.id}">أضف +</button>`;
  cardsEl.appendChild(el);
});

/* ============ السلة والفاتورة ============ */
const cart = new Map();
const linesEl = document.getElementById('lines');
const totalEl = document.getElementById('total');
const paperEl = document.getElementById('paper');
let total = 0;

function renderCart(animate) {
  const items = [...cart.entries()];
  if (!items.length) {
    linesEl.innerHTML = '<div class="line empty"><span class="l-name">لسه مفيش حاجة — زوّد من المنيو</span></div>';
  } else {
    linesEl.innerHTML = items.map(([id, q]) => {
      const it = CONFIG.items.find(x => x.id === id);
      return `<div class="line"><span class="l-name">${it.name} ×${q}</span><span class="l-price">${it.price * q}</span></div>`;
    }).join('');
  }
  const sum = items.reduce((a, [id, q]) => a + CONFIG.items.find(x => x.id === id).price * q, 0);
  if (gsap && animate) {
    const o = { v: total };
    gsap.to(o, { v: sum, duration: .7, ease: 'power2.out', onUpdate: () => totalEl.textContent = Math.round(o.v) });
    const last = linesEl.lastElementChild;
    if (last) gsap.from(last, { opacity: 0, y: -10, duration: .45, ease: 'power2.out' });
    if (paperEl) gsap.fromTo(paperEl, { scale: 1 }, { scale: 1.012, duration: .18, yoyo: true, repeat: 1, ease: 'power1.inOut' });
  } else {
    totalEl.textContent = sum;
  }
  total = sum;
}
renderCart(false);

cardsEl.addEventListener('click', e => {
  const b = e.target.closest('.add'); if (!b) return;
  const id = b.dataset.id;
  cart.set(id, (cart.get(id) || 0) + 1);
  renderCart(true);
  b.textContent = 'اتضاف ✓';
  setTimeout(() => b.textContent = 'أضف +', 900);
});

const confirmBtn = document.getElementById('confirm');
const stamp = document.getElementById('stamp');
confirmBtn.addEventListener('click', () => {
  if (cart.size === 0) { confirmBtn.textContent = 'اختار حاجة من المنيو الأول'; setTimeout(()=>confirmBtn.textContent='أكد الطلب',1600); return; }
  document.getElementById('code').textContent = '#' + Math.floor(1000 + Math.random() * 8999);
  stamp.classList.add('show');
  if (gsap) gsap.fromTo(stamp, { opacity: 0, scale: .6, rotate: -12 }, { opacity: 1, scale: 1, rotate: -4, duration: .5, ease: 'back.out(1.7)' });
  confirmBtn.textContent = 'تم الاستلام ✓';
  confirmBtn.disabled = true;
});

/* ============ المشهد ثلاثي الأبعاد ============ */
const canvas = document.getElementById('gl');
const LAYERS = [
  { src: 'bun_bottom.png', w: 304, h: 206 },
  { src: 'patty.png',      w: 304, h: 208 },
  { src: 'cheese.png',     w: 304, h: 213 },
  { src: 'tomato.png',     w: 304, h: 137 },
  { src: 'lettuce.png',    w: 304, h: 202 },
  { src: 'bun_top.png',    w: 304, h: 243 }
];
const OVERLAP = [0, 140, 95, 80, 105, 100];
const FIT_H = 690;
const NUDGE = [58, 0, 0, 0, 0, 0];

let renderer, scene, camera, group, meshes = [], clock, unitsPerPx = 1;
let W = innerWidth, H = innerHeight;
const state = { explode: 0, x: 0, y: 0, scale: 1, opacity: 1, rotY: 0, rotX: 0 };
const target = { explode: 0, x: 0, y: 0, scale: 1, opacity: 1, rotY: 0, rotX: 0 };
let stackH = 0, baseY = [];
let intro = 0;
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

function computeLayout() {
  baseY = []; let y = 0;
  LAYERS.forEach((l, i) => { baseY.push(y + l.h / 2); y += l.h - (OVERLAP[i] || 0); });
  stackH = y;
  const c = stackH / 2;
  baseY = baseY.map(v => v - c);
}

function initThree() {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 100);
  camera.position.set(0, 0, 14);
  group = new THREE.Group();
  scene.add(group);
  computeLayout();
  const loader = new THREE.TextureLoader();
  LAYERS.forEach((l, i) => {
    const geo = new THREE.PlaneGeometry(l.w, l.h);
    const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 1 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = i;
    mesh.position.y = baseY[i];
    loader.load('assets/layers/' + l.src, tex => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      mat.map = tex; mat.needsUpdate = true;
    });
    meshes.push(mesh); group.add(mesh);
  });
  clock = new THREE.Clock();
  resize();
  requestAnimationFrame(loop);
}

function resize() {
  W = innerWidth; H = innerHeight;
  if (!renderer) return;
  renderer.setSize(W, H, false);
  camera.aspect = W / H; camera.updateProjectionMatrix();
  const visH = 2 * Math.tan((camera.fov / 2) * Math.PI / 180) * camera.position.z;
  unitsPerPx = visH / H;
  const targetPx = Math.min(H * (W < 900 ? 0.40 : 0.60), 620);
  const fit = targetPx / FIT_H;
  group.scale.setScalar(unitsPerPx * fit);
  updateKeyframes();
}

/* ============ خريطة السكرول ============ */
let KEYS = [];
function updateKeyframes() {
  const mobile = W < 900;
  const xL = mobile ? 0 : -W * 0.34;
  const xR = mobile ? 0 : W * 0.28;
  const yUp = mobile ? H * 0.34 : H * 0.14;
  KEYS = [
    { p: 0.00, explode: 0,    x: mobile ? 0 : -W * 0.10, y: yUp * 0.78, scale: mobile ? 0.66 : 0.84, opacity: 1, rotY: -0.18 },
    { p: 0.15, explode: 0.12, x: xL * 0.7,  y: yUp * 0.9, scale: 0.80, opacity: 1, rotY: 0.06 },
    { p: 0.33, explode: 1,    x: xL,        y: yUp * 0.35, scale: 0.62, opacity: 1, rotY: 0.22 },
    { p: 0.48, explode: 0.05, x: xR,        y: yUp * 0.8,  scale: 0.74, opacity: 1, rotY: -0.2 },
    { p: 0.62, explode: 0.2,  x: xR * 1.1,  y: yUp * 1.0,  scale: 0.6,  opacity: 0.35, rotY: 0.1 },
    { p: 0.74, explode: 0.4,  x: 0,         y: H * 0.24,   scale: 0.45, opacity: 0, rotY: 0.3 },
    { p: 1.00, explode: 0.5,  x: 0,         y: H * 0.28,   scale: 0.4,  opacity: 0, rotY: 0.4 }
  ];
}

const smooth = t => t * t * (3 - 2 * t);
function sample(p) {
  for (let i = 0; i < KEYS.length - 1; i++) {
    const a = KEYS[i], b = KEYS[i + 1];
    if (p >= a.p && p <= b.p) {
      const t = smooth((p - a.p) / (b.p - a.p || 1));
      return {
        explode: a.explode + (b.explode - a.explode) * t,
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        scale: a.scale + (b.scale - a.scale) * t,
        opacity: a.opacity + (b.opacity - a.opacity) * t,
        rotY: a.rotY + (b.rotY - a.rotY) * t
      };
    }
  }
  return KEYS[KEYS.length - 1];
}

let progress = 0;
function onScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  progress = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
  const p = progress;
  const s = sample(p);
  Object.assign(target, s);
  target.y = s.y * unitsPerPx; // px up -> world +y
  target.x = s.x * unitsPerPx;
  const cls = p > 0.62 && p < 0.86 ? 'cream' : (p >= 0.86 ? '' : (p > 0.40 ? 'red' : (p > 0.16 ? 'warm' : '')));
  document.body.classList.remove('cream', 'warm', 'red');
  if (cls) document.body.classList.add(cls);
}
addEventListener('scroll', onScroll, { passive: true });

function loop() {
  requestAnimationFrame(loop);
  if (document.hidden) return;
  const t = clock.getElapsedTime();
  const k = 0.11;
  ['explode','x','y','scale','opacity','rotY'].forEach(key => state[key] += (target[key] - state[key]) * k);
  mouse.x += (mouse.tx - mouse.x) * .06; mouse.y += (mouse.ty - mouse.y) * .06;
  if (group) {
    group.position.set(state.x, state.y, 0);
    const sc = unitsPerPx * (Math.min(H * (W < 900 ? 0.40 : 0.60), 620) / FIT_H) * state.scale;
    group.scale.setScalar(sc);
    group.rotation.y = state.rotY + mouse.x * .25 + Math.sin(t * .5) * .04;
    group.rotation.x = -0.06 + mouse.y * .12;
    const gap = state.explode * 104;
    intro = Math.min(1, intro + 0.014);
    meshes.forEach((m, i) => {
      const off = (i - (LAYERS.length - 1) / 2) * gap;
      const d = Math.min(1, Math.max(0, intro * 1.55 - i * 0.11));
      const e = 1 - Math.pow(1 - d, 3);
      m.position.y = baseY[i] + (NUDGE[i] || 0) + off + (1 - e) * (stackH * 1.15);
      m.position.z = (i - 2.5) * state.explode * 9;
      m.rotation.z = (i - 2.5) * state.explode * 0.006;
      m.material.opacity = state.opacity * e;
      m.visible = state.opacity * e > 0.02;
    });
  }
  renderer.render(scene, camera);
}

addEventListener('mousemove', e => { mouse.tx = (e.clientX / innerWidth - .5) * 2; mouse.ty = (e.clientY / innerHeight - .5) * 2; }, { passive: true });
addEventListener('resize', () => { clearTimeout(window.__rz); window.__rz = setTimeout(resize, 150); });

try { initThree(); onScroll(); } catch (err) { console.warn('3D disabled', err); canvas.style.display = 'none'; }

/* ============ حركات النصوص ============ */
if (gsap && ScrollTrigger) {
  gsap.utils.toArray('.ings li').forEach((el, i) => {
    gsap.from(el, { opacity: 0, y: 26, duration: .6, ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 88%' } });
  });
  gsap.utils.toArray('.card').forEach((el, i) => {
    gsap.from(el, { opacity: 0, y: 30, duration: .6, delay: i * .06, ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 90%' } });
  });
  gsap.utils.toArray('.hero-copy > *').forEach((el, i) => {
    gsap.from(el, { opacity: 0, y: 24, duration: .8, delay: .15 + i * .1, ease: 'power2.out' });
  });
  ScrollTrigger.create({
    trigger: '#receipt', start: 'top 65%', once: true,
    onEnter: () => {
      if (!cart.size) { cart.set('classic', 1); cart.set('combo', 1); renderCart(true); }
      else renderCart(true);
    }
  });
}
