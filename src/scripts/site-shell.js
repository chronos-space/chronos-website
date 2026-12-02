// Runs on every page: the header and menu, the toast, the scroll progress bar,
// the page's interactions, and its 3D exhibits. three.js is only downloaded on
// pages that have an exhibit or the rover.
import { initSiteInteractions } from "./interactions.js";

history.scrollRestoration = "manual";
const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
const scenes = [];

function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 3300);
}

function closeMenu() {
  $("#nav").classList.remove("open");
  $("#menu-toggle").setAttribute("aria-expanded", "false");
}
$("#menu-toggle").addEventListener("click", () => {
  const open = $("#nav").classList.toggle("open");
  $("#menu-toggle").setAttribute("aria-expanded", String(open));
});
$("#nav").addEventListener("click", (event) => {
  if (event.target.closest("a")) closeMenu();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMenu();
});
$("#lang-switch").addEventListener("click", () =>
  toast(
    "Full Arabic translation is planned. Original program content is available in the lab definition document.",
  ),
);
$("#year").textContent = new Date().getFullYear();
window.addEventListener(
  "scroll",
  () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    $("#progress").style.width = (max > 0 ? (100 * scrollY) / max : 0) + "%";
  },
  { passive: true },
);

const rover = $(".rover-narrative");
if (rover) {
  import("../three/rover-experience.js").then(({ ChronosRoverExperience }) =>
    scenes.push(new ChronosRoverExperience(rover)),
  );
} else {
  initSiteInteractions($("#app"), toast, () => scenes);
}

// Each exhibit loads three.js and starts when it comes near the screen.
const exhibits = [
  [$("#hero-canvas"), "robot"],
  [$("#space-visual"), "circuit"],
  ...$$("[data-scene]").map((el) => [el, el.dataset.scene]),
].filter(([element]) => element);
let scenesModule;
function startExhibit(element, kind) {
  scenesModule ??= import("../three/scenes.js");
  scenesModule.then(({ Scene3D }) => {
    try {
      scenes.push(new Scene3D(element, kind));
    } catch (error) {
      console.error("Unable to initialize " + kind + " scene:", error);
      const message = document.createElement("p");
      message.className = "webgl-message";
      message.textContent =
        "The interactive exhibit needs WebGL. Please enable hardware acceleration in your browser.";
      element.append(message);
    }
  });
}
if (exhibits.length && "IntersectionObserver" in window) {
  const kinds = new Map(exhibits);
  const nearScreen = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          nearScreen.unobserve(entry.target);
          startExhibit(entry.target, kinds.get(entry.target));
        }
    },
    { rootMargin: "400px 0px" },
  );
  for (const [element] of exhibits) nearScreen.observe(element);
} else {
  for (const [element, kind] of exhibits) startExhibit(element, kind);
}
