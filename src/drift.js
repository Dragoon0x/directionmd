/**
 * drift.js — Design drift monitoring
 *
 * Compares a current extraction against a saved baseline DIRECTION.json.
 * Reports violations: new colors, broken grid, heading case changes, etc.
 *
 * Usage:
 *   directionmd https://example.com --baseline ./baseline.json
 *   directionmd https://example.com --save-baseline ./baseline.json
 *
 * For educational and experimental purposes only.
 */

import { readFileSync, writeFileSync } from "fs";

/**
 * Save current extraction data as a baseline
 */
export function saveBaseline(data, inf, path) {
  const baseline = {
    version: 1,
    createdAt: new Date().toISOString(),
    url: data.url,
    colors: {
      text: Object.keys(data.colorPatterns.textColors || {}),
      bg: Object.keys(data.colorPatterns.bgColors || {}),
      interactive: Object.keys(data.colorPatterns.colorOnInteractive || {}),
    },
    typography: {
      fonts: [...new Set([
        ...Object.keys(data.typographyPatterns.fontsByRole?.heading || {}),
        ...Object.keys(data.typographyPatterns.fontsByRole?.body || {}),
      ])],
      headingCase: inf.typography?.philosophy?.hierarchy || "unknown",
      bodySize: data.typographyPatterns.bodyTextMetrics?.avgSize || 0,
    },
    spacing: {
      gridBase: data.spacingPatterns.gridBase,
      gridAdherence: data.spacingPatterns.gridAdherence,
      whitespaceRatio: data.spacingPatterns.whitespaceRatio,
    },
    motion: {
      philosophy: data.motionPatterns.motionPhilosophy,
      reducedMotion: data.motionPatterns.reducedMotionSupport,
    },
    a11y: {
      contrastIssues: data.a11yPatterns.contrastIssues,
      missingAlt: data.a11yPatterns.missingAlt,
      focusVisible: data.a11yPatterns.focusVisible,
      skipLink: data.a11yPatterns.skipLink,
      headingOrderCorrect: data.a11yPatterns.headingOrderCorrect,
    },
    voice: {
      formality: inf.voice?.philosophy?.formality || "unknown",
      perspective: inf.voice?.philosophy?.perspective || "unknown",
    },
    component: {
      elevationLevels: data.componentPatterns.elevationLevels,
      style: inf.component?.philosophy?.style || "unknown",
    },
  };

  writeFileSync(path, JSON.stringify(baseline, null, 2), "utf-8");
  return baseline;
}

/**
 * Load a baseline from disk
 */
