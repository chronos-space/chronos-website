// The lock-on cursor, where there's a mouse (chrome.js loads it after the
// page is up). Its styles are in redesign.css, after "The lock-on cursor".

const reduced = matchMedia("(prefers-reduced-motion: reduce)");

/** What the lock-on cursor frames. */
const LOCK_TARGETS =
  "a[href], button, [role='button'], [role='tab'], summary, select, input:is([type='checkbox'], [type='radio'], [type='submit'], [type='button']), [data-lock]";
const LOCK_REST = 22; // the brackets' size at rest, px
const LOCK_PAD = 7; // the gap they keep around what they frame, px

/** The word the cursor's tag shows over an element. */
function lockLabel(el) {
  if (el.dataset.lock) return el.dataset.lock;
  // What opens and closes in place: a question, a service's details.
  if (el.matches("summary")) return el.parentElement?.open ? "Close" : "Open";
  const expanded = el.getAttribute("aria-expanded");
  if (expanded !== null) return expanded === "true" ? "Close" : "Show";
  if (el instanceof HTMLAnchorElement) {
    const href = el.getAttribute("href") ?? "";
    if (href.startsWith("mailto:")) return "Email";
    if (
      href.startsWith("#") ||
      (href.includes("#") && el.pathname === location.pathname)
    )
      return "Jump";
    if (el.origin !== location.origin) return "External";
    return "Open";
  }
  if (el.matches("select")) return "Choose";
  if (el.getAttribute("role") === "tab") return "Show";
  if (el.getAttribute("aria-pressed") !== null) return "Toggle";
  return "Press";
}

/**
 * The lock-on cursor, as on ramikronbi.com. At rest it is four corner
 * brackets around a dot that sits exactly on the pointer, so aiming never
 * lags. Over anything that can be clicked, the brackets spring out to frame
 * it in the red and a small tag names the action. Moved fast, the dot splits
 * into the red and the blue along the motion, and gathers when it stops.
 *
 * Once it's drawn it replaces the system pointer (`data-cursor` on <html>),
 * so the two never show together. Where redesign.css keeps the system
 * pointer (a text field's caret, something to drag), it steps aside. It
 * takes its colours from the ground it's drawn on, so it reads on light,
 * dark and red bands in either theme. Mice only: touch and pens keep the
 * platform's own pointer; with reduced motion it moves without easing.
 */
