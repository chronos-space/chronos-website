// The landing, the film and its contact sheet (src/components/redesign/
// Film.astro). Scrolling plays the film: the landing first, then the five
// chapters, then the ending, where the last shot shrinks into frame 9 of the
// sheet while the other eight develop around it. Once developed, the sheet is
// the film's index: a film frame goes back to its chapter, a program frame
// opens its program.
//
// With reduced motion or a metered connection the film doesn't play: the
// page shows the landing, the chapters with their stills and the sheet, and
// the frames are plain links. The sheet's margin note works either way.
import { showProgram } from "./programs.js";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const HOLD = 0.06; // the share of the scroll that keeps the landing
const OUT = 0.17; // the share that develops the film into its sheet
const END = 1 - OUT;
const HERO_SHOT = 3; // the landing plays the production scene on a loop

/** The sheet's margin note follows the frame being pointed at. */
function startMargin(film) {
  const sheet = film.querySelector(".sheet");
  const frames = [...sheet.querySelectorAll(".frame")];
  const note = {
    n: film.querySelector(".m-n"),
    v: film.querySelector(".m-v"),
    t: film.querySelector(".m-t"),
  };
  const start = {
    n: note.n.textContent,
    v: note.v.textContent,
    t: note.t.textContent,
  };
  const show = (frame) => {
    if (!frame || frame.classList.contains("pick")) {
      Object.entries(start).forEach(
        ([k, text]) => (note[k].textContent = text),
      );
      return;
    }
    note.n.textContent = `Frame ${frames.indexOf(frame) + 1}`;
    note.v.textContent = `${frame.dataset.word}.`;
    note.t.textContent = frame.dataset.note;
  };
  sheet.addEventListener("pointerover", (e) =>
    show(e.target.closest(".frame")),
  );
  sheet.addEventListener("focusin", (e) => show(e.target.closest(".frame")));
  sheet.addEventListener("pointerleave", () => show(null));
}

export function startFilm() {
  const film = document.querySelector(".film");
  if (!film) return;
  startMargin(film);
  if (reduced.matches || navigator.connection?.saveData) {
    film.dataset.filmReady = "still";
    return;
  }
  play(film);
}

