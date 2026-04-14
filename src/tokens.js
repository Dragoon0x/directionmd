/**
 * tokens.js — Design token extraction with semantic naming
 *
 * Analyzes extracted patterns and generates semantically named
 * design tokens. Outputs as CSS custom properties, Tailwind config,
 * and Style Dictionary format.
 *
 * For educational and experimental purposes only.
 */

/**
 * Generate semantic tokens from extracted data
 */
export function extractTokens(data) {
  const colors = tokenizeColors(data.colorPatterns);
  const typography = tokenizeTypography(data.typographyPatterns);
  const spacing = tokenizeSpacing(data.spacingPatterns);
  const radii = tokenizeRadii(data.componentPatterns);
  const shadows = tokenizeShadows(data.componentPatterns);
  const motion = tokenizeMotion(data.motionPatterns);
  const breakpoints = tokenizeBreakpoints(data.responsivePatterns);

  return {
    colors,
    typography,
    spacing,
    radii,
    shadows,
    motion,
    breakpoints,
    // Export formats
    css: generateCSS({ colors, typography, spacing, radii, shadows, motion, breakpoints }),
    tailwind: generateTailwind({ colors, typography, spacing, radii, shadows, motion, breakpoints }),
    styleDictionary: generateStyleDictionary({ colors, typography, spacing, radii, shadows, motion, breakpoints }),
    markdown: generateTokenMarkdown({ colors, typography, spacing, radii, shadows, motion, breakpoints }),
  };
}

// ═══════════════════════════════════════════════════════════════
// Color tokenization
// ═══════════════════════════════════════════════════════════════

function tokenizeColors(cp) {
  const tokens = {};

  // Merge all color sources with context
  const allColors = {};
  for (const [hex, count] of Object.entries(cp.textColors || {})) {
    if (!hex?.startsWith("#")) continue;
    if (!allColors[hex]) allColors[hex] = { hex, count: 0, contexts: [] };
    allColors[hex].count += count;
    allColors[hex].contexts.push("text");
  }
  for (const [hex, count] of Object.entries(cp.bgColors || {})) {
    if (!hex?.startsWith("#")) continue;
    if (!allColors[hex]) allColors[hex] = { hex, count: 0, contexts: [] };
    allColors[hex].count += count;
    allColors[hex].contexts.push("background");
  }

  // Classify each color
  const sorted = Object.values(allColors).sort((a, b) => b.count - a.count);
  const classified = sorted.map(c => ({
    ...c,
    hsl: hexToHsl(c.hex),
    role: classifyColorRole(c, cp),
  }));

  // Assign semantic names
  let bgIdx = 0, textIdx = 0, accentIdx = 0, surfaceIdx = 0, borderIdx = 0;

  for (const c of classified.slice(0, 20)) {
    switch (c.role) {
      case "background":
        tokens[bgIdx === 0 ? "color-bg" : `color-bg-${bgIdx}`] = c.hex;
        bgIdx++;
        break;
      case "surface":
        tokens[surfaceIdx === 0 ? "color-surface" : `color-surface-${surfaceIdx}`] = c.hex;
        surfaceIdx++;
        break;
      case "text-primary":
        tokens["color-text"] = c.hex;
        textIdx++;
        break;
      case "text-secondary":
        tokens[textIdx <= 1 ? "color-text-secondary" : `color-text-${textIdx}`] = c.hex;
        textIdx++;
        break;
      case "accent":
        tokens[accentIdx === 0 ? "color-action" : `color-action-${accentIdx}`] = c.hex;
        accentIdx++;
        break;
      case "border":
        tokens[borderIdx === 0 ? "color-border" : `color-border-${borderIdx}`] = c.hex;
        borderIdx++;
        break;
      default:
        tokens[`color-neutral-${Object.keys(tokens).filter(k => k.startsWith("color-neutral")).length}`] = c.hex;
    }
  }

  return tokens;
}

function classifyColorRole(c, cp) {
  const hsl = hexToHsl(c.hex);
  if (!hsl) return "unknown";

  // Check if used as interactive color
  if (cp.colorOnInteractive?.[c.hex]) return "accent";

  // Check by lightness
  if (hsl.l > 97) return "background";
  if (hsl.l > 90) return "surface";
  if (hsl.l < 8) return "text-primary";
  if (hsl.l < 25) return "text-secondary";

  // Check if primarily used as border
  const borderCount = cp.borderColors?.[c.hex] || 0;
  const textCount = cp.textColors?.[c.hex] || 0;
  const bgCount = cp.bgColors?.[c.hex] || 0;
  if (borderCount > textCount && borderCount > bgCount) return "border";

  // Check saturation for accent
  if (hsl.s > 50 && hsl.l > 30 && hsl.l < 70) return "accent";

  // Default by context
  if (bgCount > textCount * 2) return "surface";
  if (textCount > bgCount * 2) return "text-secondary";

  return "neutral";
}

