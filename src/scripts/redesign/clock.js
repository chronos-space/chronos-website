// 10 Beirut (src/components/redesign/Clock.astro): the clock's hands and the
// caption follow the time in Beirut, every second; the sixty ticks fill with
// red, and the mark turns a quarter, as the section scrolls by. With reduced
// motion every tick is filled and the mark stays still.
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

export function startClock() {
  const section = document.getElementById("time");
  if (!section) return;
  const ticks = [...section.querySelectorAll(".tick")];
  const hand = (name) => section.querySelector(`.hand.${name}`);
  const [h, m, s] = ["h", "m", "s"].map(hand);
  const mark = section.querySelector(".dial-mark");
  const now = section.querySelector(".clock-now");
  const label = section.querySelector(".clock-time");
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Beirut",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const tick = () => {
    const [hh, mm, ss] = parts.format(new Date()).split(":").map(Number);
    s.setAttribute("transform", `rotate(${ss * 6})`);
    m.setAttribute("transform", `rotate(${mm * 6 + ss * 0.1})`);
    h.setAttribute("transform", `rotate(${(hh % 12) * 30 + mm * 0.5})`);
    label.textContent = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
  };
  tick();
  now.hidden = false;
  setInterval(tick, 1000);

  let queued = 0;
  const fill = () => {
    queued = 0;
    const r = section.getBoundingClientRect();
    const p = reduced.matches
      ? 1
      : Math.min(1, Math.max(0, (innerHeight - r.top) / (r.height * 0.9)));
    const lit = Math.round(p * ticks.length);
    ticks.forEach((t, i) => t.classList.toggle("lit", i < lit));
    if (!reduced.matches) mark.style.transform = `rotate(${p * 90}deg)`;
  };
  addEventListener(
    "scroll",
    () => {
      if (!queued) queued = requestAnimationFrame(fill);
    },
    { passive: true },
  );
  addEventListener("resize", fill);
  fill();
}
