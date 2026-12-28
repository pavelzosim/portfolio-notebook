import { start } from "./sprite-sheet-tool.js";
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

  const footer = document.querySelector("body > .page-footer");
  const commands = document.querySelector("body > .commander");
  if (footer && commands) {
    const reserveSpace = () => {
      const style = document.body.style;
      style.setProperty("--ssa-commands", commands.offsetHeight + "px");
      style.setProperty("--ssa-footer", footer.offsetHeight + "px");
    };
    const observer = new ResizeObserver(reserveSpace);
    observer.observe(commands);
    observer.observe(footer);
    reserveSpace();
  }
  start();
  panel.dataset.initialized = "true";
}
if (document.body.classList.contains("online-tools-page")) mountSpritePanel();
