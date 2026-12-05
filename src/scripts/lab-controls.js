// The interactive parts of the lab pages. Each is started by the component
// that renders it (src/components/lab/).
import { toast } from "./toast.js";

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
