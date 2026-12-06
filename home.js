// The homepage showcase: example screens assembled from the same component
// mirrors the docs use (components.js), on live theme tokens.
(() => {
  const { tokens, alpha } = window.QMLCN;
  const SPECS = window.QMLCN_SPECS;
  const { st, esc, button } = window.QMLCN_UI;
  const THEMES = window.QMLCN_THEMES;
  const custom = JSON.parse(localStorage.getItem("qmlcn-custom") || "null");
  const themes = Object.assign({}, THEMES, custom ? { custom } : {});
  const view = { theme: "neutral", density: "default" };

  // Widget state, keyed by block id. Components write "id.prop" into it.
  const s = {
    kit: { checked: true }, kitSwitch: { checked: true }, kitGroup: { current: 0 },
    places: { current: 1 },
    tabs: { currentIndex: 0 }, appSel: { open: false, currentIndex: 0 }, scaleSel: { open: false, currentIndex: 1 },
    icons: { checked: true }, motion: { checked: false }, upd: { checked: true }, beta: { checked: false },
    vpn: { checked: true }, bright: { value: 72 },
    cc: { wifi: true, bt: false, night: true, dnd: false }, vol: { value: 64 }, ccBright: { value: 48 },
    panel: { value: 56 }, pump: { checked: true }, run: { on: true },
    media: { playing: true }, mediaPos: { value: 38 },
    updates: { installing: false },
    launcher: { current: 0 },
  };

  // ── Icons (24px grid, stroked) ─────────────────────────────
  const ICONS = {
    home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
    file: "M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5",
    download: "M12 3v12M7 10l5 5 5-5M5 21h14",
    image: "M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M15 8.5h.01",
    trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
    wifi: "M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01",
    bluetooth: "M7 7l10 10-5 5V2l5 5L7 17",
    moon: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z",
    bell: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4",
    volume: "M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14",
    sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
    search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.3-4.3",
    terminal: "M4 5h16v14H4zM7 9l3 3-3 3M12 15h5",
    folder: "M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z",
    gear: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
    globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18",
    prev: "M19 20 9 12l10-8zM5 4v16",
    next: "M5 4l10 8-10 8zM19 4v16",
    play: "M7 4l13 8-13 8z",
    pause: "M7 4h3v16H7zM14 4h3v16h-3z",
    flame: "M12 22a7 7 0 0 0 7-7c0-5-7-13-7-13S5 10 5 15a7 7 0 0 0 7 7z",
  };
  const icon = (n, size, color, fill = false) =>
    `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="${fill ? color : "none"}" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none;display:block"><path d="${ICONS[n]}"/></svg>`;

  // ── Helpers ────────────────────────────────────────────────
  const defaults = (name) => Object.fromEntries(SPECS[name].props.map((d) => [d.n, d.d]));
  // Render a registry component, its interactive bits bound to state s[id].
  function R(t, name, id, over = {}) {
    const p = Object.assign(defaults(name), over, id ? s[id] : {});
    let html = SPECS[name].render(p, t);
    if (id) html = html.replace(/data-act="(\w+):/g, `data-act="${id}.$1:`).replace(/data-slider="(\w+)"/g, `data-slider="${id}.$1"`);
    return html;
  }
  const txt = (t, c, size = "textSm", w = 400, extra = {}) => st({ fontFamily: t.font, fontSize: t[size], fontWeight: w, color: c, margin: 0, ...extra });
  function card(t, body, { title, desc, pad = 20, gap = 16, extra = {} } = {}) {
    const head = title ? `<div style="display:flex;flex-direction:column;gap:4px">
        <div style="${txt(t, t.cardForeground, "textBase", 600)}">${title}</div>
        ${desc ? `<div style="${txt(t, t.mutedForeground)}">${desc}</div>` : ""}</div>` : "";
    return `<div class="block" style="${st({
      background: t.surface(t.card), color: t.cardForeground, border: `${t.borderWidth}px solid ${t.border}`,
      borderRadius: t.radiusLg + 2, padding: pad, display: "flex", flexDirection: "column", gap, ...extra,
    })}">${head}${body}</div>`;
  }
  const sep = (t) => `<div role="separator" style="${st({ height: t.borderWidth, background: t.border, flex: "none" })}"></div>`;
  const row = (gap = 8, extra = {}) => st({ display: "flex", alignItems: "center", gap, flexWrap: "wrap", ...extra });
  const between = st({ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 });
  const label = (t, text, right = "") => `<div style="${between}"><span style="${txt(t, t.foreground, "textSm", t.fontWeight)}">${text}</span>${right ? `<span style="${txt(t, t.mutedForeground)}">${right}</span>` : ""}</div>`;
  const iconBtn = (t, name, act, { solid = false, size } = {}) => {
    const h = size || t.controlHeight;
    return `<button type="button" class="qh" data-act="${act}" aria-label="${name}" style="${st({
      "--bg": solid ? t.primary : "transparent", "--hov": solid ? alpha(t.primary, 0.9) : t.accent,
      "--ink": solid ? t.primaryForeground : t.foreground, "--hink": solid ? t.primaryForeground : t.accentForeground,
      width: h, height: h, borderRadius: solid ? 9999 : t.radiusMd, border: 0, padding: 0,
    })}">${icon(name === "play" && s.media.playing ? "pause" : name, Math.round(h * 0.45), "currentColor", name === "play" || name === "prev" || name === "next")}</button>`;
  };

  // ── Blocks ─────────────────────────────────────────────────
  const blocks = {
    kit: (t) => card(t, `
      <div style="${row()}">${button({ text: "Push" }, t)}${button({ text: "Primary", variant: "primary" }, t)}${button({ text: "Ghost", variant: "ghost" }, t)}</div>
      ${R(t, "input", null, { placeholderText: "Search apps" })}
      <div style="${between};flex-wrap:wrap">
        <div style="${row(6)}">${R(t, "badge", null, { text: "Badge" })}${R(t, "badge", null, { text: "Secondary", variant: "secondary" })}</div>
        <div style="${row(12)}">${R(t, "checkbox", "kit", { text: "" })}${R(t, "switch", "kitSwitch", { text: "" })}</div>
      </div>
      <div style="${between};flex-wrap:wrap">${R(t, "toggle-group", "kitGroup", { items: "B, I, U", variant: "default" })}${R(t, "kbd", null, { text: "Ctrl" })}</div>`),

    places: (t) => {
      const items = [["home", "Home"], ["file", "Documents", "12"], ["download", "Downloads", "3"], ["image", "Pictures"], ["trash", "Trash"]];
      return card(t, `<div style="display:flex;flex-direction:column;gap:2px">${items.map(([ic, name, count], i) => {
        const on = i === s.places.current;
        return `<button type="button" class="qh" data-act="places.current:${i}" style="${st({
          "--bg": on ? t.accent : "transparent", "--hov": t.accent,
          "--ink": t.foreground, "--hink": t.foreground,
          height: t.rowHeight + 4, padding: "0 8px", borderRadius: t.radiusMd, border: 0, justifyContent: "space-between", width: "100%",
        })}"><span style="${row(10)}">${icon(ic, 16, "currentColor")}<span style="${txt(t, "currentColor", "textSm", on ? t.fontWeight : 400)}">${name}</span></span>${
          count ? `<span style="${txt(t, t.mutedForeground, "textXs")}">${count}</span>` : ""}</button>`;
      }).join("")}</div>
      ${sep(t)}
      <div style="display:flex;flex-direction:column;gap:6px">${label(t, "Storage", "212 of 512 GB")}${R(t, "progress", null, { value: 0.41 })}</div>`,
      { title: "Places", desc: "A file manager sidebar.", gap: 12 });
    },

    settings: (t) => {
      const tab = s.tabs.currentIndex;
      const panes = [
        `<div style="display:flex;flex-direction:column;gap:6px;position:relative;z-index:2">${label(t, "Appearance")}${R(t, "select", "appSel", { model: "Follow system, Light, Dark" })}</div>
         ${R(t, "switch", "icons", { text: "Show icons on the desktop" })}
         ${R(t, "switch", "motion", { text: "Reduce motion" })}
         ${sep(t)}
         ${R(t, "checkbox", "upd", { text: "Install updates automatically" })}
         ${R(t, "checkbox", "beta", { text: "Include beta builds" })}
         <div style="display:flex;flex-direction:column;gap:6px">${label(t, "Downloading Qt 6.12.1", "64%")}${R(t, "progress", null, { value: 0.64 })}</div>`,
        `<div style="display:flex;flex-direction:column;gap:6px">${label(t, "Hostname")}${R(t, "input", null, { placeholderText: "studio-workstation" })}</div>
         <div style="display:flex;flex-direction:column;gap:6px">${label(t, "Proxy")}${R(t, "input", null, { placeholderText: "http://proxy:3128" })}</div>
         ${R(t, "switch", "vpn", { text: "Use VPN on public networks" })}
         <div style="${between}"><span style="${txt(t, t.mutedForeground)}">Status</span>${R(t, "badge", null, { text: s.vpn.checked ? "Connected" : "Off", variant: s.vpn.checked ? "default" : "outline" })}</div>`,
        `<div style="display:flex;flex-direction:column;gap:6px">${label(t, "Brightness", `${s.bright.value}%`)}${R(t, "slider", "bright")}</div>
         <div style="display:flex;flex-direction:column;gap:6px;position:relative;z-index:2">${label(t, "Scale")}${R(t, "select", "scaleSel", { model: "100%, 125%, 150%, 200%" })}</div>
         <div style="${between}"><span style="${txt(t, t.mutedForeground)}">Night light</span><span style="${row(4)}">${R(t, "kbd", null, { text: "Super" }).replace(">K</span>", ">N</span>")}</span></div>`,
      ];
      return `<div class="block" style="${st({ background: t.background, border: `${t.borderWidth}px solid ${t.border}`, borderRadius: t.radiusLg + 2, overflow: "visible", boxShadow: `0 24px 48px -24px ${alpha("#000", 0.45)}` })}">
        <div style="${st({ display: "flex", alignItems: "center", justifyContent: "space-between", height: 36, padding: "0 6px 0 14px", background: t.card,
          borderBottom: `${t.borderWidth}px solid ${t.border}`, borderRadius: `${t.radiusLg + 1}px ${t.radiusLg + 1}px 0 0` })}">
          <span style="${txt(t, t.mutedForeground, "textXs", 600)}">Settings</span>
          <span style="${row(0, { color: t.mutedForeground, fontSize: 12 })}"><i style="width:30px;text-align:center;font-style:normal">–</i><i style="width:30px;text-align:center;font-style:normal">□</i><i style="width:30px;text-align:center;font-style:normal">×</i></span></div>
        <div style="${st({ padding: 18, display: "flex", flexDirection: "column", gap: 14 })}">
          ${R(t, "tabs", "tabs", { items: "General, Network, Display" })}
          ${panes[tab]}
          <div style="${row(8, { justifyContent: "flex-end", paddingTop: 4 })}">${button({ text: "Cancel" }, t)}${button({ text: "Apply", variant: "primary" }, t)}</div>
        </div></div>`;
    },

    monitor: (t) => {
      const hist = [38, 52, 44, 61, 47, 70, 58, 42, 66, 49, 55, 42];
      return card(t, `
        <div style="${st({ display: "flex", alignItems: "flex-end", gap: 6, height: 96 })}">${hist.map((v, i) =>
          `<div title="${v}%" style="${st({ flex: 1, height: `${v}%`, borderRadius: Math.min(t.radiusSm, 6), background: alpha(t.primary, i === hist.length - 1 ? 1 : 0.25 + (v / 100) * 0.5) })}"></div>`).join("")}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${[["CPU", "42%", "8 cores"], ["Memory", "7.8 GB", "of 16 GB"]].map(([k, v, sub]) =>
          `<div style="${st({ border: `${t.borderWidth}px solid ${t.border}`, borderRadius: t.radiusLg, padding: 12 })}">
            <div style="${txt(t, t.mutedForeground, "textXs", 500, { textTransform: "uppercase", letterSpacing: ".06em" })}">${k}</div>
            <div style="${txt(t, t.foreground, "textLg", 600)}">${v}</div><div style="${txt(t, t.mutedForeground, "textXs")}">${sub}</div></div>`).join("")}</div>
        <div style="display:flex;flex-direction:column;gap:6px">${label(t, "Disk", "61%")}${R(t, "progress", null, { value: 0.61 })}</div>`,
        { title: "System", desc: "CPU over the last minute.", extra: {} });
    },

    controlCenter: (t) => {
      const tiles = [["wifi", "Wi-Fi", "Home-5G"], ["bt", "Bluetooth", "Off"], ["night", "Night light", "Until 7:00"], ["dnd", "Do not disturb", "Off"]];
      const ic = { wifi: "wifi", bt: "bluetooth", night: "moon", dnd: "bell" };
      const tile = ([k, name, sub]) => {
        const on = s.cc[k];
        return `<button type="button" class="qh" role="switch" aria-checked="${on}" data-act="cc.${k}:!" style="${st({
          "--bg": on ? t.primary : t.muted, "--hov": on ? alpha(t.primary, 0.9) : t.accent,
          "--ink": on ? t.primaryForeground : t.foreground, "--hink": on ? t.primaryForeground : t.accentForeground,
          justifyContent: "flex-start", gap: 10, padding: "10px 12px", minHeight: Math.max(52, t.minTarget), borderRadius: t.radiusLg, border: 0, textAlign: "left", whiteSpace: "normal",
          transition: `background-color ${t.durationFast}ms ${t.easing}`,
        })}">${icon(ic[k], 18, "currentColor")}<span style="display:flex;flex-direction:column;min-width:0">
          <span style="${txt(t, "currentColor", "textSm", t.fontWeight)}">${name}</span>
          <span style="${txt(t, "currentColor", "textXs", 400, { opacity: 0.7 })}">${on && k !== "bt" && k !== "dnd" ? sub : on ? "On" : "Off"}</span></span></button>`;
      };
      const sl = (ic2, id) => `<div style="${row(10, { flexWrap: "nowrap" })}">${icon(ic2, 18, t.mutedForeground)}<div style="flex:1;min-width:0">${R(t, "slider", id)}</div></div>`;
      return card(t, `
        <div style="${between}"><div style="${row(10)}">${R(t, "avatar", null, { fallback: "WS", size: 36 })}<div><div style="${txt(t, t.foreground, "textSm", 600)}">workstation</div><div style="${txt(t, t.mutedForeground, "textXs")}">up 3 h 12 min</div></div></div>
          ${R(t, "badge", null, { text: "86%", variant: "secondary" })}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${tiles.map(tile).join("")}</div>
        ${sl("volume", "vol")}${sl("sun", "ccBright")}`, { gap: 14 });
    },

    launcher: (t) => {
      const apps = [["terminal", "Terminal", ["Ctrl", "Alt", "T"]], ["folder", "Files", ["Super", "E"]], ["globe", "Browser"], ["gear", "Settings"]];
      const kb = (k) => `<span style="${st({ fontFamily: t.font, fontSize: t.textXs, color: "currentColor", opacity: 0.65 })}">${k}</span>`;
      return `<div class="block" style="${st({ background: t.popover, border: `${t.borderWidth}px solid ${t.border}`, borderRadius: t.radiusXl, boxShadow: t.elevation(t.shadow) || "none", overflow: "hidden" })}">
        <div style="${st({ display: "flex", alignItems: "center", gap: 10, padding: `0 ${t.controlPadding + 2}px`, height: t.controlHeightLg + 10, borderBottom: `${t.borderWidth}px solid ${t.border}` })}">
          ${icon("search", 16, t.mutedForeground)}<span style="${txt(t, t.mutedForeground)}">Search apps and files…</span></div>
        <div style="${st({ padding: 6 })}"><div style="${txt(t, t.mutedForeground, "textXs", 500, { padding: "6px 8px" })}">Applications</div>
        ${apps.map(([ic, name, keys], i) => {
          const on = i === s.launcher.current;
          return `<button type="button" class="qh" data-act="launcher.current:${i}" style="${st({
            "--bg": on ? t.accent : "transparent", "--hov": t.accent, "--ink": t.popoverForeground, "--hink": t.accentForeground,
            width: "100%", height: t.rowHeight + 6, padding: "0 8px", borderRadius: t.radiusMd, border: 0, justifyContent: "space-between",
          })}"><span style="${row(10)}">${icon(ic, 16, "currentColor")}<span style="${txt(t, "currentColor")}">${name}</span></span>${keys ? `<span style="${row(2)}">${kb(keys.join("+"))}</span>` : ""}</button>`;
        }).join("")}</div></div>`;
    },

    panel: (t0) => {
      const t = tokens(themes[view.theme] || THEMES.neutral, t0.mode, "touch");
      const temp = 40 + Math.round(s.panel.value / 2);
      const on = s.run.on;
      return `<div class="block" style="${st({ padding: "18px 18px 26px", borderRadius: 26, position: "relative",
          background: "linear-gradient(160deg,#3a3f47,#1d2025 60%)", boxShadow: "0 1px 0 rgba(255,255,255,.15) inset, 0 30px 50px -28px rgba(0,0,0,.6)" })}">
        <div style="${st({ background: t.background, borderRadius: 10, padding: 20, display: "flex", flexDirection: "column", gap: 16, boxShadow: "0 0 0 1px rgba(0,0,0,.6)" })}">
          <div style="${between};align-items:flex-start">
            <div><div style="${txt(t, t.mutedForeground)}">Boiler room</div>
              <div style="${txt(t, t.foreground, "text2xl", 600, { fontSize: 52, lineHeight: 1, letterSpacing: "-.03em", marginTop: 4 })}">${temp}<span style="${txt(t, t.mutedForeground, "textXl", 500)}"> °C</span></div></div>
            ${R(t, "badge", null, { text: on ? "Running" : "Stopped", variant: on ? "default" : "destructive" })}</div>
          <div style="display:flex;flex-direction:column;gap:4px">${label(t, "Setpoint", `${temp} °C`)}${R(t, "slider", "panel")}</div>
          ${R(t, "switch", "pump", { text: "Circulation pump" })}
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            ${button({ text: "Stop", variant: "destructive", size: "lg" }, t, 'data-act="run.on:0"').replace('style="--bg', 'style="width:100%;--bg')}
            ${button({ text: on ? "Running" : "Start cycle", size: "lg", variant: "primary" }, t, 'data-act="run.on:1"').replace('style="--bg', 'style="width:100%;--bg')}</div>
        </div>
        <span style="${st({ position: "absolute", left: "50%", bottom: 10, width: 7, height: 7, marginLeft: -3.5, borderRadius: 9, background: on ? "#22c55e" : "#e8a317", boxShadow: `0 0 8px 2px ${on ? "rgba(34,197,94,.5)" : "rgba(232,163,23,.5)"}` })}"></span>
      </div>`;
    },

    menu: (t) => card(t, R(t, "menu"), { title: "Context menu", desc: "Shortcut hints, separators, destructive items.", gap: 14 }),

    media: (t) => {
      const pos = s.mediaPos.value, total = 234, cur = Math.round((pos / 100) * total);
      const tm = (x) => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, "0")}`;
      return card(t, `
        <div style="${row(14, { flexWrap: "nowrap" })}">
          <div style="${st({ width: 64, height: 64, flex: "none", borderRadius: t.radiusLg, background: "linear-gradient(135deg,#6366f1,#ec4899 55%,#f59e0b)" })}"></div>
          <div style="min-width:0"><div style="${txt(t, t.foreground, "textBase", 600)}">Night Drive</div><div style="${txt(t, t.mutedForeground)}">Low Orbit · Signals</div></div></div>
        <div>${R(t, "slider", "mediaPos", { handleSize: 12, trackHeight: 4 })}
          <div style="${between}"><span style="${txt(t, t.mutedForeground, "textXs")}">${tm(cur)}</span><span style="${txt(t, t.mutedForeground, "textXs")}">${tm(total)}</span></div></div>
        <div style="${row(8, { justifyContent: "center" })}">${iconBtn(t, "prev", "mediaPos.value:0")}${iconBtn(t, "play", "media.playing:!", { solid: true, size: t.controlHeightLg + 4 })}${iconBtn(t, "next", "mediaPos.value:0")}</div>`,
        { gap: 12 });
    },

    updates: (t) => {
      const busy = s.updates.installing;
      return card(t, `
        <div style="${row(6)}">${R(t, "badge", null, { text: "3 security", variant: "destructive" })}${R(t, "badge", null, { text: "9 apps", variant: "secondary" })}${R(t, "badge", null, { text: "412 MB", variant: "outline" })}</div>
        ${busy ? `<div style="display:flex;flex-direction:column;gap:6px">${label(t, "Installing…")}${R(t, "progress", null, { indeterminate: true })}</div>` : ""}
        <div style="${row(8, { justifyContent: "flex-end" })}">${button({ text: busy ? "Cancel" : "Later" }, t, busy ? 'data-act="updates.installing:0"' : "")}${
          button({ text: busy ? "Installing" : "Install now", variant: "primary", enabled: !busy }, t, 'data-act="updates.installing:1"')}</div>`,
        { title: "12 updates available", desc: "Restart once they’re done to finish installing." });
    },
  };

  const columns = [["kit", "places", "media"], ["settings", "monitor"], ["controlCenter", "launcher"], ["panel", "menu", "updates"]];
  const host = document.getElementById("blocks");

  function draw() {
    const mode = document.documentElement.dataset.scheme === "light" ? "light" : "dark";
    const t = tokens(themes[view.theme] || THEMES.neutral, mode, view.density);
    host.style.colorScheme = mode;
    host.innerHTML = columns.map((c) => `<div class="col">${c.map((b) => blocks[b](t)).join("")}</div>`).join("");
  }

  // Interaction: data-act="id.prop:value" ("!" flips a bool).
  host.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el || el.disabled) return;
    const [path, v] = el.dataset.act.split(":");
    const [id, k] = path.split(".");
    s[id] = s[id] || {};
    s[id][k] = v === "!" ? !s[id][k] : +v;
    if (k === "currentIndex" && "open" in s[id]) s[id].open = false;
    if (id === "tabs") { s.appSel.open = false; s.scaleSel.open = false; }
    draw();
    host.querySelector(`[data-act="${el.dataset.act}"]`)?.focus({ preventScroll: true });
  });
  host.addEventListener("pointerdown", (e) => {
    const el = e.target.closest("[data-slider]");
    if (!el) return;
    e.preventDefault(); // a drag must not select the page's text
    const key = el.dataset.slider;
    const [id, k] = key.split(".");
    const move = (ev) => {
      const r = host.querySelector(`[data-slider="${key}"]`).getBoundingClientRect();
      s[id][k] = Math.round(Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)) * 100);
      draw();
    };
    move(e);
    const up = () => { removeEventListener("pointermove", move); removeEventListener("pointerup", up); };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
  });
  // Close open selects on outside click.
  document.addEventListener("pointerdown", (e) => {
    if (e.target.closest("[data-act$='open:!']") || e.target.closest("[data-act*='currentIndex']")) return;
    if (s.appSel.open || s.scaleSel.open) { s.appSel.open = s.scaleSel.open = false; draw(); }
  });

  // Preview bar.
  const themeSeg = document.querySelector('[data-target="theme"]');
  themeSeg.innerHTML = Object.entries(themes).map(([k, v]) =>
    `<button type="button" role="radio" aria-checked="${k === view.theme}" data-value="${k}">${esc(k === "custom" ? (v.name || "Custom") : v.name || k)}</button>`).join("");
  document.querySelectorAll(".preview-bar .seg").forEach((seg) => {
    const radios = [...seg.querySelectorAll("[role=radio]")];
    const select = (b) => {
      radios.forEach((x) => { x.setAttribute("aria-checked", String(x === b)); x.tabIndex = x === b ? 0 : -1; });
      view[seg.dataset.target] = b.dataset.value;
      draw();
    };
    radios.forEach((b, i) => {
      b.tabIndex = b.getAttribute("aria-checked") === "true" ? 0 : -1;
      b.addEventListener("click", () => select(b));
      b.addEventListener("keydown", (e) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        const n = radios[(i + step + radios.length) % radios.length];
        n.focus(); select(n);
      });
    });
  });

  document.querySelector("[data-count]").textContent = Object.keys(window.QMLCN_REGISTRY.components).length;
  window.addEventListener("schemechange", draw);
  draw();
})();