// ═══════════════════════════════════════════════════════════════
// Typography tokenization
// ═══════════════════════════════════════════════════════════════

function tokenizeTypography(tp) {
  const tokens = {};

  // Font families
  const headingFont = Object.entries(tp.fontsByRole?.heading || {}).sort((a, b) => b[1] - a[1])[0]?.[0];
  const bodyFont = Object.entries(tp.fontsByRole?.body || {}).sort((a, b) => b[1] - a[1])[0]?.[0];
  const codeFont = Object.entries(tp.fontsByRole?.code || {}).sort((a, b) => b[1] - a[1])[0]?.[0];

  if (headingFont) tokens["font-display"] = headingFont;
  if (bodyFont) tokens["font-body"] = bodyFont;
  if (codeFont) tokens["font-mono"] = codeFont;

  // Type scale from heading progression
  const scale = ["text-display", "text-title", "text-heading", "text-subheading", "text-body-lg", "text-body"];
  for (let i = 0; i < (tp.headingProgression || []).length && i < scale.length; i++) {
    const h = tp.headingProgression[i];
    tokens[scale[i]] = `${h.size}px`;
    tokens[`${scale[i]}-weight`] = h.weight;
  }

  // Body metrics
  if (tp.bodyTextMetrics?.avgSize > 0) {
    tokens["text-body"] = tokens["text-body"] || `${tp.bodyTextMetrics.avgSize}px`;
  }

  // Weights
  const weights = Object.entries(tp.weightDistribution || {}).sort((a, b) => b[1] - a[1]);
  const weightNames = ["font-normal", "font-medium", "font-semibold", "font-bold"];
  const weightValues = weights.map(([w]) => w).sort((a, b) => parseInt(a) - parseInt(b));
  for (let i = 0; i < weightValues.length && i < weightNames.length; i++) {
    tokens[weightNames[i]] = weightValues[i];
  }

  return tokens;
}

// ═══════════════════════════════════════════════════════════════
// Spacing tokenization
// ═══════════════════════════════════════════════════════════════

function tokenizeSpacing(sp) {
  const tokens = {};

  // Extract unique pixel values and sort
  const pxValues = Object.entries(sp.values || {})
    .map(([v, count]) => ({ px: parseFloat(v), count }))
    .filter(v => !isNaN(v.px) && v.px > 0 && v.px <= 200)
    .sort((a, b) => a.px - b.px);

  // Deduplicate close values
  const unique = [];
  for (const v of pxValues) {
    if (unique.length === 0 || v.px - unique[unique.length - 1].px > 2) {
      unique.push(v);
    } else {
      unique[unique.length - 1].count += v.count;
    }
  }

  // Assign semantic names
  const names = ["space-px", "space-0.5", "space-1", "space-2", "space-3", "space-4", "space-6", "space-8", "space-10", "space-12", "space-16", "space-20", "space-24"];
  const top = unique.sort((a, b) => b.count - a.count).slice(0, names.length).sort((a, b) => a.px - b.px);

  for (let i = 0; i < top.length; i++) {
    if (i < names.length) tokens[names[i]] = `${top[i].px}px`;
  }

  // Grid base
  if (sp.gridBase) tokens["space-unit"] = `${sp.gridBase}px`;

  return tokens;
}

// ═══════════════════════════════════════════════════════════════
// Radius tokenization
// ═══════════════════════════════════════════════════════════════

function tokenizeRadii(cp) {
  const tokens = {};
  const { small, medium, large, pill } = cp.radiusPattern || {};

  if (small > 0) tokens["radius-sm"] = "4px";
  if (medium > 0) tokens["radius-md"] = "8px";
  if (large > 0) tokens["radius-lg"] = "12px";
  if (pill > 0) tokens["radius-full"] = "9999px";

  // Detect most common for default
  const counts = { sm: small || 0, md: medium || 0, lg: large || 0 };
  const dominant = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  if (dominant) tokens["radius"] = tokens[`radius-${dominant[0]}`] || "8px";

  return tokens;
}

// ═══════════════════════════════════════════════════════════════
// Shadow tokenization
// ═══════════════════════════════════════════════════════════════

function tokenizeShadows(cp) {
  const tokens = {};

  if (cp.elevationLevels === 0) {
    tokens["shadow-none"] = "none";
    return tokens;
  }

  // Generate standard elevation tokens based on detected levels
  if (cp.elevationLevels >= 1) tokens["shadow-sm"] = "0 1px 2px 0 rgba(0,0,0,0.05)";
  if (cp.elevationLevels >= 2) tokens["shadow-md"] = "0 4px 6px -1px rgba(0,0,0,0.1)";
  if (cp.elevationLevels >= 3) tokens["shadow-lg"] = "0 10px 15px -3px rgba(0,0,0,0.1)";
  if (cp.elevationLevels >= 4) tokens["shadow-xl"] = "0 20px 25px -5px rgba(0,0,0,0.1)";

  return tokens;
}

// ═══════════════════════════════════════════════════════════════
// Motion tokenization
// ═══════════════════════════════════════════════════════════════

