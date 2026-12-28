import { start } from "./sprite-sheet-tool.js?v=rc2";
export function mountSpritePanel() {
  const panel = document.getElementById("ssa");
  if (!panel || panel.dataset.initialized) return;
  const right = document.getElementById("ssa-guide");
  const guide = right.querySelector("details");
  guide.addEventListener("click", (e) => {
    if (innerWidth < 1280 && e.target.closest("a")) guide.open = false;
  });

  document.getElementById("copy116").onclick = async () => {
    const field = document.getElementById("url116"),
      msg = document.getElementById("copyStatus");
    let ok = false;
    try {
      await navigator.clipboard.writeText(field.value);
      ok = true;
    } catch {
      field.hidden = false;
      field.select();
      try {
        ok = document.execCommand("copy");
      } catch {}
    }
    field.hidden = ok;
    msg.textContent = ok ? "Link copied" : "Select and copy the link above.";
    if (ok) setTimeout(() => (msg.textContent = ""), 2400);
  };

  start();
  panel.dataset.initialized = "true";
}
if (document.body.classList.contains("online-tools-page")) mountSpritePanel();
