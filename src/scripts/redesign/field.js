// The contact card's dither field, after the sign-off on ramikronbi.com: a
// slow, warped flow of the brand red, drawn in 4 × 4 ordered (Bayer)
// dither, coarse pixels on a 2D canvas. CSS keeps it to the card's top
// corner. It moves only while it's on screen, faster while the card is
// pointed at, and holds still with reduced motion.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(
  (v) => (v + 0.5) / 16,
);
const CELL = 4; // CSS pixels per dither dot
const RED = [224, 133, 124];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

export function startField() {
  const canvas = document.querySelector("#contact .field");
  const card = canvas?.closest(".contact-card");
  if (!canvas || !card) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  let image = null;
  let w = 0;
  let h = 0;
  let t = Math.random() * 100;
  let speed = 0.18;
  let visible = false;
  let last = 0;
  let frame = 0;

  const size = () => {
    w = Math.max(1, Math.ceil(canvas.clientWidth / CELL));
    h = Math.max(1, Math.ceil(canvas.clientHeight / CELL));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      image = ctx.createImageData(w, h);
    }
  };

  const draw = () => {
    if (!image) return;
    const px = image.data;
    for (let y = 0; y < h; y++) {
      const ny = y / h;
      for (let x = 0; x < w; x++) {
        const nx = x / w;
        // Ribbons: diagonal bands, bent by two slow waves, bright at their
        // crests and falling off into the dither around them.
        const warp =
          Math.sin(ny * 3.2 + t * 0.7) * 1.8 +
          Math.sin(nx * 2.6 - t * 0.5 + ny * 1.7) * 1.4;
        const s = Math.sin((nx * 1.6 + ny * 2.4) * 4 + warp + t * 0.3);
        const v = ((s + 1) / 2) ** 3;
        const i = (y * w + x) * 4;
        const on = v > BAYER[((y & 3) << 2) | (x & 3)];
        px[i] = RED[0];
        px[i + 1] = RED[1];
        px[i + 2] = RED[2];
        px[i + 3] = on ? 255 : 0;
      }
    }
    ctx.putImageData(image, 0, 0);
  };

  const tick = (now) => {
    frame = 0;
    if (!visible || reduced.matches) return;
    // About 24 frames a second is plenty for a slow field.
    if (now - last > 40) {
      t += ((now - last) / 1000) * speed * (last ? 1 : 0);
      last = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  };
  const start = () => {
    if (!frame && visible && !reduced.matches) {
      last = 0;
      frame = requestAnimationFrame(tick);
    }
  };

  size();
  draw();
  addEventListener("resize", () => {
    size();
    draw();
  });
  card.addEventListener("pointerenter", () => (speed = 0.55));
  card.addEventListener("pointerleave", () => (speed = 0.18));
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        start();
      },
      { rootMargin: "200px" },
    ).observe(card);
  } else {
    visible = true;
    start();
  }
}