function tokenizeMotion(mp) {
  const tokens = {};

  // Durations
  const durations = Object.entries(mp.durations || {}).sort((a, b) => b[1] - a[1]);
  const durNames = ["duration-fast", "duration-normal", "duration-slow"];
  const durSorted = durations.map(([d]) => d).sort((a, b) => parseFloat(a) - parseFloat(b));
  for (let i = 0; i < durSorted.length && i < durNames.length; i++) {
    tokens[durNames[i]] = durSorted[i];
  }

  // Easings
  const easings = Object.entries(mp.easings || {}).sort((a, b) => b[1] - a[1]);
  if (easings[0]) tokens["ease-default"] = easings[0][0];
  if (easings[1]) tokens["ease-secondary"] = easings[1][0];

  return tokens;
}

// ═══════════════════════════════════════════════════════════════
// Breakpoint tokenization
// ═══════════════════════════════════════════════════════════════

function tokenizeBreakpoints(rp) {
  const tokens = {};
  const bps = Object.entries(rp.breakpoints || {}).sort((a, b) => parseInt(a[0]) - parseInt(b[0]));
  const names = ["screen-sm", "screen-md", "screen-lg", "screen-xl", "screen-2xl"];

  for (let i = 0; i < bps.length && i < names.length; i++) {
    tokens[names[i]] = `${bps[i][0]}px`;
  }

  return tokens;
}

// ═══════════════════════════════════════════════════════════════
// Output formats
// ═══════════════════════════════════════════════════════════════

function generateCSS(tokens) {
  const lines = [":root {"];
  for (const [group, map] of Object.entries(tokens)) {
    if (typeof map !== "object" || map === null) continue;
    for (const [name, value] of Object.entries(map)) {
      lines.push(`  --${name}: ${value};`);
    }
  }
  lines.push("}");
  return lines.join("\n");
}

function generateTailwind(tokens) {
  const config = { theme: { extend: {} } };

  // Colors
  if (tokens.colors) {
    config.theme.extend.colors = {};
    for (const [name, value] of Object.entries(tokens.colors)) {
      const key = name.replace("color-", "").replace(/-/g, ".");
      setNestedProp(config.theme.extend.colors, key, value);
    }
  }

  // Spacing
  if (tokens.spacing) {
    config.theme.extend.spacing = {};
    for (const [name, value] of Object.entries(tokens.spacing)) {
      config.theme.extend.spacing[name.replace("space-", "")] = value;
    }
  }

  // Border radius
  if (tokens.radii) {
    config.theme.extend.borderRadius = {};
    for (const [name, value] of Object.entries(tokens.radii)) {
      config.theme.extend.borderRadius[name.replace("radius-", "").replace("radius", "DEFAULT")] = value;
    }
  }

  return `/** @type {import('tailwindcss').Config} */\nexport default ${JSON.stringify(config, null, 2)}`;
}

function generateStyleDictionary(tokens) {
  const sd = {};
  for (const [group, map] of Object.entries(tokens)) {
    if (typeof map !== "object" || map === null) continue;
    sd[group] = {};
    for (const [name, value] of Object.entries(map)) {
      sd[group][name] = { value, type: guessTokenType(group, name) };
    }
  }
  return JSON.stringify(sd, null, 2);
}

function generateTokenMarkdown(tokens) {
  const lines = ["## Design Tokens", ""];
  for (const [group, map] of Object.entries(tokens)) {
    if (typeof map !== "object" || map === null) continue;
    const entries = Object.entries(map);
    if (entries.length === 0) continue;
    lines.push(`### ${group.charAt(0).toUpperCase() + group.slice(1)}`);
    lines.push("");
    lines.push("| Token | Value |");
    lines.push("|-------|-------|");
    for (const [name, value] of entries) {
      lines.push(`| \`--${name}\` | \`${value}\` |`);
    }
    lines.push("");
  }
  return lines.join("\n");
}

// ── Helpers ──────────────────────────────────────────────────

function hexToHsl(hex) {
  if (!hex?.startsWith("#") || hex.length !== 7) return null;
  let r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;
  if (max === min) { h = s = 0; }
  else { const d = max - min; s = l > 0.5 ? d / (2 - max - min) : d / (max + min); switch (max) { case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break; case g: h = ((b - r) / d + 2) / 6; break; case b: h = ((r - g) / d + 4) / 6; break; } }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function guessTokenType(group) {
  if (group === "colors") return "color";
  if (group === "typography") return "dimension";
  if (group === "spacing") return "dimension";
  if (group === "radii") return "dimension";
  if (group === "shadows") return "shadow";
  if (group === "motion") return "duration";
  if (group === "breakpoints") return "dimension";
  return "other";
}

function setNestedProp(obj, path, value) {
  const parts = path.split(".");
  let current = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!current[parts[i]]) current[parts[i]] = {};
    current = current[parts[i]];
  }
  current[parts[parts.length - 1]] = value;
}
