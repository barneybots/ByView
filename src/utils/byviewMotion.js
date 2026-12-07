// ByView motion layer: pointer-driven 3D tilt on posters and cards, and a
// parallax on the home spotlight. Listeners sit on the document, so upstream
// components stay untouched; the CSS in styles/byview.css reads the custom
// properties set here (--rx/--ry tilt, --mx/--my glare spot, --px/--py
// parallax). Off when "reduce animations" is on (body.no-anim) or the OS asks
// for reduced motion.

const TILT_SELECTOR = ".card, .detail-poster";
const MAX_TILT = 8; // degrees at the card's edge

const motionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
const reduced = () =>
  document.body.classList.contains("no-anim") || !!motionQuery?.matches;

let tilted = null;
let parallaxed = null;
let lastEvent = null;
let frame = 0;

function clearTilt() {
  if (!tilted) return;
  for (const p of ["--rx", "--ry", "--mx", "--my"]) tilted.style.removeProperty(p);
  tilted.classList.remove("by-tilting");
  tilted = null;
}

function clearParallax() {
  if (!parallaxed) return;
  parallaxed.style.removeProperty("--px");
  parallaxed.style.removeProperty("--py");
  parallaxed = null;
}

function update() {
  frame = 0;
  const e = lastEvent;
  const target = e?.target instanceof Element ? e.target : null;
  if (!target || reduced()) {
    clearTilt();
    clearParallax();
    return;
  }

  const card = target.closest(TILT_SELECTOR);
  if (card !== tilted) clearTilt();
  if (card) {
    const r = card.getBoundingClientRect();
    const x = Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1);
    const y = Math.min(Math.max((e.clientY - r.top) / r.height, 0), 1);
    card.style.setProperty("--rx", `${((0.5 - y) * MAX_TILT * 2).toFixed(2)}deg`);
    card.style.setProperty("--ry", `${((x - 0.5) * MAX_TILT * 2).toFixed(2)}deg`);
    card.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    card.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
    card.classList.add("by-tilting");
    tilted = card;
  }

  const hero = target.closest(".hero, .detail-hero");
  if (hero !== parallaxed) clearParallax();
  if (hero) {
    const r = hero.getBoundingClientRect();
    hero.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    hero.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    parallaxed = hero;
  }
}

function schedule(e) {
  if (e.pointerType && e.pointerType !== "mouse") return;
  lastEvent = e;
  if (!frame) frame = requestAnimationFrame(update);
}

export function installByViewMotion() {
  document.addEventListener("pointermove", schedule, { passive: true });
  document.addEventListener("pointerover", schedule, { passive: true });
  // Pointer left the window: let everything settle back.
  document.documentElement.addEventListener("pointerleave", () => {
    lastEvent = null;
    clearTilt();
    clearParallax();
  });
  window.addEventListener("blur", () => {
    clearTilt();
    clearParallax();
  });
}