function play(film) {
  const stage = film.querySelector(".stage");
  const canvas = film.querySelector(".film-canvas");
  const ctx = canvas.getContext("2d");
  const hero = film.querySelector(".hero-copy");
  const poster = film.querySelector(".poster img");
  const shade = film.querySelector(".shade");
  const roll = film.querySelector(".roll");
  const side = roll.querySelector(".side");
  const sheet = roll.querySelector(".sheet");
  const ring = sheet.querySelector(".ring");
  const frames = [...sheet.querySelectorAll(".frame")];
  const pick = sheet.querySelector(".frame.pick");
  const pickImg = pick.querySelector("img");
  const others = frames.filter((f) => f !== pick);
  const chapters = [...film.querySelectorAll(".chap")];
  const rail = film.querySelector(".rail");
  const railButtons = [...rail.querySelectorAll("button")];
  const skip = film.querySelector(".skipfilm");
  const mark = document.getElementById("story");
  const shots = chapters.length;
  const seg = (END - HOLD) / shots;

  film.classList.add("is-live");
  roll.inert = true;
  frames.forEach((f) => {
    if (!f.dataset.program) f.dataset.lock = "Rewind";
  });

  // The film's frames, wide or tall to suit the screen, loaded shot by shot.
  const shape = () => (innerWidth / innerHeight < 0.9 ? "tall" : "wide");
  const sources = {
    wide: () => import("../journey-frames-wide.js"),
    tall: () => import("../journey-frames-tall.js"),
  };
  let current = shape();
  let urls = null;
  let images = [];
  let drawn = false;
  const load = (which) =>
    sources[which]().then(({ default: f }) => {
      if (which !== current) return;
      urls = f.frames;
      images = urls.map(() => null);
      ensure(HERO_SHOT);
      ensure(0);
      setTimeout(() => urls.forEach((_, i) => ensure(i)), 1200);
      ask();
    });
  const ensure = (shot) => {
    if (!urls || images[shot]) return images[shot];
    images[shot] = urls[shot].map((url) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = ask;
      img.src = url;
      return img;
    });
    return images[shot];
  };
  const frameOf = (shot, i) => {
    const list = ensure(shot);
    if (!list) return null;
    i = Math.max(0, Math.min(list.length - 1, i));
    const ok = (img) => img?.complete && img.naturalWidth;
    if (ok(list[i])) return list[i];
    for (let d = 1; d < list.length; d++) {
      if (ok(list[i - d])) return list[i - d];
      if (ok(list[i + d])) return list[i + d];
    }
    return null;
  };
  const count = (shot) => ensure(shot)?.length ?? 1;
  const cover = (img, alpha = 1) => {
    if (!img) return false;
    const w = canvas.width;
    const h = canvas.height;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const s = Math.max(w / iw, h / ih);
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, (w - iw * s) / 2, (h - ih * s) / 2, iw * s, ih * s);
    ctx.globalAlpha = 1;
    return true;
  };

  // Progress runs from the stage sticking under the navbar (0) to it letting
  // go (1).
  const stickAt = () => parseFloat(getComputedStyle(stage).top) || 0;
  const total = () => film.offsetHeight - stage.offsetHeight;
  const progress = () =>
    Math.min(
      1,
      Math.max(0, (stickAt() - film.getBoundingClientRect().top) / total()),
    );
  const goTo = (p) =>
    scrollTo({
      // In page coordinates: #app is positioned (the footer's curtain), so
      // offsetTop would count from it.
      top: film.getBoundingClientRect().top + scrollY - stickAt() + p * total(),
      behavior: reduced.matches ? "auto" : "smooth",
    });
  // "Our story" lands on the developed sheet.
  const placeMark = () => {
    mark.style.top = `${total() + document.querySelector(".bar").offsetHeight - stickAt()}px`;
  };

  // The circle round frame 9, drawn by hand.
  const circle = () => {
    const r = pick.getBoundingClientRect();
    const base = sheet.getBoundingClientRect();
    const pad = 14;
    const w = r.width + pad * 2;
    const h = r.height + pad * 2;
    Object.assign(ring.style, {
      left: `${r.left - base.left - pad}px`,
      top: `${r.top - base.top - pad}px`,
      width: `${w}px`,
      height: `${h}px`,
    });
    ring.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const cx = w / 2;
    const cy = h / 2;
    const rx = w / 2 - 4;
    const ry = h / 2 - 4;
    ring
      .querySelector("path")
      .setAttribute(
        "d",
        `M ${cx + rx * 0.2} ${cy - ry} C ${cx + rx * 1.05} ${cy - ry * 1.05}, ${cx + rx * 1.08} ${cy + ry * 0.9}, ${cx} ${cy + ry} S ${cx - rx * 1.06} ${cy + ry * 0.3}, ${cx - rx * 0.9} ${cy - ry * 0.45} S ${cx - rx * 0.1} ${cy - ry * 1.12}, ${cx + rx * 0.5} ${cy - ry * 0.86}`,
      );
  };

  let want = false;
  let heroFrame = 16;
  let heroStep = 1;
  let live = false;
  function ask() {
    if (!want) {
      want = true;
      requestAnimationFrame(render);
    }
  }

  function render() {
    want = false;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    if (shape() !== current) {
      current = shape();
      urls = null;
      load(current);
    }
    const p = progress();
    ctx.clearRect(0, 0, w, h);
    let ok;
    if (p < HOLD) {
      ok = cover(frameOf(HERO_SHOT, heroFrame) || (poster.complete && poster));
      const k = smooth(HOLD * 0.3, HOLD, p);
      if (k > 0) cover(frameOf(0, 0), k);
      hero.style.opacity = String(1 - smooth(0, HOLD * 0.7, p));
      hero.style.transform = `translateY(${(-p / HOLD) * 60}px)`;
      hero.style.visibility = "";
    } else {
      hero.style.opacity = "0";
      hero.style.visibility = "hidden";
      const q = Math.min((p - HOLD) / seg, shots - 1e-6);
      const i = Math.floor(q);
      const local = q - i;
      ok = cover(frameOf(i, Math.round(local * (count(i) - 1))));
      if (i < shots - 1 && local > 0.88)
        cover(frameOf(i + 1, 0), (local - 0.88) / 0.12);
      if (i + 1 < shots) ensure(i + 1);
    }
    if (ok && !drawn) {
      drawn = true;
      film.dataset.filmReady = "true";
    }

    const o = Math.max(0, (p - END) / OUT); // 0 → 1 through the ending
    chapters.forEach((c, i) => {
      const local = (p - HOLD - i * seg) / seg;
      const last = i === shots - 1;
      let a = local < 0 ? 0 : smooth(0, 0.14, local);
      a = last
        ? Math.min(a, 1 - smooth(0, 0.1, o))
        : local > 1.001
          ? 0
          : Math.min(a, 1 - smooth(0.82, 0.97, local));
      c.style.opacity = a.toFixed(3);
      c.style.transform = `translateY(${(1 - a) * 24}px)`;
      c.style.visibility = a > 0 ? "visible" : "hidden";
    });

    // The ending: the last shot shrinks into frame 9 while the rest develop.
    const e = smooth(0.06, 0.62, o);
    if (o > 0) {
      const S = stage.getBoundingClientRect();
      const T = pick.getBoundingClientRect();
      const W = S.width;
      const H = S.height;
      const t = {
        x: T.left - S.left,
        y: T.top - S.top,
        w: T.width,
        h: T.height,
      };
      const scale = 1 + (Math.max(t.w / W, t.h / H) - 1) * e;
      const cx = W / 2 + (t.x + t.w / 2 - W / 2) * e;
      const cy = H / 2 + (t.y + t.h / 2 - H / 2) * e;
      const R = {
        l: t.x * e,
        t: t.y * e,
        r: W - (W - t.x - t.w) * e,
        b: H - (H - t.y - t.h) * e,
      };
      const lx = (x) => W / 2 + (x - cx) / scale;
      const ly = (y) => H / 2 + (y - cy) / scale;
      canvas.style.transform = `translate(${(cx - W / 2).toFixed(1)}px, ${(cy - H / 2).toFixed(1)}px) scale(${scale.toFixed(4)})`;
      canvas.style.clipPath = `inset(${ly(R.t).toFixed(1)}px ${(W - lx(R.r)).toFixed(1)}px ${(H - ly(R.b)).toFixed(1)}px ${lx(R.l).toFixed(1)}px)`;
    } else {
      canvas.style.transform = "";
      canvas.style.clipPath = "";
    }
    canvas.style.opacity = String(1 - smooth(0.7, 0.8, o));
    pickImg.style.opacity = String(smooth(0.64, 0.8, o));
    shade.style.opacity = String(1 - e);
    sheet.style.opacity = String(smooth(0.06, 0.36, o));
    others.forEach((f, j) => {
      f.style.opacity = String(smooth(0.2 + j * 0.045, 0.36 + j * 0.045, o));
    });
    side.style.opacity = String(smooth(0.46, 0.74, o));
    side.style.transform = `translateY(${(1 - smooth(0.46, 0.74, o)) * 18}px)`;
    const railOn = p > HOLD * 0.6;
    rail.style.opacity = railOn ? String(1 - e) : "0";
    rail.style.visibility = railOn && e < 1 ? "" : "hidden";
    const skipOn = railOn && o === 0;
    skip.style.opacity = skipOn ? "0.9" : "0";
    skip.style.visibility = skipOn ? "" : "hidden";
    railButtons.forEach((b, i) => {
      const local = Math.min(1, Math.max(0, (p - HOLD - i * seg) / seg));
      b.querySelector("b").style.transform = `scaleX(${local})`;
      const on = p >= HOLD + i * seg && p < HOLD + (i + 1) * seg;
      if (on) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
    });
    const nowLive = o > 0.85;
    if (nowLive !== live) {
      live = nowLive;
      roll.inert = !live;
      if (live) circle();
      ring.classList.toggle("in", live);
    }
  }

  railButtons.forEach((b) => {
    b.addEventListener("click", () =>
      goTo(HOLD + (Number(b.dataset.i) + 0.08) * seg),
    );
  });
  film.querySelector(".cue").addEventListener("click", (e) => {
    e.preventDefault();
    goTo(HOLD + 0.08 * seg);
  });
  // The sheet is the film's index: film frames rewind, program frames open.
  sheet.addEventListener("click", (e) => {
    const frame = e.target.closest(".frame");
    if (!frame) return;
    e.preventDefault();
    if (frame.dataset.program) {
      showProgram(frame.dataset.program);
      document
        .getElementById("programs")
        .scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth" });
      return;
    }
    const shot = Number(frame.dataset.scene);
    goTo(HOLD + (shot + (frame.classList.contains("pick") ? 0.5 : 0.08)) * seg);
  });

  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", () => {
    placeMark();
    if (live) circle();
    ask();
  });
  // The landing's film moves on its own, only while it's the landing.
  setInterval(() => {
    if (reduced.matches || progress() > HOLD * 0.25 || document.hidden) return;
    heroFrame += heroStep;
    if (heroFrame >= count(HERO_SHOT) - 1 || heroFrame <= 0) heroStep *= -1;
    ask();
  }, 125);
  load(current);
  placeMark();
  render();
}
