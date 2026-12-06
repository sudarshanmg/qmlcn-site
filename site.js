// Shared by every page: the site's light/dark toggle and copy buttons.
// The scheme is set before paint by the inline snippet in each <head>.
(() => {
  const root = document.documentElement;
  const toggle = document.querySelector(".scheme-toggle");
  const sync = () => toggle && toggle.setAttribute("aria-label",
    root.dataset.scheme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  sync();
  toggle?.addEventListener("click", () => {
    root.dataset.scheme = root.dataset.scheme === "dark" ? "light" : "dark";
    localStorage.setItem("qmlcn-scheme", root.dataset.scheme);
    sync();
    window.dispatchEvent(new CustomEvent("schemechange", { detail: root.dataset.scheme }));
  });

  // Copy buttons: data-copy holds an element id, or the button carries
  // the text itself in a .copyText property.
  async function copy(btn, text) {
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = "Copied";
      btn.dataset.done = "";
    } catch {
      btn.textContent = "Select and copy";
    }
    setTimeout(() => { btn.textContent = "Copy"; delete btn.dataset.done; }, 1800);
  }
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-copy]");
    if (!btn) return;
    const text = btn.copyText ?? document.getElementById(btn.dataset.copy)?.textContent ?? "";
    copy(btn, text);
  });
})();

// Search palette: Ctrl/Cmd+K, "/" or the header button. Lists docs pages
// and components from registry.js (loaded on every page).
(() => {
  const REG = window.QMLCN_REGISTRY;
  if (!REG) return;
  const base = location.pathname.endsWith("docs.html") ? "" : "docs.html";
  const title = (k) => k.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
  const items = [
    { name: "Introduction", desc: "Install and first steps", href: `${base}#/` },
    { name: "Theme builder", desc: "Colors, shape, shadow, motion", href: `${base}#/theme` },
    ...Object.entries(REG.components).map(([k, v]) => ({ name: title(k), desc: v.description, href: `${base}#/${k}` })),
  ];
  let dlg, input, list, active = 0, shown = [];

  function build() {
    dlg = document.createElement("dialog");
    dlg.className = "palette";
    dlg.setAttribute("aria-label", "Search components");
    dlg.innerHTML = `<input type="search" placeholder="Search components and docs…" aria-label="Search" role="combobox" aria-controls="palette-list" aria-expanded="true"><ul id="palette-list" role="listbox"></ul>`;
    document.body.append(dlg);
    input = dlg.querySelector("input");
    list = dlg.querySelector("ul");
    input.addEventListener("input", () => { active = 0; render(); });
    input.addEventListener("keydown", (e) => {
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (step && shown.length) { e.preventDefault(); active = (active + step + shown.length) % shown.length; render(); }
      if (e.key === "Enter" && shown[active]) { e.preventDefault(); go(shown[active].href); }
    });
    list.addEventListener("click", (e) => { const a = e.target.closest("a"); if (a) { e.preventDefault(); go(a.getAttribute("href")); } });
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  }
  function render() {
    const q = input.value.trim().toLowerCase();
    shown = items.filter((i) => !q || i.name.toLowerCase().includes(q) || i.desc.toLowerCase().includes(q));
    list.innerHTML = shown.length
      ? shown.map((i, n) => `<li role="option" aria-selected="${n === active}"><a href="${i.href}" ${n === active ? "data-active" : ""}>${i.name}<span>${i.desc}</span></a></li>`).join("")
      : `<li class="empty">Nothing matches “${q.replace(/[<>&]/g, "")}”.</li>`;
    list.querySelector("[data-active]")?.scrollIntoView({ block: "nearest" });
  }
  function go(href) { dlg.close(); location.href = href; }
  function open() {
    if (!dlg) build();
    input.value = ""; active = 0; render();
    dlg.showModal();
    input.focus();
  }
  document.addEventListener("click", (e) => { if (e.target.closest("[data-search]")) open(); });
  document.addEventListener("keydown", (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
    if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) { e.preventDefault(); open(); }
  });
})();
