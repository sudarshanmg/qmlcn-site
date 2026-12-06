// The web mirror of registry/ui/Theme.qml: the same tokens, computed the same
// way, so a preview here matches what Qt draws.
(() => {
  const FALLBACK = {
    "dark": {
      "background": "#0e0e10",
      "foreground": "#ededef",
      "card": "#151517",
      "cardForeground": "#ededef",
      "popover": "#1a1a1d",
      "popoverForeground": "#ededef",
      "primary": "#6366f1",
      "primaryForeground": "#ffffff",
      "secondary": "#1f1f23",
      "secondaryForeground": "#ededef",
      "muted": "#1b1b1f",
      "mutedForeground": "#8b8b94",
      "accent": "#26262b",
      "accentForeground": "#ededef",
      "destructive": "#e5484d",
      "destructiveForeground": "#ffffff",
      "border": "#ffffff10",
      "input": "#ffffff17",
      "ring": "#6366f1"
    },
    "light": {
      "background": "#fafafb",
      "foreground": "#18181b",
      "card": "#ffffff",
      "cardForeground": "#18181b",
      "popover": "#ffffff",
      "popoverForeground": "#18181b",
      "primary": "#5558e6",
      "primaryForeground": "#ffffff",
      "secondary": "#ffffff",
      "secondaryForeground": "#18181b",
      "muted": "#f2f2f4",
      "mutedForeground": "#6f6f78",
      "accent": "#f0f0f2",
      "accentForeground": "#18181b",
      "destructive": "#dc3e42",
      "destructiveForeground": "#ffffff",
      "border": "#00000012",
      "input": "#0000001c",
      "ring": "#5558e6"
    }
  };
  const COLOR_KEYS = Object.keys(FALLBACK.dark);

  const DENSITIES = {
    compact: { sm: 24, md: 28, lg: 32, row: 24, padX: 8, indicator: 14, target: 0, text: 1 },
    default: { sm: 28, md: 32, lg: 36, row: 28, padX: 12, indicator: 16, target: 0, text: 1 },
    touch: { sm: 40, md: 44, lg: 52, row: 44, padX: 16, indicator: 22, target: 44, text: 1.15 },
  };

  const WEIGHTS = { normal: 400, medium: 500, semibold: 600, bold: 700 };
  const EASINGS = {
    linear: "linear",
    outQuad: "cubic-bezier(.25,.46,.45,.94)",
    outCubic: "cubic-bezier(.215,.61,.355,1)",
    outQuint: "cubic-bezier(.23,1,.32,1)",
    outBack: "cubic-bezier(.175,.885,.32,1.275)",
    inOutQuad: "cubic-bezier(.455,.03,.515,.955)",
    inOutCubic: "cubic-bezier(.645,.045,.355,1)",
  };

  // Any CSS-ish color the themes or the user write -> [r, g, b, a].
  function parse(c) {
    if (c == null) return [0, 0, 0, 0];
    c = String(c).trim().toLowerCase();
    if (c === "transparent") return [0, 0, 0, 0];
    if (c === "black") return [0, 0, 0, 1];
    if (c === "white") return [255, 255, 255, 1];
    let m = c.match(/^rgba?\(([^)]+)\)$/);
    if (m) {
      const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
      return [p[0], p[1], p[2], p[3] ?? 1];
    }
    let h = c.replace("#", "");
    if (h.length === 3 || h.length === 4) h = [...h].map((x) => x + x).join("");
    const n = (i) => parseInt(h.slice(i, i + 2), 16);
    if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/.test(h)) return [0, 0, 0, 1];
    return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
  }
  const rgba = ([r, g, b, a]) => `rgba(${r}, ${g}, ${b}, ${+a.toFixed(3)})`;
  // Theme.alpha(): a color at a further opacity.
  function alpha(c, a) { const p = parse(c); p[3] *= a; return rgba(p); }
  // A valid color string? (for the playground's text fields)
  function isColor(c) {
    return /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(String(c).trim()) || /^(transparent|black|white)$/i.test(c);
  }
  // CSS #rrggbbaa -> QML #aarrggbb, for generated code.
  function qmlColor(c) {
    c = String(c).trim();
    return /^#[0-9a-f]{8}$/i.test(c) ? "#" + c.slice(7) + c.slice(1, 7) : c;
  }
  // #rrggbb(aa) without alpha, for <input type=color>.
  function hex6(c) {
    const [r, g, b] = parse(c);
    return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
  }

  function tint(c, over, a) {
    const b = parse(c), o = parse(over);
    const mix = (i) => Math.round(b[i] + (o[i] - b[i]) * a);
    // Over a transparent base Qt keeps the base's alpha; so do we.
    return rgba([mix(0), mix(1), mix(2), b[3]]);
  }

  function num(v, d) { return typeof v === "number" ? v : d; }

  // theme: a theme object (themes/*.json shape). Returns every Theme.* token.
  function tokens(theme, mode, density) {
    const dark = mode !== "light";
    const scheme = Object.assign({}, FALLBACK[dark ? "dark" : "light"], theme[dark ? "dark" : "light"] || {});
    const d = DENSITIES[density] || DENSITIES.default;
    const base = 14 * d.text;
    const radius = num(theme.radius, 10);
    const shadow = Object.assign({ enabled: true, blur: 0.8, offsetY: 8, opacity: 0.35, color: "#000000" }, theme.shadow || {});
    const motion = Object.assign({ scale: 1, easing: "outCubic" }, theme.motion || {});
    const t = {
      dark, mode: dark ? "dark" : "light", density,
      radius, radiusSm: Math.max(0, radius - 4), radiusMd: Math.max(0, radius - 2),
      radiusLg: radius, radiusXl: radius + 4, radiusFull: 9999,
      borderWidth: num(theme.borderWidth, 1),
      focusRingWidth: num(theme.focusRingWidth, 3),
      bevel: num(theme.bevel, 1),
      surfaceOpacity: num(theme.surfaceOpacity, 1),
      shadow: shadow.enabled === true, shadowBlur: shadow.blur, shadowOffsetY: shadow.offsetY,
      shadowOpacity: shadow.opacity, shadowColor: shadow.color,
      fontWeight: WEIGHTS[theme.fontWeight] || 400,
      controlWeight: WEIGHTS[theme.fontWeight] || 500,
      font: theme.font && theme.font.sans ? `'${theme.font.sans}', system-ui, sans-serif` : "system-ui, sans-serif",
      mono: theme.font && theme.font.mono ? `'${theme.font.mono}', ui-monospace, monospace` : "ui-monospace, monospace",
      textXs: Math.round(base * 0.86), textSm: Math.round(base), textBase: Math.round(base * 1.14),
      textLg: Math.round(base * 1.29), textXl: Math.round(base * 1.43), text2xl: Math.round(base * 1.71),
      controlHeightSm: d.sm, controlHeight: d.md, controlHeightLg: d.lg, rowHeight: d.row,
      controlPadding: d.padX, indicatorSize: d.indicator, minTarget: d.target,
      durationFast: Math.round(120 * motion.scale), duration: Math.round(180 * motion.scale),
      durationSlow: Math.round(280 * motion.scale), easing: EASINGS[motion.easing] || EASINGS.outCubic,
    };
    for (const k of COLOR_KEYS) t[k] = scheme[k];
    t.surface = (c) => alpha(c, t.surfaceOpacity);
    // Qt.tint(): an overlay color composited onto a base.
    t.tint = (c, over, a) => tint(c, over, a);
    t.field = dark ? tint(scheme.background, "#000000", 0.3) : "#ffffff";
    t.track = alpha(scheme.foreground, dark ? 0.12 : 0.1);
    // Theme.tint(c, k): a soft tint for selected rows, toggles and badges.
    t.soft = (c, k = 0.16) => alpha(c, k * (dark ? 1.25 : 1));
    // Face.qml: fill with an optional sheen (light from above).
    t.face = (c, sheen = 0) => sheen > 0 && t.bevel > 0
      ? `linear-gradient(${tint(c, "#ffffff", sheen * t.bevel)}, ${c})` : c;
    // Face.qml's top-edge highlight and hairline shadow, as box-shadows.
    t.faceShadow = (sheen = 0) => t.bevel > 0
      ? `inset 0 1px 0 ${alpha("#ffffff", Math.min(1, (sheen * 1.6 + (dark ? 0.05 : 0)) * t.bevel))}, 0 1px 0 ${alpha("#000000", (dark ? 0.4 : 0.07) * t.bevel)}`
      : "none";
    // The Elevation layer, as a CSS box-shadow (MultiEffect's blur 1.0 is 32px).
    t.elevation = (on) => on
      ? `0 ${t.shadowOffsetY}px ${Math.round(t.shadowBlur * 32)}px ${alpha(t.shadowColor, t.shadowOpacity)}`
      : "none";
    return t;
  }

  window.QMLCN = { FALLBACK, COLOR_KEYS, DENSITIES, WEIGHTS, EASINGS, tokens, alpha, tint, parse, isColor, qmlColor, hex6 };
})();