export function loadBaseline(path) {
  try {
    const raw = readFileSync(path, "utf-8");
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

/**
 * Compare current extraction against baseline
 * Returns array of violations
 */
export function detectDrift(current, currentInf, baseline) {
  if (!baseline) return { violations: [], warnings: [], score: 100 };

  const violations = [];
  const warnings = [];
  let score = 100;

  // ── Color drift ────────────────────────────────────────────
  const currentTextColors = Object.keys(current.colorPatterns.textColors || {});
  const newColors = currentTextColors.filter(c => !baseline.colors.text.includes(c) && (current.colorPatterns.textColors[c] || 0) > 5);
  if (newColors.length > 0) {
    violations.push({ severity: "warning", category: "color", message: `${newColors.length} new text color(s) introduced: ${newColors.slice(0, 5).join(", ")}. These don't exist in the baseline palette.` });
    score -= newColors.length * 3;
  }

  const currentBgColors = Object.keys(current.colorPatterns.bgColors || {});
  const newBgColors = currentBgColors.filter(c => !baseline.colors.bg.includes(c) && (current.colorPatterns.bgColors[c] || 0) > 5);
  if (newBgColors.length > 0) {
    violations.push({ severity: "warning", category: "color", message: `${newBgColors.length} new background color(s): ${newBgColors.slice(0, 5).join(", ")}. Verify these are intentional.` });
    score -= newBgColors.length * 3;
  }

  const removedInteractive = (baseline.colors.interactive || []).filter(c => !Object.keys(current.colorPatterns.colorOnInteractive || {}).includes(c));
  if (removedInteractive.length > 0) {
    violations.push({ severity: "error", category: "color", message: `Interactive color(s) removed: ${removedInteractive.join(", ")}. This may break the action color system.` });
    score -= 10;
  }

  // ── Typography drift ───────────────────────────────────────
  const currentFonts = [...new Set([
    ...Object.keys(current.typographyPatterns.fontsByRole?.heading || {}),
    ...Object.keys(current.typographyPatterns.fontsByRole?.body || {}),
  ])];
  const newFonts = currentFonts.filter(f => !(baseline.typography.fonts || []).includes(f));
  if (newFonts.length > 0) {
    violations.push({ severity: "error", category: "typography", message: `New font(s) introduced: ${newFonts.join(", ")}. The baseline uses ${baseline.typography.fonts.join(", ")}. Adding fonts breaks typographic consistency.` });
    score -= newFonts.length * 8;
  }

  const bodySizeDiff = Math.abs((current.typographyPatterns.bodyTextMetrics?.avgSize || 0) - (baseline.typography.bodySize || 0));
  if (bodySizeDiff > 2) {
    warnings.push({ severity: "warning", category: "typography", message: `Body text size changed: ${baseline.typography.bodySize}px → ${current.typographyPatterns.bodyTextMetrics?.avgSize}px. This affects readability.` });
    score -= 5;
  }

  // ── Spacing drift ──────────────────────────────────────────
  if (baseline.spacing.gridBase && current.spacingPatterns.gridBase) {
    if (current.spacingPatterns.gridBase !== baseline.spacing.gridBase) {
      violations.push({ severity: "error", category: "spacing", message: `Grid base changed: ${baseline.spacing.gridBase}px → ${current.spacingPatterns.gridBase}px. This breaks the entire spacing system.` });
      score -= 15;
    }
    const adherenceDrop = (baseline.spacing.gridAdherence || 0) - (current.spacingPatterns.gridAdherence || 0);
    if (adherenceDrop > 10) {
      violations.push({ severity: "warning", category: "spacing", message: `Grid adherence dropped: ${baseline.spacing.gridAdherence}% → ${current.spacingPatterns.gridAdherence}%. Spacing values are drifting from the ${baseline.spacing.gridBase}px grid.` });
      score -= Math.round(adherenceDrop / 2);
    }
  }

  // ── Motion drift ───────────────────────────────────────────
  if (baseline.motion.philosophy !== current.motionPatterns.motionPhilosophy && baseline.motion.philosophy !== "unknown") {
    warnings.push({ severity: "warning", category: "motion", message: `Motion philosophy changed: ${baseline.motion.philosophy} → ${current.motionPatterns.motionPhilosophy}. This may be intentional, but verify.` });
    score -= 5;
  }
  if (baseline.motion.reducedMotion && !current.motionPatterns.reducedMotionSupport) {
    violations.push({ severity: "error", category: "a11y", message: "prefers-reduced-motion support was removed. This is an accessibility regression." });
    score -= 10;
  }

  // ── Accessibility drift ────────────────────────────────────
  const contrastIncrease = (current.a11yPatterns.contrastIssues || 0) - (baseline.a11y.contrastIssues || 0);
  if (contrastIncrease > 0) {
    violations.push({ severity: "error", category: "a11y", message: `${contrastIncrease} new contrast issue(s). Contrast was ${baseline.a11y.contrastIssues}, now ${current.a11yPatterns.contrastIssues}.` });
    score -= contrastIncrease * 5;
  }

  const altIncrease = (current.a11yPatterns.missingAlt || 0) - (baseline.a11y.missingAlt || 0);
  if (altIncrease > 0) {
    violations.push({ severity: "warning", category: "a11y", message: `${altIncrease} new image(s) without alt text.` });
    score -= altIncrease * 3;
  }

  if (baseline.a11y.focusVisible && !current.a11yPatterns.focusVisible) {
    violations.push({ severity: "error", category: "a11y", message: "Focus styles were removed. This is an accessibility regression." });
    score -= 10;
  }
  if (baseline.a11y.skipLink && !current.a11yPatterns.skipLink) {
    violations.push({ severity: "error", category: "a11y", message: "Skip link was removed. This is an accessibility regression." });
    score -= 5;
  }

  // ── Component drift ────────────────────────────────────────
  const elevationDiff = Math.abs((current.componentPatterns.elevationLevels || 0) - (baseline.component.elevationLevels || 0));
  if (elevationDiff > 2) {
    warnings.push({ severity: "warning", category: "component", message: `Elevation levels changed: ${baseline.component.elevationLevels} → ${current.componentPatterns.elevationLevels}. This may indicate shadow inconsistency.` });
    score -= 3;
  }

  score = Math.max(0, Math.min(100, score));

  return { violations, warnings, score };
}

export function formatDriftMd(drift, baselinePath) {
  const lines = ["## Design Drift Report", ""];
  lines.push(`**Baseline:** ${esc(baselinePath)}`);
  lines.push(`**Consistency score:** ${drift.score}/100`);
  lines.push("");

  if (drift.violations.length === 0 && drift.warnings.length === 0) {
    lines.push("No drift detected. The design is consistent with the baseline.");
    return lines.join("\n");
  }

  if (drift.violations.length > 0) {
    lines.push("### Violations");
    lines.push("");
    for (const v of drift.violations) {
      lines.push(`- **[${v.severity.toUpperCase()}]** [${v.category}] ${v.message}`);
    }
    lines.push("");
  }

  if (drift.warnings.length > 0) {
    lines.push("### Warnings");
    lines.push("");
    for (const w of drift.warnings) {
      lines.push(`- **[${w.severity.toUpperCase()}]** [${w.category}] ${w.message}`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

function esc(s) { return typeof s === "string" ? s.replace(/<[^>]*>/g, "") : ""; }
