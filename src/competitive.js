/**
 * competitive.js — Competitive positioning analysis
 *
 * Extracts direction from multiple sites and generates a positioning
 * map showing how a product differentiates from competitors.
 *
 * Usage: directionmd https://you.com --compare https://comp1.com --compare https://comp2.com
 *
 * For educational and experimental purposes only.
 */

import { extractPatterns } from "./extractor.js";
import { runInference } from "./inference.js";

/**
 * Compare a product against competitors
 */
export async function analyzeCompetitive(primaryUrl, competitorUrls, options = {}) {
  const log = options.onProgress || (() => {});

  // Extract primary
  log(`Extracting primary: ${primaryUrl}...`);
  const primaryData = await extractPatterns(primaryUrl, { wait: options.wait || 3000, onProgress: (m) => log(`  ${m}`) });
  const primaryInf = runInference(primaryData);

  // Extract competitors
  const competitors = [];
  for (const url of competitorUrls) {
    log(`Extracting competitor: ${url}...`);
    try {
      const data = await extractPatterns(url, { wait: options.wait || 3000, onProgress: (m) => log(`  ${m}`) });
      const inf = runInference(data);
      const name = data.identity.ogSiteName || data.identity.title?.split(/[|\-–—]/)[0]?.trim() || new URL(url).hostname;
      competitors.push({ url, name: esc(name), data, inf });
    } catch (e) {
      log(`  Failed: ${e.message.slice(0, 80)}`);
      competitors.push({ url, name: new URL(url).hostname, data: null, inf: null, error: e.message });
    }
  }

  const primaryName = esc(primaryData.identity.ogSiteName || primaryData.identity.title?.split(/[|\-–—]/)[0]?.trim() || new URL(primaryUrl).hostname);

  return generatePositioningReport(primaryName, primaryInf, primaryData, competitors);
}

