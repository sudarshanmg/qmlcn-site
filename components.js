// One entry per registry component: its playground props, a web mirror of how
// the QML draws it (render), and the QML a user would write (children).
//
// Prop: { n: name, t: text|enum|bool|number|color, d: default, o: options,
//         hint: what an unset (null) default means, min/max/step, doc }
// render(p, t) -> HTML. p holds every prop (null = the theme default).
// Interactive bits carry data-act="prop:value" ("prop:!" flips a bool) or
// data-slider="prop" for drag; docs.js wires them up.
(() => {
  const { alpha } = window.QMLCN;
  const UNITLESS = new Set(["opacity", "font-weight", "line-height", "z-index", "flex"]);
  const st = (o) => Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== false)
    .map(([k, v]) => {
      k = k.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());
      return `${k}:${typeof v === "number" && !UNITLESS.has(k) ? v + "px" : v}`;
    }).join(";");
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const or = (v, d) => (v === null || v === undefined || v === "" ? d : v);
  const list = (s) => String(s || "").split(",").map((x) => x.trim()).filter(Boolean);
  const motion = (t, props = "all") => `${props} ${t.durationFast}ms ${t.easing}`;
  const label = (t, color, extra = {}) => st({ fontFamily: t.font, fontSize: t.textSm, fontWeight: t.fontWeight, color, ...extra });

  // Shared prop sets.
  const C = (n, hint, doc) => ({ n, t: "color", d: null, hint, doc });
  const N = (n, hint, min, max, step = 1, doc) => ({ n, t: "number", d: null, hint, min, max, step, doc });

  // ── Renderers shared by several components ─────────────────
  function button(p, t, extra = "") {
    const variant = p.variant || "default";
    const size = p.size || "default";
    const flat = variant === "outline" || variant === "ghost" || variant === "link";
    const solid = variant === "primary" || variant === "destructive";
    const raised = or(p.raised, variant === "default" || solid);
    const h = size === "sm" ? t.controlHeightSm : size === "lg" ? t.controlHeightLg : t.controlHeight;
    const pad = size === "icon" ? 0 : size === "sm" ? t.controlPadding : size === "lg" ? t.controlPadding + 8 : t.controlPadding + 2;
    const bgMap = { default: t.secondary, primary: t.primary, destructive: t.destructive, secondary: t.muted, outline: "transparent", ghost: "transparent", link: "transparent" };
    const fgMap = { default: t.secondaryForeground, primary: t.primaryForeground, destructive: t.destructiveForeground, secondary: t.foreground, outline: t.foreground, ghost: t.foreground, link: t.primary };
    const bg = or(p.backgroundColor, bgMap[variant] ?? t.secondary);
    const fg = or(p.foregroundColor, fgMap[variant] ?? t.secondaryForeground);
    const shade = (c, k) => t.tint(c, t.dark || solid ? "#ffffff" : "#000000", k);
    const hov = variant === "link" ? "transparent" : or(p.hoverColor, flat ? t.accent : shade(bg, solid ? 0.08 : t.dark ? 0.04 : 0.024));
    const bw = or(p.borderWidth, variant === "default" || variant === "outline" || solid ? t.borderWidth : 0);
    const bc = or(p.borderColor, solid ? t.tint(bg, "#000000", t.dark ? 0.2 : 0.11) : t.input);
    const enabled = p.enabled !== false;
    const text = size === "icon" ? (p.text || "+").slice(0, 2) : p.text;
    const sheen = solid ? 0.12 : 0;
    const paint = (c) => raised ? t.face(c, sheen) : c;
    return `<button type="button" class="qh${variant === "link" ? " qlink" : ""}" ${extra} ${enabled ? "" : "disabled"} style="${st({
      "--bg": paint(bg), "--hov": paint(hov), "--ink": fg, "--hink": flat && variant !== "link" ? t.accentForeground : fg,
      height: h, minWidth: h, width: size === "icon" ? h : undefined, padding: `0 ${pad}px`,
      borderRadius: or(p.radius, t.radiusMd), border: `${bw}px solid ${bc}`, boxShadow: raised ? t.faceShadow(sheen) : "none",
      opacity: enabled ? 1 : 0.5, transition: motion(t, "color"),
    })};${label(t, "var(--ink)", { fontWeight: t.controlWeight })}">${esc(text)}</button>`;
  }

  function toggle(p, t, act) {
    const size = p.size || "default";
    const h = size === "sm" ? t.controlHeightSm : size === "lg" ? t.controlHeightLg : t.controlHeight;
    const pad = Math.round(t.controlPadding * (size === "sm" ? 0.5 : size === "lg" ? 0.85 : 0.67));
    const on = !!p.checked;
    const bw = or(p.borderWidth, p.variant === "outline" ? t.borderWidth : 0);
    const fg = or(p.foregroundColor, t.mutedForeground);
    const onBg = or(p.checkedColor, alpha(t.foreground, t.dark ? 0.1 : 0.07));
    const onFg = or(p.checkedForegroundColor, t.foreground);
    return `<button type="button" class="qh" role="switch" aria-checked="${on}" data-act="${act}" style="${st({
      "--bg": on ? onBg : "transparent", "--hov": on ? onBg : or(p.hoverColor, t.accent),
      "--ink": on ? onFg : fg, "--hink": on ? onFg : t.accentForeground,
      height: h, minWidth: h, padding: `0 ${pad}px`, borderRadius: or(p.radius, t.radiusMd),
      border: `${bw}px solid ${or(p.borderColor, t.input)}`, transition: motion(t, "background-color, color"),
    })};${label(t, "var(--ink)", { fontWeight: t.controlWeight })}">${esc(p.text)}</button>`;
  }

  function surfaceBox(p, t, def, inner, extra = {}) {
    return `<div style="${st({
      background: or(p.backgroundColor, def.bg), color: def.fg,
      border: `${or(p.borderWidth, t.borderWidth)}px solid ${or(p.borderColor, t.border)}`,
      borderRadius: or(p.radius, def.radius), boxShadow: t.elevation(or(p.shadow, t.shadow)), ...extra,
    })}">${inner}</div>`;
  }

  // Check.qml: a tick sized to the text.
  const tick = (t, c) => { const z = Math.round(t.textSm * 0.95); return `<svg width="${z}" height="${z}" viewBox="0 0 16 16" aria-hidden="true" style="flex:none"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`; };

  function menuRows(p, t) {
    const rows = [["Copy", "Ctrl+C"], ["Paste", "Ctrl+V"], ["Show hidden", "", false, true], "-", ["Delete", "Del", true]];
    return rows.map((r) => r === "-"
      ? `<div style="${st({ height: t.borderWidth, background: t.border, margin: "4px -4px" })}"></div>`
      : `<div class="qh" style="${st({
          "--bg": "transparent",
          "--hov": or(p.highlightColor, r[2] ? t.soft(t.destructive) : t.accent),
          "--ink": r[2] ? t.destructive : t.popoverForeground, "--hink": r[2] ? t.destructive : t.accentForeground,
          height: t.rowHeight, padding: "0 8px", borderRadius: or(p.itemRadius, t.radiusSm),
          display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24, cursor: "default",
        })}"><span style="${label(t, "var(--ink)", { fontWeight: 400 })}">${r[0]}</span>${r[3] ? tick(t, "var(--ink)") : `<span style="${st({
          fontFamily: t.font, fontSize: t.textXs, color: t.mutedForeground })}">${r[1]}</span>`}</div>`).join("");
  }

  const ink = (t, c, size = "textSm", w = 400) => st({ fontFamily: t.font, fontSize: t[size], fontWeight: w, color: c });

  // ── The components ─────────────────────────────────────────
  const C_RADIUS = (hint) => N("radius", hint, 0, 40);
  // QML enum value for an option, e.g. qmlEnum("Button", "sm") -> "Button.Small".
  const ENUM_NAMES = { default: "Default", sm: "Small", lg: "Large" };
  const qmlEnum = (type, o, size) => `${type}.${size && o === "default" ? "Regular" : ENUM_NAMES[o] || o[0].toUpperCase() + o.slice(1)}`;

  const specs = {
    button: {
      title: "Button",
      props: [
        { n: "text", t: "text", d: "Save changes" },
        { n: "variant", t: "enum", qml: "Button", d: "default", o: ["default", "primary", "destructive", "secondary", "outline", "ghost", "link"] },
        { n: "size", t: "enum", qml: "Button", size: true, d: "default", o: ["default", "sm", "lg", "icon"] },
        { n: "enabled", t: "bool", d: true },
        C_RADIUS("Theme.radiusMd"),
        C("backgroundColor", "per variant"), C("foregroundColor", "per variant"),
        C("hoverColor", "accent, or a shade of the face"), C("borderColor", "Theme.input"),
        N("borderWidth", "Theme.borderWidth", 0, 6), { n: "raised", t: "bool", d: null, hint: "push, primary, destructive" },
      ],
      render: (p, t) => button(p, t),
    },

    toggle: {
      title: "Toggle",
      props: [
        { n: "text", t: "text", d: "B" },
        { n: "checked", t: "bool", d: false },
        { n: "variant", t: "enum", qml: "Toggle", d: "default", o: ["default", "outline"] },
        { n: "size", t: "enum", qml: "Toggle", size: true, d: "default", o: ["default", "sm", "lg"] },
        C_RADIUS("Theme.radiusMd"), C("checkedColor", "foreground at 10%"), C("hoverColor", "Theme.accent"),
        C("foregroundColor", "Theme.mutedForeground"), C("checkedForegroundColor", "Theme.foreground"),
        C("borderColor", "Theme.input"), N("borderWidth", "Theme.borderWidth (outline)", 0, 6),
      ],
      render: (p, t) => toggle(p, t, "checked:!"),
    },

    "toggle-group": {
      title: "Toggle group",
      props: [
        { n: "items", t: "text", d: "Left, Center, Right", doc: "Toggle texts (comma separated)" },
        { n: "exclusive", t: "bool", d: true },
        { n: "current", t: "number", d: 0, min: 0, max: 9, doc: "Demo state: which toggle is on" },
        { n: "variant", t: "enum", qml: "Toggle", d: "outline", o: ["default", "outline"], doc: "Set on each Toggle" },
        C("checkedColor", "foreground at 10%"),
      ],
      render: (p, t) => `<div role="group" style="${st({ display: "flex", gap: 4 })}">${list(p.items).map((x, i) =>
        toggle({ ...p, text: x, checked: i === p.current }, t, `current:${i}`)).join("")}</div>`,
      code: (p, a, q) => q("ToggleGroup", a.filter((l) => /^exclusive/.test(l)),
        list(p.items).map((x, i) => `Toggle { text: ${JSON.stringify(x)}${p.variant !== "default" ? `; variant: ${qmlEnum("Toggle", p.variant)}` : ""}${
          p.checkedColor ? `; checkedColor: "${window.QMLCN.qmlColor(p.checkedColor)}"` : ""}${i === p.current ? "; checked: true" : ""} }`)),
    },

    badge: {
      title: "Badge",
      props: [
        { n: "text", t: "text", d: "Connected" },
        { n: "variant", t: "enum", qml: "Badge", d: "default", o: ["default", "secondary", "outline", "destructive"] },
        C("color", "per variant"), C("foregroundColor", "per variant"), N("radius", "height / 2", 0, 12),
      ],
      render: (p, t) => {
        const v = p.variant;
        const hue = v === "destructive" ? t.destructive : t.primary;
        const bg = { secondary: alpha(t.foreground, 0.08), outline: "transparent" }[v] || t.soft(hue);
        const fg = v === "secondary" || v === "outline" ? t.foreground : t.dark ? t.tint(hue, "#ffffff", 0.3) : hue;
        return `<span style="${st({
          display: "inline-flex", alignItems: "center", padding: "2px 7px", background: or(p.color, bg),
          border: `${v === "outline" ? t.borderWidth : 0}px solid ${t.input}`, borderRadius: or(p.radius, 999),
          fontFamily: t.font, fontSize: t.textXs, fontWeight: t.controlWeight, color: or(p.foregroundColor, fg), lineHeight: 1.3,
        })}">${esc(p.text)}</span>`;
      },
    },

    kbd: {
      title: "Kbd",
      props: [{ n: "text", t: "text", d: "Ctrl" }, C("color", "foreground at 5%"), C("foregroundColor", "Theme.mutedForeground"), C_RADIUS("Theme.radiusSm")],
      render: (p, t) => {
        const h = Math.round(t.textXs * 1.7);
        const k = (x) => `<span style="${st({
          display: "inline-grid", placeItems: "center", height: h, minWidth: h, padding: "0 4px", boxSizing: "border-box",
          background: or(p.color, alpha(t.foreground, 0.05)), borderRadius: or(p.radius, t.radiusSm), border: `${t.borderWidth}px solid ${t.input}`,
          fontFamily: t.mono, fontSize: t.textXs, fontWeight: t.fontWeight, color: or(p.foregroundColor, t.mutedForeground),
        })}">${esc(x)}</span>`;
        return `<span style="${st({ display: "inline-flex", gap: 4 })}">${k(p.text)}${k("K")}</span>`;
      },
      code: (p, a, q) => q("Row", ["spacing: 4"], [q("Kbd", a), q("Kbd", ['text: "K"', ...a.filter((l) => !l.startsWith("text"))])]),
    },

    label: {
      title: "Label",
      props: [{ n: "text", t: "text", d: "Install updates automatically" }, { n: "muted", t: "bool", d: false }, C("color", "foreground or mutedForeground")],
      render: (p, t) => `<span style="${ink(t, or(p.color, p.muted ? t.mutedForeground : t.foreground))}">${esc(p.text)}</span>`,
    },

    card: {
      title: "Card",
      wide: true,
      props: [
        { n: "title", t: "text", d: "Notifications" },
        { n: "description", t: "text", d: "Choose what reaches you." },
        { n: "padding", t: "number", d: 16, min: 0, max: 48 },
        { n: "spacing", t: "number", d: 16, min: 0, max: 40 },
        C("color", "Theme.surface(Theme.card)"), C_RADIUS("Theme.radiusLg"), C("borderColor", "Theme.border", "border.color"),
        C("titleColor", "Theme.cardForeground"), C("descriptionColor", "Theme.mutedForeground"),
        { n: "shadow", t: "bool", d: false },
      ],
      render: (p, t) => `<div style="${st({
          width: 340, background: or(p.color, t.surface(t.card)), border: `${t.borderWidth}px solid ${or(p.borderColor, t.border)}`,
          borderRadius: or(p.radius, t.radiusLg), padding: p.padding, display: "flex", flexDirection: "column", gap: p.spacing,
          boxShadow: t.elevation(p.shadow && t.shadow),
        })}">
        <div style="${st({ display: "flex", flexDirection: "column", gap: 4 })}">
          <div style="${ink(t, or(p.titleColor, t.cardForeground), "textSm", 600)}">${esc(p.title)}</div>
          <div style="${ink(t, or(p.descriptionColor, t.mutedForeground))}">${esc(p.description)}</div>
        </div>
        <div style="${ink(t, t.cardForeground)}">Updates, mentions and reminders.</div>
        <div style="${st({ display: "flex", justifyContent: "flex-end", gap: 8 })}">${button({ text: "Not now" }, t)}${button({ text: "Allow", variant: "primary" }, t)}</div>
      </div>`,
      code: (p, a, q) => q("Card", a.map((l) => l.replace(/^borderColor/, "border.color")).concat(
        ["Layout.fillWidth: true"]), ['Label { text: "Updates, mentions and reminders." }',
        'footer: [\n    Button { text: "Not now" },\n    Button { text: "Allow"; variant: Button.Primary }\n]']),
    },

    checkbox: {
      title: "Checkbox",
      props: [
        { n: "text", t: "text", d: "Connect automatically" },
        { n: "checked", t: "bool", d: true },
        N("radius", "indicatorSize * 0.3", 0, 12), C("checkedColor", "Theme.primary"), C("checkmarkColor", "Theme.primaryForeground"),
        C("backgroundColor", "Theme.field"), C("borderColor", "Theme.input"), N("borderWidth", "Theme.borderWidth", 0, 4),
        C("foregroundColor", "Theme.foreground"),
      ],
      render: (p, t) => {
        const s = t.indicatorSize;
        const on = !!p.checked;
        const tick = `<svg viewBox="0 0 16 16" width="${s - 2}" height="${s - 2}" style="display:block"><path d="M4 8.5l2.5 2.5L12 5.5" fill="none" stroke="${or(p.checkmarkColor, t.primaryForeground)}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
        return `<button type="button" role="checkbox" aria-checked="${on}" data-act="checked:!" class="qbare" style="${st({ display: "inline-flex", alignItems: "center", gap: 8, minHeight: t.minTarget })}">
          <span style="${st({
            width: s, height: s, borderRadius: or(p.radius, Math.round(s * 0.3)), boxSizing: "border-box", display: "grid", placeItems: "center", flex: "none",
            background: on ? or(p.checkedColor, t.primary) : or(p.backgroundColor, t.field),
            border: `${or(p.borderWidth, t.borderWidth)}px solid ${on ? t.tint(or(p.checkedColor, t.primary), "#000000", t.dark ? 0.17 : 0.09) : or(p.borderColor, t.input)}`, transition: motion(t, "background-color"),
          })}">${on ? tick : ""}</span>
          <span style="${label(t, or(p.foregroundColor, t.foreground))}">${esc(p.text)}</span></button>`;
      },
    },

    switch: {
      title: "Switch",
      props: [
        { n: "text", t: "text", d: "Wi-Fi" },
        { n: "checked", t: "bool", d: true },
        C("checkedColor", "Theme.primary"), C("trackColor", "Theme.track"), C("knobColor", "white"),
        C("checkedKnobColor", "white"),
        N("trackWidth", "indicatorSize * 2", 16, 80), N("trackHeight", "indicatorSize + 2", 8, 40),
        C("foregroundColor", "Theme.foreground"),
      ],
      render: (p, t) => {
        const w = or(p.trackWidth, Math.round(t.indicatorSize * 2)), h = or(p.trackHeight, t.indicatorSize + 2), k = h - 4;
        const on = !!p.checked;
        return `<button type="button" role="switch" aria-checked="${on}" data-act="checked:!" class="qbare" style="${st({ display: "inline-flex", alignItems: "center", gap: 8, minHeight: t.minTarget })}">
          <span style="${st({ position: "relative", width: w, height: h, borderRadius: 9999, flex: "none",
            background: on ? or(p.checkedColor, t.primary) : or(p.trackColor, t.track), transition: motion(t, "background-color") })}">
            <span style="${st({ position: "absolute", top: 2, left: on ? w - k - 2 : 2, width: k, height: k, borderRadius: 9999, boxSizing: "border-box",
              background: on ? or(p.checkedKnobColor, "#fff") : or(p.knobColor, "#fff"), boxShadow: `0 1px 0 ${t.dark ? "rgba(0,0,0,.35)" : "rgba(0,0,0,.15)"}`, transition: `left ${t.duration}ms ${t.easing}` })}"></span></span>
          <span style="${label(t, or(p.foregroundColor, t.foreground))}">${esc(p.text)}</span></button>`;
      },
    },

    slider: {
      title: "Slider",
      props: [
        { n: "value", t: "number", d: 40, min: 0, max: 100 },
        C("trackColor", "Theme.track"), C("fillColor", "Theme.primary"), C("handleColor", "white"),
        C("handleBorderColor", "black at 12%"), N("trackHeight", "indicatorSize / 4", 1, 24),
        N("handleSize", "indicatorSize", 6, 40), N("handleRadius", "round", 0, 20),
      ],
      render: (p, t) => {
        const th = or(p.trackHeight, Math.max(4, Math.round(t.indicatorSize * 0.25)));
        const hs = or(p.handleSize, t.indicatorSize);
        const v = Math.max(0, Math.min(100, p.value)) / 100;
        return `<div data-slider="value" role="slider" aria-valuenow="${p.value}" style="${st({ position: "relative", width: 260, height: Math.max(hs + 4, t.minTarget), cursor: "pointer", touchAction: "none" })}">
          <div style="${st({ position: "absolute", left: 0, right: 0, top: "50%", height: th, marginTop: -th / 2, borderRadius: th / 2, background: or(p.trackColor, t.track), overflow: "hidden" })}">
            <div style="${st({ width: `${v * 100}%`, height: "100%", background: or(p.fillColor, t.primary) })}"></div></div>
          <div style="${st({ position: "absolute", top: "50%", left: `calc(${v} * (100% - ${hs}px))`, width: hs, height: hs, marginTop: -hs / 2,
            borderRadius: Math.min(or(p.handleRadius, 9999), hs / 2), background: or(p.handleColor, "#fff"), boxSizing: "border-box",
            border: `${t.borderWidth}px solid ${or(p.handleBorderColor, "rgba(0,0,0,.12)")}`, boxShadow: `0 1px 0 ${t.dark ? "rgba(0,0,0,.35)" : "rgba(0,0,0,.12)"}` })}"></div></div>`;
      },
      code: (p, a, q) => q("Slider", ["from: 0; to: 100", ...a]),
    },

    progress: {
      title: "Progress",
      props: [
        { n: "value", t: "number", d: 0.6, min: 0, max: 1, step: 0.05 },
        { n: "indeterminate", t: "bool", d: false },
        C("trackColor", "Theme.track"), C("fillColor", "Theme.primary"), N("radius", "round", 0, 12),
        { n: "implicitHeight", t: "number", d: 6, min: 2, max: 24, doc: "Thickness" },
      ],
      render: (p, t) => {
        const h = p.implicitHeight, r = Math.min(or(p.radius, 9999), h / 2);
        const fill = p.indeterminate
          ? `<div class="qindet" style="${st({ position: "absolute", top: 0, bottom: 0, width: "30%", borderRadius: r, background: or(p.fillColor, t.primary) })}"></div>`
          : `<div style="${st({ width: `${Math.max(0, Math.min(1, p.value)) * 100}%`, height: "100%", borderRadius: r, background: or(p.fillColor, t.primary), transition: `width ${t.duration}ms ${t.easing}` })}"></div>`;
        return `<div role="progressbar" style="${st({ position: "relative", overflow: "hidden", width: 260, height: h, borderRadius: r, background: or(p.trackColor, t.track) })}">${fill}</div>`;
      },
    },

    input: {
      title: "Input",
      props: [
        { n: "placeholderText", t: "text", d: "Search apps" },
        { n: "invalid", t: "bool", d: false },
        C_RADIUS("Theme.radiusMd"), C("backgroundColor", "Theme.field"), C("borderColor", "Theme.input"),
        C("focusColor", "Theme.ring"), N("borderWidth", "Theme.borderWidth", 0, 4),
      ],
      render: (p, t) => `<input class="qinput" placeholder="${esc(p.placeholderText)}" aria-label="${esc(p.placeholderText)}" style="${st({
        "--focus": p.invalid ? t.destructive : or(p.focusColor, t.ring), "--ph": t.mutedForeground,
        width: 260, height: t.controlHeight, padding: `0 ${t.controlPadding}px`, boxSizing: "border-box",
        "--ring": alpha(p.invalid ? t.destructive : or(p.focusColor, t.ring), 0.3), "--rw": `${t.focusRingWidth}px`,
        "--hb": t.tint(or(p.borderColor, t.input), t.foreground, 0.12),
        background: or(p.backgroundColor, t.field), borderRadius: or(p.radius, t.radiusMd),
        border: `${or(p.borderWidth, t.borderWidth)}px solid ${p.invalid ? t.destructive : or(p.borderColor, t.input)}`,
        fontFamily: t.font, fontSize: t.textSm, color: t.foreground,
      })}">`,
    },

    select: {
      title: "Select",
      tall: true,
      props: [
        { n: "model", t: "text", d: "Firefox, Chromium, Ladybird", doc: "Comma separated here; any model in QML" },
        { n: "currentIndex", t: "number", d: 0, min: 0, max: 9 },
        { n: "open", t: "bool", d: true, doc: "Demo state: popup shown" },
        C_RADIUS("Theme.radiusMd"), C("backgroundColor", "Theme.secondary"), C("foregroundColor", "Theme.foreground"),
        C("borderColor", "Theme.input"), N("borderWidth", "Theme.borderWidth", 0, 4), C("popupColor", "Theme.popover"),
        C("highlightColor", "Theme.accent"), C("highlightedTextColor", "Theme.accentForeground"), { n: "shadow", t: "bool", d: null, hint: "Theme.shadowEnabled" },
      ],
      render: (p, t) => {
        const items = list(p.model), r = or(p.radius, t.radiusMd);
        const face = or(p.backgroundColor, t.secondary);
        const trigger = `<button type="button" data-act="open:!" class="qh" style="${st({
          "--bg": p.open ? t.tint(face, "#000000", 0.06) : face, "--hov": t.tint(face, t.dark ? "#ffffff" : "#000000", t.dark ? 0.04 : 0.025),
          boxShadow: p.open ? "none" : t.faceShadow(0),
          "--ink": or(p.foregroundColor, t.foreground), "--hink": or(p.foregroundColor, t.foreground),
          width: 220, height: t.controlHeight, padding: `0 ${t.controlPadding - 2}px 0 ${t.controlPadding}px`, justifyContent: "space-between", borderRadius: r,
          border: `${or(p.borderWidth, t.borderWidth)}px solid ${or(p.borderColor, t.input)}`,
        })}"><span style="${ink(t, "var(--ink)", "textSm", t.controlWeight)}">${esc(items[p.currentIndex] ?? "")}</span><svg width="${Math.round(t.textSm * 10 / 16)}" height="${Math.round(t.textSm * 14 / 16)}" viewBox="0 0 10 14" aria-hidden="true" style="flex:none"><path d="M2 5l3-2.8 3 2.8M2 9l3 2.8 3-2.8" fill="none" stroke="${t.mutedForeground}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
        const hi = or(p.highlightColor, t.accent), hiInk = or(p.highlightedTextColor, t.accentForeground);
        const pop = !p.open ? "" : `<div style="${st({ position: "absolute", top: t.controlHeight + 4, left: 0, width: 220, padding: 4, boxSizing: "border-box",
          background: or(p.popupColor, t.popover), border: `${t.borderWidth}px solid ${t.border}`, borderRadius: r,
          boxShadow: t.elevation(or(p.shadow, t.shadow)), zIndex: 2 })}">${items.map((x, i) => `<div class="qh" data-act="currentIndex:${i}" style="${st({
            "--bg": "transparent", "--hov": hi, "--ink": t.popoverForeground, "--hink": hiInk, position: "relative",
            height: t.rowHeight, padding: "0 10px 0 8px", borderRadius: Math.max(0, r - 2), display: "flex", justifyContent: "space-between", cursor: "default",
          })}"><span style="${ink(t, "var(--ink)")}">${esc(x)}</span>${i === p.currentIndex ? tick(t, "var(--ink)") : ""}</div>`).join("")}</div>`;
        return `<div style="position:relative">${trigger}${pop}</div>`;
      },
      code: (p, a, q) => q("Select", [`model: ${JSON.stringify(list(p.model))}`, ...a.filter((l) => !/^(model|open)\b/.test(l))]),
    },

    tabs: {
      title: "Tabs",
      props: [
        { n: "items", t: "text", d: "Account, Password, Session", doc: "TabsTrigger texts" },
        { n: "currentIndex", t: "number", d: 0, min: 0, max: 9 },
        C("lineColor", "Theme.border"),
        C("indicatorColor", "Theme.foreground", "On each TabsTrigger"), N("indicatorHeight", "2", 1, 6, 1, "On each TabsTrigger"),
        C("foregroundColor", "Theme.mutedForeground", "On each TabsTrigger"),
        C("checkedForegroundColor", "Theme.foreground", "On each TabsTrigger"),
      ],
      render: (p, t) => `<div role="tablist" style="${st({ display: "inline-flex", alignItems: "stretch", gap: 2, height: t.controlHeight + 4, boxShadow: `inset 0 -${t.borderWidth}px 0 ${or(p.lineColor, t.border)}` })}">${
        list(p.items).map((x, i) => {
          const on = i === p.currentIndex;
          return `<button type="button" role="tab" aria-selected="${on}" data-act="currentIndex:${i}" class="qtab" style="${st({
            "--ink": on ? or(p.checkedForegroundColor, t.foreground) : or(p.foregroundColor, t.mutedForeground),
            "--hink": or(p.checkedForegroundColor, t.foreground), "--hov": "transparent", "--bar": on ? or(p.indicatorColor, t.foreground) : "transparent",
            "--barh": `${or(p.indicatorHeight, 2)}px`, "--r": `${t.radiusSm}px`,
            padding: `0 ${t.controlPadding}px 4px`, border: 0, background: "transparent", position: "relative",
          })};${label(t, "var(--ink)", { fontWeight: t.controlWeight })}">${esc(x)}</button>`;
        }).join("")}</div>`,
      code: (p, a, q) => {
        const own = a.filter((l) => /^(lineColor|currentIndex)/.test(l));
        const trig = a.filter((l) => /^(indicatorColor|indicatorHeight|foregroundColor|checkedForegroundColor)/.test(l));
        return q("Tabs", ["id: tabs", ...own], list(p.items).map((x) => `TabsTrigger { text: ${JSON.stringify(x)}${trig.map((l) => "; " + l).join("")} }`))
          + "\n" + q("StackLayout", ["currentIndex: tabs.currentIndex"], ["// one child per tab"]);
      },
    },

    menu: {
      title: "Menu",
      tall: true,
      props: [
        C_RADIUS("Theme.radiusMd"), C("backgroundColor", "Theme.popover"), C("borderColor", "Theme.border"),
        N("borderWidth", "Theme.borderWidth", 0, 4), { n: "shadow", t: "bool", d: null, hint: "Theme.shadowEnabled" },
        N("itemRadius", "Theme.radiusSm", 0, 20, 1, "MenuItem radius"), C("highlightColor", "Theme.accent", "MenuItem highlightColor"),
      ],
      render: (p, t) => `<div style="display:flex;flex-direction:column;gap:6px;align-items:flex-start">${button({ text: "Actions" }, t)}${
        surfaceBox(p, t, { bg: t.popover, radius: t.radiusMd }, menuRows(p, t), { width: 192, padding: 4, boxSizing: "border-box" })}</div>`,
      code: (p, a, q) => {
        const own = a.filter((l) => !/^(itemRadius|highlightColor)/.test(l));
        const it = [p.itemRadius != null ? `radius: ${p.itemRadius}` : "", p.highlightColor ? `highlightColor: "${window.QMLCN.qmlColor(p.highlightColor)}"` : ""].filter(Boolean).map((x) => "; " + x).join("");
        return q("Button", ['text: "Actions"', "onClicked: menu.open()"], [q("Menu", ["id: menu", "y: parent.height + 4", ...own], [
          `MenuItem { text: "Copy"; shortcut: "Ctrl+C"${it} }`, `MenuItem { text: "Paste"; shortcut: "Ctrl+V"${it} }`,
          `MenuItem { text: "Show hidden"; checkable: true; checked: true${it} }`, "MenuSeparator {}", `MenuItem { text: "Delete"; shortcut: "Del"; destructive: true${it} }`])]);
      },
    },

    popover: {
      title: "Popover",
      tall: true,
      props: [
        { n: "content", t: "text", d: "Width and height of the panel, in pixels.", doc: "Demo text" },
        C_RADIUS("Theme.radiusMd"), C("backgroundColor", "Theme.popover"), C("borderColor", "Theme.border"),
        N("borderWidth", "Theme.borderWidth", 0, 4), { n: "shadow", t: "bool", d: null, hint: "Theme.shadowEnabled" },
      ],
      render: (p, t) => `<div style="display:flex;flex-direction:column;gap:4px;align-items:flex-start">${button({ text: "Dimensions" }, t)}${
        surfaceBox(p, t, { bg: t.popover, radius: t.radiusMd }, `<div style="${ink(t, t.popoverForeground, "textSm", 600)}">Dimensions</div><div style="${ink(t, t.mutedForeground)};margin-top:4px">${esc(p.content)}</div>`, { width: 240, padding: 16, boxSizing: "border-box" })}</div>`,
      code: (p, a, q) => q("Button", ['text: "Dimensions"', "onClicked: pop.open()"], [q("Popover", ["id: pop", ...a.filter((l) => !l.startsWith("content"))],
        [`Label { text: ${JSON.stringify(p.content)}; muted: true }`])]),
    },

    dialog: {
      title: "Dialog",
      wide: true, tall: true,
      props: [
        { n: "title", t: "text", d: "Delete 3 files?" },
        { n: "description", t: "text", d: "They go to the trash. You can restore them from there." },
        C_RADIUS("Theme.radiusLg"), C("backgroundColor", "Theme.background"), C("borderColor", "Theme.border"),
        N("borderWidth", "Theme.borderWidth", 0, 4), C("titleColor", "Theme.foreground"), C("descriptionColor", "Theme.mutedForeground"),
        C("overlayColor", "black at 50%"), { n: "shadow", t: "bool", d: null, hint: "Theme.shadowEnabled" },
      ],
      render: (p, t) => `<div style="${st({ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: or(p.overlayColor, "rgba(0,0,0,.5)") })}">${
        surfaceBox(p, t, { bg: t.background, radius: t.radiusLg }, `
          <div style="${ink(t, or(p.titleColor, t.foreground), "textLg", 600)}">${esc(p.title)}</div>
          <div style="${ink(t, or(p.descriptionColor, t.mutedForeground))};margin-top:8px">${esc(p.description)}</div>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:24px">${button({ text: "Cancel" }, t)}${button({ text: "Delete", variant: "destructive" }, t)}</div>`,
        { width: 400, maxWidth: "90%", padding: 24, boxSizing: "border-box" })}</div>`,
      code: (p, a, q) => q("Dialog", ["id: confirm", ...a], ['actions: [\n    Button { text: "Cancel"; onClicked: confirm.reject() },\n    Button { text: "Delete"; variant: Button.Destructive; onClicked: confirm.accept() }\n]']) + "\n// confirm.open()",
    },

    tooltip: {
      title: "Tooltip",
      props: [
        { n: "text", t: "text", d: "Save (Ctrl+S)" },
        C_RADIUS("Theme.radiusSm"), C("backgroundColor", "Theme.popover"), C("foregroundColor", "Theme.popoverForeground"),
        C("borderColor", "Theme.border"), { n: "shadow", t: "bool", d: null, hint: "Theme.shadowEnabled" },
      ],
      render: (p, t) => `<div style="display:flex;flex-direction:column;align-items:center;gap:6px"><span style="${st({
        padding: "4px 8px", borderRadius: or(p.radius, t.radiusSm), background: or(p.backgroundColor, t.popover),
        border: `${t.borderWidth}px solid ${or(p.borderColor, t.border)}`,
        fontFamily: t.font, fontSize: t.textXs, color: or(p.foregroundColor, t.popoverForeground), boxShadow: t.elevation(or(p.shadow, t.shadow)),
      })}">${esc(p.text)}</span>${button({ text: "Save" }, t)}</div>`,
      code: (p, a, q) => q("Button", ["id: save", 'text: "Save"'], [q("Tooltip", [...a, "visible: save.hovered"])]),
    },

    avatar: {
      title: "Avatar",
      props: [
        { n: "fallback", t: "text", d: "SM" },
        { n: "size", t: "number", d: 40, min: 16, max: 96 },
        { n: "picture", t: "bool", d: false, doc: "Demo: show a loaded picture (set source in QML)" },
        N("radius", "size / 2 (round)", 0, 48), C("backgroundColor", "Theme.muted"), C("foregroundColor", "Theme.mutedForeground"),
        C("borderColor", "Theme.ring"), N("borderWidth", "0", 0, 6),
      ],
      render: (p, t) => {
        const r = Math.min(or(p.radius, p.size / 2), p.size / 2);
        const ring = or(p.borderWidth, 0);
        return `<div role="img" aria-label="${esc(p.fallback)}" style="${st({
          width: p.size, height: p.size, borderRadius: r, display: "grid", placeItems: "center", boxSizing: "border-box",
          background: p.picture ? "linear-gradient(135deg,#8b5cf6,#ec4899 60%,#f59e0b)" : or(p.backgroundColor, t.muted),
          boxShadow: ring ? `inset 0 0 0 ${ring}px ${or(p.borderColor, t.ring)}` : "none",
          fontFamily: t.font, fontSize: Math.round(p.size * 0.4), fontWeight: t.fontWeight, color: or(p.foregroundColor, t.mutedForeground),
        })}">${p.picture ? "" : esc(p.fallback)}</div>`;
      },
      code: (p, a, q) => q("Avatar", [...a.filter((l) => !l.startsWith("picture")), ...(p.picture ? ['source: "file:///home/me/.face"'] : [])]),
    },

    separator: {
      title: "Separator",
      props: [{ n: "vertical", t: "bool", d: false }, N("thickness", "Theme.borderWidth", 1, 8), C("color", "Theme.border")],
      render: (p, t) => {
        const line = `<div style="${st({ background: or(p.color, t.border), [p.vertical ? "width" : "height"]: or(p.thickness, t.borderWidth),
          [p.vertical ? "alignSelf" : "width"]: p.vertical ? "stretch" : "100%" })}"></div>`;
        const word = (x) => `<span style="${ink(t, t.foreground)}">${x}</span>`;
        return p.vertical
          ? `<div style="display:flex;gap:12px;height:24px;align-items:center">${word("Blog")}${line}${word("Docs")}${line}${word("Source")}</div>`
          : `<div style="display:flex;flex-direction:column;gap:12px;width:260px">${word("Radix-free, Qt-native")}${line}${word("Copied in, then yours")}</div>`;
      },
    },

    "scroll-area": {
      title: "Scroll area",
      props: [C("barColor", "Theme.mutedForeground"), N("barWidth", "6", 2, 16)],
      render: (p, t) => {
        const bw = or(p.barWidth, 6);
        const thumb = alpha(or(p.barColor, t.mutedForeground), 0.4);
        return `<div class="qscroll" style="${st({ "--thumb": thumb, "--bw": `${bw + 4}px`, width: 220, height: 160, overflowY: "auto",
          border: `${t.borderWidth}px solid ${t.border}`, borderRadius: t.radiusMd, padding: "4px 12px", boxSizing: "border-box", scrollbarColor: `${thumb} transparent` })}">${
          Array.from({ length: 14 }, (_, i) => `<div style="${st({ height: t.rowHeight, display: "flex", alignItems: "center", fontFamily: t.mono, fontSize: t.textSm, color: t.foreground })}">v1.${13 - i}.0</div>`).join("")}</div>`;
      },
      code: (p, a, q) => q("ScrollArea", ["width: 220; height: 160", ...a], [q("Column", [], ["Repeater { model: 14; Label { text: \"v1.\" + (13 - index) + \".0\" } }"])]),
    },

    "focus-ring": {
      title: "Focus ring",
      props: [N("ringWidth", "Theme.focusRingWidth", 0, 8), C("ringColor", "ring at 40%")],
      render: (p, t) => { const w = or(p.ringWidth, t.focusRingWidth); return `<span style="${st({ display: "inline-block", borderRadius: t.radiusMd + w,
        boxShadow: `0 0 0 ${w}px ${or(p.ringColor, alpha(t.ring, 0.4))}` })}">${button({ text: "Focused" }, t)}</span>`; },
      code: (p, a, q) => "// Built into every control; restyle it per control:\n" + q("FocusRing", ["shown: control.visualFocus", "controlRadius: control.radius", ...a]),
    },

    elevation: {
      title: "Elevation",
      props: [N("shadowBlur", "Theme.shadowBlur", 0, 1, 0.05), N("shadowVerticalOffset", "Theme.shadowOffsetY", 0, 40),
        N("shadowOpacity", "Theme.shadowOpacity", 0, 1, 0.05), C("shadowColor", "Theme.shadowColor")],
      render: (p, t) => {
        const blur = or(p.shadowBlur, t.shadowBlur), y = or(p.shadowVerticalOffset, t.shadowOffsetY), o = or(p.shadowOpacity, t.shadowOpacity);
        return `<div style="${st({ width: 220, height: 110, borderRadius: t.radiusXl, background: t.card, border: `${t.borderWidth}px solid ${t.border}`,
          boxShadow: `0 ${y}px ${Math.round(blur * 32)}px ${alpha(or(p.shadowColor, t.shadowColor), o)}`, display: "grid", placeItems: "center" })}"><span style="${ink(t, t.mutedForeground)}">A floating surface</span></div>`;
      },
      code: (p, a, q) => q("Rectangle", ["radius: Theme.radiusXl", "color: Theme.card", "layer.enabled: GraphicsInfo.api !== GraphicsInfo.Software"], [`layer.effect: ${q("Elevation", a).replace(/\n/g, "\n")}`]),
    },
  };

  window.QMLCN_SPECS = specs;
  window.QMLCN_UI = { st, esc, or, button, qmlEnum };
})();
