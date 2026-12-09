// The back link at the top of the redesign's other pages (PageHead.astro):
// it goes back to the homepage section the page belongs to (/#lab, …). When
// the visitor came from the homepage, it goes back in history instead, so
// they land where they were (chrome.js puts the homepage's position back).
export function startBack() {
  const link = document.querySelector("[data-back]");
  if (!link) return;
  link.addEventListener("click", (e) => {
    const from = (() => {
      try {
        return document.referrer ? new URL(document.referrer) : null;
      } catch {
        return null;
      }
    })();
    if (
      from &&
      from.origin === location.origin &&
      from.pathname === "/" &&
      history.length > 1
    ) {
      e.preventDefault();
      history.back();
    }
  });
}
