// The live 3D exhibits (src/three/scenes.js), placed with
// src/components/lab/Exhibit.astro. Each starts, and three.js loads, when it
// comes within 400px of the screen. Other scripts reach a scene with
// whenScene(kind), which waits until it has started.

const started = new WeakSet();
const ready = new Map(); // kind -> { promise, resolve }
let scenesModule;

function entry(kind) {
  if (!ready.has(kind)) {
    let resolve;
    const promise = new Promise((r) => (resolve = r));
    ready.set(kind, { promise, resolve });
  }
  return ready.get(kind);
}

/** The scene of the given kind on this page, once it has started. */
export const whenScene = (kind) => entry(kind).promise;

function start(element) {
  if (started.has(element)) return;
  started.add(element);
  const kind = element.dataset.scene;
  // A failed download is shared by every exhibit, so retry it next time.
  scenesModule ??= import("../three/scenes.js").catch((error) => {
    scenesModule = undefined;
    throw error;
  });
  scenesModule.then(
    ({ Scene3D }) => {
      try {
        entry(kind).resolve(new Scene3D(element, kind));
      } catch (error) {
        console.error("Unable to initialize " + kind + " scene:", error);
        showMessage(
          element,
          "The interactive exhibit needs WebGL. Please enable hardware acceleration in your browser.",
        );
      }
    },
    (error) => {
      console.error("Unable to load the " + kind + " scene:", error);
      showMessage(
        element,
        "The interactive exhibit couldn't load. Check your connection and reload the page.",
      );
    },
  );
}

function showMessage(element, text) {
  const message = document.createElement("p");
  message.className = "webgl-message";
  message.textContent = text;
  element.append(message);
}

/** Start every exhibit on the page when it comes near the screen. */
export function startExhibits() {
  const exhibits = [...document.querySelectorAll("[data-scene]")];
  if (!("IntersectionObserver" in window)) {
    exhibits.forEach(start);
    return;
  }
  const nearScreen = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries)
        if (isIntersecting) {
          nearScreen.unobserve(target);
          start(target);
        }
    },
    { rootMargin: "400px 0px" },
  );
  exhibits.forEach((element) => nearScreen.observe(element));
}
