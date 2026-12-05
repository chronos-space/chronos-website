// The interactive parts of the lab pages. Each is started by the component
// that renders it (src/components/lab/).
import { whenScene } from "./exhibits.js";
import { toast } from "./toast.js";

/** RobotPoses.astro: pose buttons for the home page's robot arm. */
export function startRobotPoses() {
  const buttons = [...document.querySelectorAll(".robot-btn")];
  for (const button of buttons)
    button.addEventListener("click", () => {
      whenScene("robot").then((scene) => (scene.pose = button.dataset.pose));
      for (const b of buttons) {
        b.classList.toggle("selected", b === button);
        b.setAttribute("aria-pressed", String(b === button));
      }
    });
}

/** ExplodeButton.astro: takes the drive exhibit apart and back together. */
export function startExplodeButton() {
  for (const button of document.querySelectorAll(".explode-btn"))
    button.addEventListener("click", () => {
      const active = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed", String(active));
      button.firstChild.textContent = active
        ? "Assemble components "
        : "Explode assembly ";
      whenScene("drive").then(
        (scene) => (scene.pose = active ? "explode" : "build"),
      );
    });
}

/** EquipmentFilter.astro: shows one category of equipment at a time. */
export function startEquipmentFilter() {
  const buttons = [...document.querySelectorAll("[data-filter]")];
  for (const button of buttons)
    button.addEventListener("click", () => {
      for (const b of buttons) {
        b.classList.toggle("selected", b === button);
        b.setAttribute("aria-pressed", String(b === button));
      }
      for (const card of document.querySelectorAll(".lab-equipment"))
        card.hidden =
          button.dataset.filter !== "All" &&
          card.dataset.cat !== button.dataset.filter;
    });
}

/** AccessPreview.astro: previews an access request; reserves nothing. */
export function startAccessPreview() {
  document.getElementById("access-preview").addEventListener("click", () => {
    const result = document.getElementById("access-result");
    const kind = document.getElementById("access-kind").value;
    const date = document.getElementById("access-date").value;
    result.hidden = false;
    result.textContent = `${kind}${date ? " / preferred date: " + date : ""}: this is a preview only. No reservation has been made. Ask the team about access; live availability is not connected.`;
  });
}

/** ChapterNav.astro: smooth jumps that leave room for the fixed header. */
export function startChapterNav() {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  for (const link of document.querySelectorAll("[data-jump]"))
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const target = document.getElementById(link.dataset.jump);
      if (!target) return;
      // Move keyboard focus to the chapter too, as a normal # link would, so
      // the next Tab continues from there.
      if (!target.hasAttribute("tabindex"))
        target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
      const header =
        document.querySelector(".header")?.getBoundingClientRect().height || 72;
      window.scrollTo({
        top: scrollY + target.getBoundingClientRect().top - header - 20,
        behavior: motion.matches ? "instant" : "smooth",
      });
    });
}

/** ContactForm.astro: copies the inquiry to the clipboard; sends nothing. */
export function startContactForm() {
  const form = document.getElementById("contact-form");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const message = `Chronos inquiry\nName: ${data.get("name")}\nEmail: ${data.get("email")}\nTopic: ${data.get("topic")}\n\n${data.get("message")}`;
    try {
      await navigator.clipboard.writeText(message);
      toast("Inquiry copied. No message was sent.");
    } catch {
      toast("Clipboard unavailable. Please copy your inquiry manually.");
    }
  });
  form.querySelector('button[type="submit"]').disabled = false;
}
