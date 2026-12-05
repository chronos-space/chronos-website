// The short status message at the bottom of the screen (#toast, in
// src/components/Toast.astro).
let timer;

export function toast(message) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove("show"), 3300);
}
