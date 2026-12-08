// The docs app: hash-routed pages for each component (preview, playground,
// generated QML, full source) and the theme builder.
(() => {
  const { tokens, isColor, qmlColor, hex6, COLOR_KEYS, EASINGS, WEIGHTS } = window.QMLCN;
  const SPECS = window.QMLCN_SPECS;
  const REG = window.QMLCN_REGISTRY;
  const THEMES = window.QMLCN_THEMES;
  const { esc } = window.QMLCN_UI;
  const page = document.getElementById("page");
  const nav = document.querySelector(".sidebar");

  // ── Persistent preview state ───────────────────────────────
  const saved = JSON.parse(localStorage.getItem("qmlcn-preview") || "{}");
  const view = {
    theme: saved.theme || "neutral",
    mode: saved.mode || document.documentElement.dataset.scheme || "dark",
    density: saved.density || "default",
  };
  let custom = JSON.parse(localStorage.getItem("qmlcn-custom") || "null");
  const save = () => localStorage.setItem("qmlcn-preview", JSON.stringify(view));
  const themeObj = () => (view.theme === "custom" && custom) || THEMES[view.theme] || THEMES.neutral;
  const themeNames = () => [...Object.keys(THEMES), ...(custom ? ["custom"] : [])];
  const themeLabel = (k) => k === "custom" ? (custom?.name || "Custom") : THEMES[k].name || k;

  // The site toggle also flips the preview, so the page never clashes.
  window.addEventListener("schemechange", (e) => { view.mode = e.detail; save(); route(); });

  // ── QML: syntax highlight and code generation ──────────────
  const KW = /^(import|property|readonly|alias|signal|function|return|if|else|const|let|var|pragma|component|required|default|true|false|null|undefined|on|as)$/;
  function hl(src) {
    const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|([A-Za-z_][\w]*(?:\.[A-Za-z_]\w*)*)(\s*:(?!:))?|(\b\d+(?:\.\d+)?\b)/g;
    let out = "", last = 0, m;
    while ((m = re.exec(src))) {
      out += esc(src.slice(last, m.index));
      if (m[1]) out += `<span class="c">${esc(m[1])}</span>`;
      else if (m[2]) out += `<span class="s">${esc(m[2])}</span>`;
      else if (m[3]) {
        const w = m[3];
        const cls = m[4] ? "p" : KW.test(w) ? "k" : /^[A-Z]/.test(w) ? "t" : "";
        out += (cls ? `<span class="${cls}">${esc(w)}</span>` : esc(w)) + esc(m[4] || "");
      } else out += `<span class="n">${m[5]}</span>`;
      last = re.lastIndex;
    }
    return out + esc(src.slice(last));
  }

  // QML block: Type { attrs; children }, children may be multi-line.
  function q(type, attrs = [], children = []) {
    const body = [...attrs, ...children];
    if (!body.length) return `${type} {}`;
    const ind = (s) => s.split("\n").map((l) => (l ? "    " + l : l)).join("\n");
    return `${type} {\n${body.map(ind).join("\n")}\n}`;
  }
  function attrs(spec, p) {
    return spec.props.filter((d) => !/^Demo/.test(d.doc || "")).flatMap((d) => {
      const v = p[d.n];
      // Text is demo content, so always show it; anything else only when changed.
      if (v === null || v === undefined || v === "" || (v === d.d && d.t !== "text")) return [];
      if (d.t === "color") return [`${d.n}: "${qmlColor(v)}"`];
      if (d.t === "enum" && d.qml) return [`${d.n}: ${window.QMLCN_UI.qmlEnum(d.qml, v, d.size)}`];
      if (d.t === "text" || d.t === "enum") return [`${d.n}: ${JSON.stringify(v)}`];
      return [`${d.n}: ${v}`];
    });
  }
  const typeName = (name) => REG.components[name].files[0].replace(/\.qml$/, "");
  function usage(name, p) {
    const spec = SPECS[name];
    const a = attrs(spec, p);
    return spec.code ? spec.code(p, a, q) : q(typeName(name), a);
  }

  // ── Shared bits of markup ──────────────────────────────────
  const codeBlock = (id, text, label) => `<div class="codeblock">
      <div class="codeblock-bar"><span>${esc(label)}</span><button class="copy" type="button" data-copy="${id}">Copy</button></div>
      <pre><code id="${id}">${hl(text)}</code></pre></div>`;
  const cmd = (id, text) => `<div class="command"><code id="${id}">${esc(text)}</code><button class="copy" type="button" data-copy="${id}">Copy</button></div>`;
  const seg = (key, opts, cur, labels = {}) => `<div class="seg" role="radiogroup" data-key="${key}">${opts.map((o) =>
    `<button type="button" role="radio" aria-checked="${o === cur}" data-value="${o}">${esc(labels[o] || o[0].toUpperCase() + o.slice(1))}</button>`).join("")}</div>`;

  function viewBar() {
    return `<div class="pv-bar">
      <label class="pv-theme"><span class="sr">Theme</span><select data-view="theme">${themeNames().map((k) =>
        `<option value="${k}" ${k === view.theme ? "selected" : ""}>${esc(themeLabel(k))}</option>`).join("")}</select></label>
      ${seg("mode", ["dark", "light"], view.mode)}
      ${seg("density", ["compact", "default", "touch"], view.density)}
    </div>`;
  }
  function wireViewBar(root, onChange) {
    root.querySelector("[data-view=theme]").addEventListener("change", (e) => { view.theme = e.target.value; save(); onChange(); });
    root.querySelectorAll(".pv-bar .seg").forEach((s) => s.addEventListener("click", (e) => {
      const b = e.target.closest("[data-value]");
      if (!b) return;
      view[s.dataset.key] = b.dataset.value;
      s.querySelectorAll("[role=radio]").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
      save();
      onChange();
    }));
  }

  // ── Sidebar ────────────────────────────────────────────────
  const order = Object.keys(REG.components).filter((k) => SPECS[k]);
  nav.innerHTML = `<p class="side-h">Get started</p>
    <a href="#/">Introduction</a><a href="#/theme">Theme builder</a>
    <p class="side-h">Components</p>${order.map((k) => `<a href="#/${k}">${esc(SPECS[k].title)}</a>`).join("")}`;

  // ── Pages ──────────────────────────────────────────────────
  function intro() {
    page.innerHTML = `<article class="prose">
      <p class="eyebrow">Introduction</p>
      <h1>Components you copy into your Qt Quick app.</h1>
      <p class="lede">qmlcn is a design system for Qt Quick: themeable components for desktop apps, shells and
      touch panels. They aren't a dependency. The CLI copies the source into your project and from then on it's your code.</p>
      <h2>Install</h2>
      <p>The CLI is one Python file with no dependencies.</p>
      ${cmd("i1", "curl -fsSL https://raw.githubusercontent.com/sudarshanmg/qmlcn/main/bin/qmlcn -o ~/.local/bin/qmlcn && chmod +x ~/.local/bin/qmlcn")}
      <h2>Add components</h2>
      ${cmd("i2", "qmlcn init && qmlcn add button switch card")}
      <p>This writes <code>ui/Theme.qml</code>, <code>ui/theme.mjs</code>, the components and a <code>qmldir</code>. Import the folder and use them:</p>
      ${codeBlock("i3", 'import QtQuick\nimport "ui"\n\nWindow {\n    visible: true\n    color: Theme.background\n\n    Card {\n        title: "Wi-Fi"\n        Switch { text: "Enabled"; checked: true }\n    }\n}', "main.qml")}
      <h2>Make it yours</h2>
      <p>Every component takes overrides (<code>radius</code>, <code>backgroundColor</code>, <code>hoverColor</code>…) that default to the theme.
      Try them in each component's playground. For the look as a whole, open the <a href="#/theme">theme builder</a>:
      colors, radius, borders, bevel, translucency, shadows, weight and motion, exported as <code>theme.mjs</code>.</p>
      <p>Requires Qt 6.6 or newer. Runs with <code>qml</code>, in CMake apps and in Quickshell, on the GPU or the software renderer.</p>
    </article>`;
  }

  function componentPage(name) {
    const spec = SPECS[name];
    const meta = REG.components[name];
    const p = Object.fromEntries(spec.props.map((d) => [d.n, d.d]));
    const files = meta.files;
    const deps = meta.dependencies;

    page.innerHTML = `<article>
      <p class="eyebrow">Component</p>
      <h1>${esc(spec.title)}</h1>
      <p class="lede">${esc(meta.description)}.</p>
      ${cmd("add", `qmlcn add ${name}`)}
      ${deps.length ? `<p class="deps">Also adds ${deps.map((d) => `<a href="#/${d}">${d}</a>`).join(", ")}.</p>` : ""}

      <section class="playground${spec.wide ? " wide" : ""}">
        <div class="pv">
          ${viewBar()}
          <div class="pv-stage${spec.tall ? " tall" : ""}" id="stage"></div>
        </div>
        <form class="props" id="props" aria-label="Properties" onsubmit="return false"></form>
      </section>

      <h2>Usage</h2>
      <div id="usage"></div>

      <h2>Source</h2>
      <p class="muted">The exact files <code>qmlcn add ${name}</code> copies into your project. Edit them freely.</p>
      <div class="files" role="tablist">${files.map((f, i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-file="${f}">${f}</button>`).join("")}</div>
      <div id="source"></div>

      <h2>Properties</h2>
      <div class="table-wrap"><table class="props-table">
        <thead><tr><th>Name</th><th>Type</th><th>Default</th></tr></thead>
        <tbody>${spec.props.filter((d) => !/^Demo/.test(d.doc || "")).map((d) => `<tr><td><code>${d.n}</code>${d.doc ? `<span>${esc(d.doc)}</span>` : ""}</td>
          <td>${{ text: "string", enum: "string", bool: "bool", number: "real", color: "color" }[d.t]}${d.o ? `<span>${d.o.join(" · ")}</span>` : ""}</td>
          <td><code>${esc(d.d === null ? d.hint : JSON.stringify(d.d))}</code></td></tr>`).join("")}</tbody></table></div>
    </article>`;

    const stage = page.querySelector("#stage");
    const form = page.querySelector("#props");
    const usageEl = page.querySelector("#usage");

    function draw() {
      const t = tokens(themeObj(), view.mode, view.density);
      stage.style.background = t.background;
      stage.style.colorScheme = t.dark ? "dark" : "light";
      stage.innerHTML = spec.render(p, t);
      usageEl.innerHTML = codeBlock("usage-code", usage(name, p), "QML");
    }

    function controls() {
      form.innerHTML = `<p class="props-h">Properties <button type="button" class="link-btn" data-reset>Reset</button></p>` +
        spec.props.map((d) => {
          const id = `p-${d.n}`, v = p[d.n];
          const lab = `<label for="${id}">${d.n}</label>`;
          if (d.t === "text") return `<div class="prop">${lab}<input id="${id}" data-p="${d.n}" value="${esc(v)}"></div>`;
          if (d.t === "enum") return `<div class="prop">${lab}<select id="${id}" data-p="${d.n}">${d.o.map((o) => `<option value="${o}" ${o === v ? "selected" : ""}>${d.qml ? window.QMLCN_UI.qmlEnum(d.qml, o, d.size) : o}</option>`).join("")}</select></div>`;
          if (d.t === "bool" && d.d === null) return `<div class="prop">${lab}<select id="${id}" data-p="${d.n}" data-tri>
            <option value="" ${v === null ? "selected" : ""}>theme</option><option value="true" ${v === true ? "selected" : ""}>true</option><option value="false" ${v === false ? "selected" : ""}>false</option></select></div>`;
          if (d.t === "bool") return `<div class="prop prop-bool"><label for="${id}">${d.n}</label><input id="${id}" type="checkbox" data-p="${d.n}" ${v ? "checked" : ""}></div>`;
          if (d.t === "number") {
            const set = v !== null && v !== undefined;
            return `<div class="prop">${lab}<div class="num"><input id="${id}" type="range" data-p="${d.n}" min="${d.min ?? 0}" max="${d.max ?? 100}" step="${d.step ?? 1}" value="${set ? v : d.min ?? 0}" ${set ? "" : "data-unset"}>
              <output>${set ? v : `<span title="${esc(d.hint)}">theme</span>`}</output>${set && d.d === null ? `<button type="button" class="x" data-clear="${d.n}" aria-label="Reset ${d.n}">×</button>` : ""}</div></div>`;
          }
          // color
          return `<div class="prop">${lab}<div class="color"><input type="color" aria-label="${d.n} picker" data-pick="${d.n}" value="${v ? hex6(v) : "#808080"}">
            <input id="${id}" data-p="${d.n}" value="${esc(v ?? "")}" placeholder="${esc(d.hint || "theme")}" spellcheck="false">${v ? `<button type="button" class="x" data-clear="${d.n}" aria-label="Reset ${d.n}">×</button>` : ""}</div></div>`;
        }).join("");
    }

    form.addEventListener("input", (e) => {
      const el = e.target;
      if (el.dataset.pick) {                     // color picker -> its text field
        p[el.dataset.pick] = el.value;
        const txt = form.querySelector(`[data-p="${el.dataset.pick}"]`);
        txt.value = el.value;
        if (!txt.nextElementSibling) controls();
        return draw();
      }
      const n = el.dataset.p;
      if (!n) return;
      const d = spec.props.find((x) => x.n === n);
      if (d.t === "color") {
        const v = el.value.trim();
        if (v === "") p[n] = null;
        else if (isColor(v)) p[n] = v; else return;
      } else if (d.t === "number") {
        p[n] = +el.value;
        el.removeAttribute("data-unset");
        const out = el.parentElement.querySelector("output");
        out.textContent = el.value;
        if (d.d === null && !el.parentElement.querySelector(".x")) {
          out.insertAdjacentHTML("afterend", `<button type="button" class="x" data-clear="${n}" aria-label="Reset ${n}">×</button>`);
        }
      } else if (d.t === "bool") {
        p[n] = el.dataset.tri !== undefined ? (el.value === "" ? null : el.value === "true") : el.checked;
      } else p[n] = el.value;
      draw();
    });
    form.addEventListener("click", (e) => {
      const c = e.target.closest("[data-clear]");
      if (c) { p[c.dataset.clear] = null; controls(); draw(); }
      if (e.target.closest("[data-reset]")) { spec.props.forEach((d) => (p[d.n] = d.d)); controls(); draw(); }
    });

    // Interaction inside the preview.
    stage.addEventListener("click", (e) => {
      const el = e.target.closest("[data-act]");
      if (!el) return;
      const [k, v] = el.dataset.act.split(":");
      p[k] = v === "!" ? !p[k] : +v;
      if (k === "currentIndex" && "open" in p) p.open = false;
      controls();
      draw();
      stage.querySelector(`[data-act="${el.dataset.act}"]`)?.focus();
    });
    stage.addEventListener("pointerdown", (e) => {
      const el = e.target.closest("[data-slider]");
      if (!el) return;
      e.preventDefault(); // a drag must not select the page's text
      const k = el.dataset.slider;
      const move = (ev) => {
        const r = stage.querySelector("[data-slider]").getBoundingClientRect();
        p[k] = Math.round(Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)) * 100);
        draw();
        const f = form.querySelector(`[data-p="${k}"]`);
        if (f) { f.value = p[k]; f.parentElement.querySelector("output").textContent = p[k]; }
      };
      move(e);
      const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    });

    // Source tabs.
    const sourceEl = page.querySelector("#source");
    const showFile = (f) => {
      sourceEl.innerHTML = codeBlock("src-code", REG.sources[f], `ui/${f}`);
      page.querySelectorAll("[data-file]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.file === f)));
    };
    page.querySelector(".files").addEventListener("click", (e) => { const b = e.target.closest("[data-file]"); if (b) showFile(b.dataset.file); });
    showFile(files[0]);

    wireViewBar(page, draw);
    controls();
    draw();
  }

  // ── Theme builder ──────────────────────────────────────────
  function themePage() {
    const clone = (o) => JSON.parse(JSON.stringify(o));
    let th = clone(custom || Object.assign({}, THEMES[view.theme === "custom" ? "neutral" : view.theme], { name: "My theme" }));
    th.dark = Object.assign({}, window.QMLCN.FALLBACK.dark, th.dark);
    th.light = Object.assign({}, window.QMLCN.FALLBACK.light, th.light);
    const shadowDef = { enabled: true, blur: 0.8, offsetY: 8, opacity: 0.35, color: "#000000" };
    const motionDef = { scale: 1, easing: "outCubic" };

    page.innerHTML = `<article>
      <p class="eyebrow">Theme builder</p>
      <h1>Build the look once. Every component follows.</h1>
      <p class="lede">Set both color schemes, then the knobs that change how everything feels: borders,
      translucency, shadows, weight and motion. Your theme also shows up as "Custom" in every component preview.</p>
      <section class="builder">
        <form class="props builder-form" id="tb" onsubmit="return false"></form>
        <div class="builder-out">
          <div class="pv">${viewBar()}<div class="pv-stage tall" id="tb-stage"></div></div>
          <div class="out-actions">
            <button class="btn" type="button" id="dl-mjs">Download theme.mjs</button>
            <button class="btn ghost" type="button" id="dl-json">Download .json</button>
          </div>
          <p class="muted">Drop <code>theme.mjs</code> into your <code>ui/</code> folder, or run <code>qmlcn theme ./my-theme.json</code> (it keeps your mode and density).</p>
          <div id="tb-code"></div>
        </div>
      </section></article>`;

    const form = page.querySelector("#tb");
    const stage = page.querySelector("#tb-stage");
    const codeEl = page.querySelector("#tb-code");
    // The builder previews the theme being built, whatever the picker says.
    const picker = page.querySelector("[data-view=theme]");
    picker.innerHTML = `<option value="">Editing: ${esc(th.name)}</option>` + Object.keys(THEMES).map((k) => `<option value="${k}">Start from ${esc(THEMES[k].name || k)}</option>`).join("");

    function output() {
      const o = clone(th);
      // Keep the file small: drop knobs left at their defaults.
      const defaults = { borderWidth: 1, focusRingWidth: 3, surfaceOpacity: 1, bevel: 1, fontWeight: "normal" };
      for (const [k, v] of Object.entries(defaults)) if (o[k] === v || o[k] === undefined) delete o[k];
      if (!o.shadow || JSON.stringify(Object.assign({}, shadowDef, o.shadow)) === JSON.stringify(shadowDef)) delete o.shadow;
      if (!o.motion || JSON.stringify(Object.assign({}, motionDef, o.motion)) === JSON.stringify(motionDef)) delete o.motion;
      if (o.font && !o.font.sans && !o.font.mono) delete o.font;
      o.mode = view.mode;
      o.density = view.density;
      return o;
    }
    const mjs = () => "// qmlcn theme: colors in CSS form (#rrggbbaa).\n" +
      "// Written by the qmlcn theme builder; edit freely, keeping it valid JSON after `=`.\n" +
      `export const theme = ${JSON.stringify(output(), null, 2)};\n`;

    function draw() {
      custom = th;
      localStorage.setItem("qmlcn-custom", JSON.stringify(th));
      const t = tokens(th, view.mode, view.density);
      stage.style.background = t.background;
      const S = SPECS, d = (n) => Object.fromEntries(S[n].props.map((x) => [x.n, x.d]));
      stage.innerHTML = `<div class="tb-grid">
        ${S.card.render(d("card"), t)}
        <div class="tb-col">
          ${S.tabs.render(d("tabs"), t)}
          <div style="display:flex;gap:8px;flex-wrap:wrap">${S.button.render({ ...d("button"), text: "Cancel" }, t)}${S.button.render({ ...d("button"), text: "Save", variant: "primary" }, t)}${S.button.render({ ...d("button"), text: "Delete", variant: "destructive" }, t)}</div>
          ${S.input.render(d("input"), t)}
          ${S.switch.render(d("switch"), t)}
          ${S.checkbox.render(d("checkbox"), t)}
          ${S.slider.render(d("slider"), t)}
          ${S.progress.render(d("progress"), t)}
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">${["default", "secondary", "outline", "destructive"].map((v) => S.badge.render({ ...d("badge"), text: v, variant: v }, t)).join("")}${S.avatar.render(d("avatar"), t)}</div>
        </div>
        ${S.menu.render(d("menu"), t)}
      </div>`;
      codeEl.innerHTML = codeBlock("tb-mjs", mjs(), "ui/theme.mjs");
    }

    const field = (path, label, html) => `<div class="prop" data-path="${path}"><label>${label}</label>${html}</div>`;
    const range = (path, label, v, min, max, step) => field(path, label,
      `<div class="num"><input type="range" data-k="${path}" min="${min}" max="${max}" step="${step}" value="${v}"><output>${v}</output></div>`);
    const color = (path, label, v) => field(path, label,
      `<div class="color"><input type="color" data-pick="${path}" value="${hex6(v)}" aria-label="${label} picker"><input data-k="${path}" value="${esc(v)}" spellcheck="false"></div>`);
    const select = (path, label, v, opts) => field(path, label, `<select data-k="${path}">${opts.map((o) => `<option ${o === v ? "selected" : ""}>${o}</option>`).join("")}</select>`);

    function controls() {
      const m = view.mode;
      const sh = Object.assign({}, shadowDef, th.shadow), mo = Object.assign({}, motionDef, th.motion);
      form.innerHTML = `
        <fieldset><legend>Theme</legend>
          ${field("name", "name", `<input data-k="name" value="${esc(th.name || "")}">`)}
          ${field("font.sans", "font.sans", `<input data-k="font.sans" value="${esc(th.font?.sans || "")}" placeholder="system UI font">`)}
          ${field("font.mono", "font.mono", `<input data-k="font.mono" value="${esc(th.font?.mono || "")}" placeholder="monospace">`)}
          ${select("fontWeight", "fontWeight", th.fontWeight || "normal", Object.keys(WEIGHTS))}
        </fieldset>
        <fieldset><legend>Shape</legend>
          ${range("radius", "radius", th.radius ?? 10, 0, 24, 1)}
          ${range("borderWidth", "borderWidth", th.borderWidth ?? 1, 0, 4, 0.5)}
          ${range("focusRingWidth", "focusRingWidth", th.focusRingWidth ?? 3, 0, 6, 0.5)}
          ${range("surfaceOpacity", "surfaceOpacity", th.surfaceOpacity ?? 1, 0.3, 1, 0.02)}
          ${range("bevel", "bevel", th.bevel ?? 1, 0, 2, 0.1)}
        </fieldset>
        <fieldset><legend>Shadow</legend>
          ${field("shadow.enabled", "enabled", `<input type="checkbox" data-k="shadow.enabled" ${sh.enabled ? "checked" : ""}>`)}
          ${range("shadow.blur", "blur", sh.blur, 0, 1, 0.05)}
          ${range("shadow.offsetY", "offsetY", sh.offsetY, 0, 24, 1)}
          ${range("shadow.opacity", "opacity", sh.opacity, 0, 1, 0.05)}
          ${color("shadow.color", "color", sh.color)}
        </fieldset>
        <fieldset><legend>Motion</legend>
          ${range("motion.scale", "scale", mo.scale, 0, 3, 0.1)}
          ${select("motion.easing", "easing", mo.easing, Object.keys(EASINGS))}
        </fieldset>
        <fieldset><legend>Colors (${m})</legend>
          ${COLOR_KEYS.map((k) => color(`${m}.${k}`, k, th[m][k])).join("")}
        </fieldset>`;
    }

    const setPath = (path, v) => {
      const ks = path.split(".");
      let o = th;
      for (const k of ks.slice(0, -1)) o = o[k] = o[k] || {};
      o[ks.at(-1)] = v;
    };
    form.addEventListener("input", (e) => {
      const el = e.target;
      if (el.dataset.pick) {
        setPath(el.dataset.pick, el.value);
        form.querySelector(`[data-k="${el.dataset.pick}"]`).value = el.value;
        return draw();
      }
      const k = el.dataset.k;
      if (!k) return;
      let v = el.type === "checkbox" ? el.checked : el.type === "range" ? +el.value : el.value;
      if (el.type === "range") el.parentElement.querySelector("output").textContent = el.value;
      if (/^(dark|light|shadow)\.(?!enabled)/.test(k) && k !== "shadow.blur" && k !== "shadow.offsetY" && k !== "shadow.opacity") {
        if (!isColor(v)) return;
        el.parentElement.querySelector("[data-pick]").value = hex6(v);
      }
      if (k.startsWith("font.") && v === "") v = undefined;
      setPath(k, v);
      if (k === "name") picker.options[0].textContent = `Editing: ${v}`;
      draw();
    });

    picker.addEventListener("change", (e) => {
      if (!e.target.value) return;
      const base = clone(THEMES[e.target.value]);
      th = Object.assign(base, { name: "My theme" });
      th.dark = Object.assign({}, window.QMLCN.FALLBACK.dark, th.dark);
      th.light = Object.assign({}, window.QMLCN.FALLBACK.light, th.light);
      e.target.value = "";
      controls();
      draw();
    }, true);
    // Mode and density segs re-render the colors for the edited mode.
    page.querySelectorAll(".pv-bar .seg").forEach((s) => s.addEventListener("click", (e) => {
      const b = e.target.closest("[data-value]");
      if (!b) return;
      view[s.dataset.key] = b.dataset.value;
      s.querySelectorAll("[role=radio]").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
      save();
      controls();
      draw();
    }));

    const download = (name, text, type) => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([text], { type }));
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    page.querySelector("#dl-mjs").addEventListener("click", () => download("theme.mjs", mjs(), "text/javascript"));
    page.querySelector("#dl-json").addEventListener("click", () => {
      const o = output(); delete o.mode; delete o.density;
      download(`${(th.name || "theme").toLowerCase().replace(/\W+/g, "-")}.json`, JSON.stringify(o, null, 2) + "\n", "application/json");
    });

    controls();
    draw();
  }

  // ── Router ─────────────────────────────────────────────────
  function route() {
    const name = location.hash.replace(/^#\/?/, "");
    nav.querySelectorAll("a").forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === `#/${name}`));
    nav.querySelector("a[aria-current]")?.setAttribute("aria-current", "page");
    if (!name) intro();
    else if (name === "theme") themePage();
    else if (SPECS[name]) componentPage(name);
    else { page.innerHTML = `<article><h1>Not found</h1><p><a href="#/">Back to the introduction</a></p></article>`; }
    document.title = `${name ? (name === "theme" ? "Theme builder" : SPECS[name]?.title || "Not found") + " · " : ""}qmlcn docs`;
    if (!route.first) { page.focus({ preventScroll: true }); window.scrollTo(0, 0); }
    route.first = false;
    document.body.classList.remove("nav-open");
  }
  route.first = true;
  window.addEventListener("hashchange", route);
  document.querySelector(".nav-toggle")?.addEventListener("click", () => document.body.classList.toggle("nav-open"));
  route();
})();
