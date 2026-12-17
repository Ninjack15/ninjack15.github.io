/* ============================================================
   NINJACK · Interacciones de la página
   Menú, animaciones de entrada, typewriter, fondo, cursor,
   barras de herramientas, copiar correo y visores 3D.
   ============================================================ */

import { initViewers } from './viewer.js';

/* ---------------- Navegación ---------------- */
const nav = document.getElementById('nav');
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');

const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 30);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

navToggle.addEventListener('click', () => {
  const open = navLinks.classList.toggle('is-open');
  navToggle.classList.toggle('is-open', open);
  navToggle.setAttribute('aria-expanded', String(open));
});

navLinks.querySelectorAll('a').forEach((a) =>
  a.addEventListener('click', () => {
    navLinks.classList.remove('is-open');
    navToggle.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
  })
);

/* Scroll-spy: resalta la sección visible */
const sections = [...document.querySelectorAll('section[id]')];
const spy = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      navLinks.querySelectorAll('a').forEach((a) => {
        a.classList.toggle('is-active', a.getAttribute('href') === `#${e.target.id}`);
      });
    });
  },
  { rootMargin: '-45% 0px -50% 0px' }
);
sections.forEach((s) => spy.observe(s));

/* ---------------- Aparición al hacer scroll ---------------- */
const revealIO = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('is-visible');
        revealIO.unobserve(e.target);
      }
    });
  },
  { threshold: 0.12 }
);
document.querySelectorAll('.reveal').forEach((el, i) => {
  el.style.transitionDelay = `${Math.min(i % 4, 3) * 90}ms`;
  revealIO.observe(el);
});

/* ---------------- Barras de herramientas ---------------- */
const toolIO = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('is-in');
        toolIO.unobserve(e.target);
      }
    });
  },
  { threshold: 0.4 }
);
document.querySelectorAll('.tool').forEach((t) => toolIO.observe(t));

/* ---------------- Typewriter del hero ---------------- */
const typedEl = document.getElementById('typed');
const phrases = [
  'Modelado 3D · High & Low Poly',
  'Texturizado que da vida a cada pieza',
  'Mundos e historias atrapantes',
  'Planos cinematográficos',
];

let phraseIndex = 0;
let charIndex = 0;
let deleting = false;

function typeLoop() {
  const current = phrases[phraseIndex];
  charIndex += deleting ? -1 : 1;
  typedEl.textContent = current.slice(0, charIndex);

  let delay = deleting ? 34 : 68;
  if (!deleting && charIndex === current.length) {
    delay = 1900;
    deleting = true;
  } else if (deleting && charIndex === 0) {
    deleting = false;
    phraseIndex = (phraseIndex + 1) % phrases.length;
    delay = 380;
  }
  setTimeout(typeLoop, delay);
}
typeLoop();

/* ---------------- Fondo animado (partículas) ---------------- */
const bg = document.getElementById('bgCanvas');
const ctx = bg.getContext('2d');
let particles = [];
let mouse = { x: 0, y: 0 };

function resizeBg() {
  bg.width = window.innerWidth;
  bg.height = window.innerHeight;
  const count = Math.min(90, Math.floor((bg.width * bg.height) / 22000));
  particles = Array.from({ length: count }, () => ({
    x: Math.random() * bg.width,
    y: Math.random() * bg.height,
    r: Math.random() * 1.8 + 0.6,
    vx: (Math.random() - 0.5) * 0.22,
    vy: (Math.random() - 0.5) * 0.22,
    a: Math.random() * 0.5 + 0.15,
    hot: Math.random() > 0.78,
    depth: Math.random() * 0.8 + 0.2,
  }));
}
resizeBg();
window.addEventListener('resize', resizeBg);

window.addEventListener('pointermove', (e) => {
  mouse.x = (e.clientX / window.innerWidth - 0.5) * 30;
  mouse.y = (e.clientY / window.innerHeight - 0.5) * 30;
});

function drawBg() {
  ctx.clearRect(0, 0, bg.width, bg.height);
  for (const p of particles) {
    p.x += p.vx;
    p.y += p.vy;
    if (p.x < -10) p.x = bg.width + 10;
    if (p.x > bg.width + 10) p.x = -10;
    if (p.y < -10) p.y = bg.height + 10;
    if (p.y > bg.height + 10) p.y = -10;

    const px = p.x + mouse.x * p.depth;
    const py = p.y + mouse.y * p.depth;
    ctx.beginPath();
    ctx.arc(px, py, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.hot
      ? `rgba(255, 120, 60, ${p.a})`
      : `rgba(200, 210, 235, ${p.a * 0.55})`;
    ctx.fill();
  }
  requestAnimationFrame(drawBg);
}
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  drawBg();
}

/* ---------------- Cursor luminoso ---------------- */
const glow = document.getElementById('cursorGlow');
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  let gx = 0, gy = 0, tx = 0, ty = 0;
  window.addEventListener('pointermove', (e) => {
    tx = e.clientX;
    ty = e.clientY;
    glow.classList.add('is-on');
  });
  document.addEventListener('mouseleave', () => glow.classList.remove('is-on'));
  (function follow() {
    gx += (tx - gx) * 0.14;
    gy += (ty - gy) * 0.14;
    glow.style.transform = `translate(${gx}px, ${gy}px) translate(-50%, -50%)`;
    requestAnimationFrame(follow);
  })();
}

/* ---------------- Copiar correo ---------------- */
const copyBtn = document.getElementById('copyEmail');
const copyMsg = document.getElementById('copyMsg');
const EMAIL = 'ninjack150@gmail.com';

copyBtn?.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(EMAIL);
    copyMsg.textContent = '✓ Correo copiado al portapapeles';
  } catch {
    copyMsg.textContent = EMAIL;
  }
  setTimeout(() => (copyMsg.textContent = ''), 2600);
});

/* ---------------- Año del footer ---------------- */
document.getElementById('year').textContent = new Date().getFullYear();

/* ---------------- Visores 3D ---------------- */
window.__ninjack = initViewers();