function generatePositioningReport(name, inf, data, competitors) {
  const report = { positioning: [], differentiators: [], warnings: [], matrix: {} };

  // Build comparison matrix
  const dimensions = [
    { key: "color", label: "Color approach", extract: i => i?.color?.philosophy?.approach || "unknown" },
    { key: "mood", label: "Color mood", extract: i => i?.color?.philosophy?.mood || "unknown" },
    { key: "typeSystem", label: "Type system", extract: i => i?.typography?.philosophy?.system || "unknown" },
    { key: "typeFeel", label: "Type feel", extract: i => i?.typography?.philosophy?.personality || "unknown" },
    { key: "whitespace", label: "Whitespace", extract: i => i?.spacing?.philosophy?.whitespace || "unknown" },
    { key: "density", label: "Density", extract: i => i?.spacing?.philosophy?.density || "unknown" },
    { key: "motion", label: "Motion", extract: i => i?.motion?.philosophy?.approach || "unknown" },
    { key: "voice", label: "Voice", extract: i => i?.voice?.philosophy?.personality || "unknown" },
    { key: "formality", label: "Formality", extract: i => i?.voice?.philosophy?.formality || "unknown" },
    { key: "perspective", label: "Perspective", extract: i => i?.voice?.philosophy?.perspective || "unknown" },
    { key: "elevation", label: "Elevation", extract: i => i?.component?.philosophy?.elevation || "unknown" },
    { key: "shape", label: "Shape", extract: i => i?.component?.philosophy?.style || "unknown" },
    { key: "archetype", label: "Archetype", extract: i => i?.archetype?.primary?.name || "unknown" },
    { key: "a11y", label: "Accessibility", extract: i => i?.a11y?.philosophy?.stance || "unknown" },
    { key: "responsive", label: "Responsive", extract: i => i?.responsive?.philosophy?.strategy || "unknown" },
  ];

  // Build matrix
  for (const dim of dimensions) {
    report.matrix[dim.key] = {
      label: dim.label,
      primary: dim.extract(inf),
      competitors: competitors.map(c => ({ name: c.name, value: dim.extract(c.inf) })),
    };
  }

  // Find differentiators (where primary differs from ALL competitors)
  for (const dim of dimensions) {
    const primaryVal = dim.extract(inf);
    const compVals = competitors.filter(c => c.inf).map(c => dim.extract(c.inf));
    if (compVals.length > 0 && compVals.every(v => v !== primaryVal && v !== "unknown") && primaryVal !== "unknown") {
      report.differentiators.push({
        dimension: dim.label,
        yours: primaryVal,
        theirs: [...new Set(compVals)].join(", "),
        advice: `Your ${dim.label.toLowerCase()} (${primaryVal}) is unique in this space. This is a differentiator. Protect it.`,
      });
    }
  }

  // Find convergences (where you match competitors — potential red flag)
  for (const dim of dimensions) {
    const primaryVal = dim.extract(inf);
    const matching = competitors.filter(c => c.inf && dim.extract(c.inf) === primaryVal).map(c => c.name);
    if (matching.length === competitors.filter(c => c.inf).length && matching.length > 0 && primaryVal !== "unknown") {
      report.warnings.push(`${dim.label}: all products use "${primaryVal}". No differentiation here.`);
    }
  }

  // Generate positioning statements
  const yourArchetype = inf.archetype?.primary?.name || "unknown";
  const compArchetypes = competitors.filter(c => c.inf).map(c => ({ name: c.name, archetype: c.inf.archetype?.primary?.name || "unknown" }));

  if (compArchetypes.some(c => c.archetype === yourArchetype)) {
    const sameArch = compArchetypes.filter(c => c.archetype === yourArchetype).map(c => c.name);
    report.positioning.push(`You share the ${yourArchetype} archetype with ${sameArch.join(", ")}. Differentiate through execution (visual language, voice, interaction quality) rather than personality.`);
  } else {
    report.positioning.push(`Your ${yourArchetype} archetype is unique in this competitive set. This gives you a distinct personality position.`);
  }

  // Visual quadrant positioning
  const yourColor = inf.color?.philosophy?.approach || "";
  const yourSpace = inf.spacing?.philosophy?.whitespace || "";
  const yourVoice = inf.voice?.philosophy?.formality || "";

  if (yourColor && yourSpace && yourVoice) {
    report.positioning.push(`${name} occupies the "${yourColor} color + ${yourSpace} whitespace + ${yourVoice} voice" position. This combination defines your visual identity. Don't move toward a competitor's quadrant.`);
  }

  return report;
}

export function formatCompetitiveMd(report, primaryName) {
  const lines = ["## Competitive Positioning", ""];

  if (report.positioning.length > 0) {
    lines.push("### Position");
    lines.push("");
    for (const p of report.positioning) { lines.push(p); lines.push(""); }
  }

  if (report.differentiators.length > 0) {
    lines.push("### Differentiators");
    lines.push("");
    for (const d of report.differentiators) {
      lines.push(`**${d.dimension}:** Yours is ${d.yours}, competitors use ${d.theirs}. ${d.advice}`);
      lines.push("");
    }
  }

  if (report.warnings.length > 0) {
    lines.push("### Convergence Warnings");
    lines.push("");
    for (const w of report.warnings) lines.push(`- ${w}`);
    lines.push("");
  }

  // Matrix
  lines.push("### Comparison Matrix");
  lines.push("");
  const compNames = Object.values(report.matrix)[0]?.competitors?.map(c => c.name) || [];
  lines.push(`| Dimension | ${esc(primaryName)} | ${compNames.map(n => esc(n)).join(" | ")} |`);
  lines.push(`|-----------|${"-".repeat(esc(primaryName).length + 2)}|${compNames.map(n => "-".repeat(esc(n).length + 2)).join("|")}|`);
  for (const [, dim] of Object.entries(report.matrix)) {
    lines.push(`| ${dim.label} | **${dim.primary}** | ${dim.competitors.map(c => c.value).join(" | ")} |`);
  }
  lines.push("");

  return lines.join("\n");
}

function esc(s) { return typeof s === "string" ? s.replace(/<[^>]*>/g, "").replace(/[|]/g, "\\|").slice(0, 60) : ""; }
