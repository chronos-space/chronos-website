// The interactive parts of the lab pages. Each is started by the component
// that renders it (src/components/lab/).
import { EMAIL, WHATSAPP } from "../data/identity.js";

/**
 * ContactForm.astro: composes the inquiry and opens the visitor's email app,
 * or WhatsApp, with it, ready to send. The site itself sends nothing.
 */
export function startContactForm() {
  const form = document.getElementById("contact-form");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const topic = data.get("topic");
    const text = `${data.get("message")}\n\n${data.get("name")} (${data.get("email")})`;
    const whatsapp = event.submitter?.dataset.send === "whatsapp";
    const url = whatsapp
      ? `${WHATSAPP}?text=${encodeURIComponent(`${topic}\n\n${text}`)}`
      : `mailto:${EMAIL}?subject=${encodeURIComponent(`${topic}: ${data.get("name")}`)}&body=${encodeURIComponent(text)}`;
    form.dataset.sent = url;
    if (whatsapp) window.open(url, "_blank", "noopener");
    else window.location.href = url;
  });
  for (const button of form.querySelectorAll('button[type="submit"]'))
    button.disabled = false;
  // Ready: the note for browsers without JavaScript can step aside.
  form.dataset.ready = "";
}