export function startLock() {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const root = document.documentElement;
  const lock = document.createElement("div");
  lock.className = "lock";
  lock.setAttribute("aria-hidden", "true");
  lock.dataset.show = "off";
  lock.innerHTML =
    '<div class="lock-box" data-lock="off"><i></i><i></i><i></i><i></i><span class="lock-tag"></span></div><div class="lock-dot"></div>';
  document.body.append(lock);
  const box = lock.firstElementChild;
  const dot = lock.lastElementChild;
  const tag = box.querySelector(".lock-tag");

  const px = { x: -100, y: -100 };
  const vel = { x: 0, y: 0 };
  const cur = { x: -100, y: -100, w: LOCK_REST, h: LOCK_REST };
  const shown = { vx: "", vy: "", w: "", h: "", tag: "" };
  let target = null;
  let ground = null; // what's around the target, where its brackets are drawn
  let under = null; // the element the colours were last read from
  let visible = false;
  let pressed = false;
  let lastEvent = 0;
  let raf = 0;
  let last = 0;
  // The target's box: measured as the cursor locks on and a few times in the
  // moment after (its hover styles may still be moving it), then followed by
  // the scroll alone: measuring every frame would force a layout each time.
  let aim = null;
  let aimAt = 0;
  let aimNext = 0;
  let aimY = 0;
  let pageY = scrollY;

  // The colours of the ground the cursor is drawn on: a band's own
  // --lock-ink, --lock-accent and --lock-card where it sets them (the red
  // bands), otherwise its --ink, --accent and --card. Read only when that
  // element changes.
  const tint = (el) => {
    if (!el || el === under) return;
    under = el;
    const style = getComputedStyle(el);
    for (const name of ["ink", "accent", "card"]) {
      const value =
        style.getPropertyValue(`--lock-${name}`).trim() ||
        style.getPropertyValue(`--${name}`).trim();
      if (value) lock.style.setProperty(`--lock-${name}`, value);
    }
  };
  // Locked on, the brackets are drawn around the target, not on it (a white
  // card on the red band): what's just outside its left edge, or its right.
  const groundOf = (el) => {
    const r = el.getBoundingClientRect();
    const y = r.top + r.height / 2;
    for (const x of [r.left - LOCK_PAD / 2, r.right + LOCK_PAD / 2])
      if (x >= 0 && x < innerWidth && y >= 0 && y < innerHeight) {
        const hit = document.elementFromPoint(x, y);
        if (hit) return hit;
      }
    return null;
  };

  const goal = (now) => {
    if (target?.isConnected) {
      if (!aim || (now - aimAt < 600 && now >= aimNext)) {
        aim = target.getBoundingClientRect();
        aimY = pageY;
        aimNext = now + 150;
      }
      const dy = aimY - pageY;
      const x0 = Math.max(4, aim.left - LOCK_PAD);
      const y0 = Math.max(4, aim.top + dy - LOCK_PAD);
      const x1 = Math.min(innerWidth - 4, aim.right + LOCK_PAD);
      const y1 = Math.min(innerHeight - 4, aim.bottom + dy + LOCK_PAD);
      const inset = pressed ? 3 : 0;
      return {
        x: x0 + inset,
        y: y0 + inset,
        w: Math.max(LOCK_REST, x1 - x0 - inset * 2),
        h: Math.max(LOCK_REST, y1 - y0 - inset * 2),
      };
    }
    const s = pressed ? LOCK_REST - 6 : LOCK_REST;
    return { x: px.x - s / 2, y: px.y - s / 2, w: s, h: s };
  };

  const frame = (now) => {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    const still = reduced.matches;
    const g = goal(now);
    const k = still ? 1 : 1 - Math.exp(-dt * (target ? 20 : 34));
    cur.x += (g.x - cur.x) * k;
    cur.y += (g.y - cur.y) * k;
    cur.w += (g.w - cur.w) * k;
    cur.h += (g.h - cur.h) * k;
    const decay = Math.exp(-dt * 10);
    vel.x *= decay;
    vel.y *= decay;
    const sx = still ? 0 : Math.max(-9, Math.min(9, vel.x * 0.006));
    const sy = still ? 0 : Math.max(-9, Math.min(9, vel.y * 0.006));
    // Write only what changed: a new size means a layout, and a value written
    // again every frame keeps the style dirty for everything that reads it.
    const vx = sx.toFixed(1);
    const vy = sy.toFixed(1);
    if (vx !== shown.vx) dot.style.setProperty("--vx", (shown.vx = vx));
    if (vy !== shown.vy) dot.style.setProperty("--vy", (shown.vy = vy));
    box.style.transform = `translate3d(${cur.x.toFixed(2)}px, ${cur.y.toFixed(2)}px, 0)`;
    const w = `${cur.w.toFixed(1)}px`;
    const h = `${cur.h.toFixed(1)}px`;
    if (w !== shown.w) box.style.width = shown.w = w;
    if (h !== shown.h) box.style.height = shown.h = h;
    // The tag sits above the brackets, or below them where there's no room
    // above (the navbar's links and buttons).
    const side = cur.y < 26 ? "below" : "above";
    if (side !== shown.tag) box.dataset.tag = shown.tag = side;
    dot.style.transform = `translate3d(${px.x}px, ${px.y}px, 0)`;
    const moving =
      Math.abs(g.x - cur.x) +
        Math.abs(g.y - cur.y) +
        Math.abs(g.w - cur.w) +
        Math.abs(g.h - cur.h) >
        0.2 || Math.abs(sx) + Math.abs(sy) > 0.05;
    // Locked on, it keeps going while the target's box is still measured
    // (goal); after that, a move, a scroll or a click wakes it.
    if (visible && (moving || (target && now - aimAt < 600)))
      raf = requestAnimationFrame(frame);
    else last = 0;
  };
  const wake = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };

  const setTarget = (el) => {
    if (el === target) return;
    target = el;
    ground = null;
    aim = null;
    aimAt = performance.now();
    tag.textContent = el ? lockLabel(el) : "";
    box.dataset.lock = el ? "on" : "off";
  };
  // What the pointer is over: a target to frame, a place where redesign.css
  // keeps the system pointer (it computes to something other than none,
  // since data-cursor is on), or neither. Not cached: the rover turns its
  // grab pointer on and off under a still pointer.
  const read = (el) => {
    if (!el) return;
    const native = getComputedStyle(el).cursor !== "none";
    lock.dataset.show = native ? "off" : "on";
    const hit = native ? null : el.closest(LOCK_TARGETS);
    setTarget(hit && !hit.closest("[data-lock='none']") ? hit : null);
    if (target) {
      ground ??= groundOf(target) ?? el;
      tint(ground);
    } else tint(el);
  };

  addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse") {
        root.dataset.cursor = "off";
        lock.dataset.show = "off";
        visible = false;
        return;
      }
      if (lastEvent && visible) {
        const dts = Math.max(0.004, (e.timeStamp - lastEvent) / 1000);
        vel.x += ((e.clientX - px.x) / dts - vel.x) * 0.35;
        vel.y += ((e.clientY - px.y) / dts - vel.y) * 0.35;
      }
      lastEvent = e.timeStamp;
      px.x = e.clientX;
      px.y = e.clientY;
      if (!visible) {
        visible = true;
        root.dataset.cursor = "on";
        cur.x = px.x - LOCK_REST / 2;
        cur.y = px.y - LOCK_REST / 2;
      }
      read(e.target instanceof Element ? e.target : null);
      wake();
    },
    { passive: true },
  );
  addEventListener(
    "pointerdown",
    () => {
      pressed = true;
      wake();
    },
    { passive: true },
  );
  addEventListener(
    "pointerup",
    () => {
      pressed = false;
      wake();
    },
    { passive: true },
  );
  // A click can change the colours under the pointer (the theme switch) and
  // what the target does next (a question opens, so it now closes): read
  // them again once the click has done its work, in the next frame.
  addEventListener(
    "click",
    () =>
      requestAnimationFrame(() => {
        if (!visible) return;
        under = null;
        ground = null;
        read(document.elementFromPoint(px.x, px.y));
        if (target) tag.textContent = lockLabel(target);
        wake();
      }),
    { passive: true },
  );
  // Out of the window: hide it, and give the pointer back.
  document.addEventListener("pointerout", (e) => {
    if (e.relatedTarget) return;
    visible = false;
    lock.dataset.show = "off";
    root.dataset.cursor = "off";
  });
  addEventListener(
    "scroll",
    () => {
      pageY = scrollY;
      if (!visible) return;
      ground = null;
      read(document.elementFromPoint(px.x, px.y));
      // Measured here, at the start of a frame, while the layout is still
      // clean (and right for a target that doesn't scroll, like the navbar's).
      if (target) {
        aim = target.getBoundingClientRect();
        aimY = pageY;
      }
      wake();
    },
    { passive: true },
  );
  addEventListener("resize", () => {
    aim = null;
  });
}
