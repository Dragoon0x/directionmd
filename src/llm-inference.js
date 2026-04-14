/**
 * llm-inference.js — LLM-powered creative direction
 *
 * Sends extracted data to Claude API and gets back a nuanced
 * creative brief. Falls back to heuristic inference if no API key.
 *
 * Usage:
 *   ANTHROPIC_API_KEY=sk-... directionmd https://example.com --llm
 *
 * For educational and experimental purposes only.
 */

const API_URL = "https://api.anthropic.com/v1/messages";
const MODEL = "claude-sonnet-4-20250514";

/**
 * Generate a creative brief using Claude API
 */
export async function generateLLMBrief(extractedData, heuristicInferences, apiKey) {
  if (!apiKey) return null;

  const prompt = buildPrompt(extractedData, heuristicInferences);

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 4096,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!response.ok) {
      const err = await response.text().catch(() => "");
      throw new Error(`API ${response.status}: ${err.slice(0, 200)}`);
    }

    const data = await response.json();
    const text = data.content?.find(c => c.type === "text")?.text;

    if (!text || text.length < 100) throw new Error("API returned insufficient content");

    return {
      brief: text,
      model: MODEL,
      tokens: data.usage?.output_tokens || 0,
    };
  } catch (e) {
    return { brief: null, error: e.message };
  }
}

/**
 * Build the prompt that produces the best creative brief
 */
function buildPrompt(data, inf) {
  const name = data.identity?.ogSiteName || data.identity?.title?.split(/[|\-–—]/)[0]?.trim() || "this product";

  // Compress the data into what matters for creative direction
  const colorSummary = summarizeColors(data.colorPatterns);
  const typeSummary = summarizeTypography(data.typographyPatterns);
  const spacingSummary = summarizeSpacing(data.spacingPatterns);
  const motionSummary = summarizeMotion(data.motionPatterns);
  const voiceSummary = summarizeVoice(data.voicePatterns);
  const componentSummary = summarizeComponents(data.componentPatterns);
  const layoutSummary = summarizeLayout(data.layoutPatterns);
  const a11ySummary = summarizeA11y(data.a11yPatterns);

  return `You are a senior creative director writing a creative direction document for "${esc(name)}".

I've extracted design patterns from their live product. Based on these patterns, write a creative direction document that captures the PHILOSOPHY behind their design decisions. Not what things look like — WHY they look that way.

Write in prose. No bullet points. No data tables. Write like a creative director briefing their team. Be specific, opinionated, and prescriptive.

EXTRACTED PATTERNS:

COLORS:
${colorSummary}

TYPOGRAPHY:
${typeSummary}

SPACING:
${spacingSummary}

MOTION:
${motionSummary}

VOICE & CONTENT:
${voiceSummary}

COMPONENTS:
${componentSummary}

LAYOUT:
${layoutSummary}

ACCESSIBILITY:
${a11ySummary}

HEURISTIC ANALYSIS (my engine's initial interpretation — refine, challenge, or expand on these):
- Brand archetype: ${inf.archetype?.primary?.description || "unknown"}
- Color approach: ${inf.color?.philosophy?.approach || "unknown"}, mood: ${inf.color?.philosophy?.mood || "unknown"}
- Type system: ${inf.typography?.philosophy?.system || "unknown"}, feel: ${inf.typography?.philosophy?.personality || "unknown"}
- Spacing: ${inf.spacing?.philosophy?.whitespace || "unknown"} whitespace, ${inf.spacing?.philosophy?.system || "unknown"} system
- Motion: ${inf.motion?.philosophy?.approach || "unknown"}, intent: ${inf.motion?.philosophy?.intent || "unknown"}
- Voice: ${inf.voice?.philosophy?.personality || "unknown"}, ${inf.voice?.philosophy?.formality || "unknown"} register
- Positioning: ${inf.brand?.brand?.positioning || "unknown"}

Write the following sections (use ## headers):

## Brand Essence
Who this brand is at its core. Not what it does, but what it believes. 2-3 sentences.

## Design Philosophy
The overarching principle that governs every visual decision. What does the design prioritize? What does it refuse to do?

## Color Direction
Not hex values. The PHILOSOPHY of how color works. When to use it, when not to, what it communicates.

## Typography Direction
Not font names. How type creates hierarchy, mood, and voice. The relationship between display and body type.

## Spatial Philosophy
How whitespace, density, and rhythm create the experience. What the spacing says about the brand's confidence and values.

## Motion & Interaction
Not durations and easings. When motion is used, why, and what it communicates. The line between functional and decorative.

## Voice Rules
How to write for this brand. Sentence structure, word choice, pronouns, formality. Specific enough that someone could write a new page without seeing an existing one.

## Accessibility Stance
Not a checklist. The philosophy behind accessibility. Is it compliance or conviction? How should new features approach inclusion?

## Creative Guardrails
5-7 "Always" and 5-7 "Never" rules. Ultra-specific. Not "be consistent" — things like "Never use the accent color on more than one element per viewport."

## When Building Something New
A paragraph that a developer or designer reads before starting any new feature. The mental model they should hold.

Keep each section to 3-6 sentences. Total output should be 800-1200 words. Be opinionated. Be specific. Write like a human creative director, not an AI analysis tool.`;
}

// ── Data summarizers ────────────────────────────────────────

function summarizeColors(cp) {
  if (!cp) return "No color data";
  const textTop = Object.entries(cp.textColors || {}).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([h, c]) => `${h} (${c}x)`).join(", ");
  const bgTop = Object.entries(cp.bgColors || {}).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([h, c]) => `${h} (${c}x)`).join(", ");
  const interactive = Object.keys(cp.colorOnInteractive || {}).join(", ") || "none detected";
  const hasGradients = Object.keys(cp.gradients || {}).length > 0;
  return `Text colors: ${textTop || "none"}
Background colors: ${bgTop || "none"}
Interactive element colors: ${interactive}
Monochrome ratio: ${cp.monochromeRatio || 0}% (higher = more neutral palette)
Gradients: ${hasGradients ? "yes" : "no"}
Total unique colors: ${cp.colorVariety || 0}`;
}

function summarizeTypography(tp) {
  if (!tp) return "No typography data";
  const headingFont = Object.entries(tp.fontsByRole?.heading || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || "unknown";
  const bodyFont = Object.entries(tp.fontsByRole?.body || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || "unknown";
  const weights = Object.entries(tp.weightDistribution || {}).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([w]) => w).join(", ");
  const headingCase = tp.casePatterns?.headings?.upper > tp.casePatterns?.headings?.sentence ? "uppercase" : "sentence case";
  return `Heading font: ${esc(headingFont)}, Body font: ${esc(bodyFont)}
Font pairs: ${tp.fontPairCount || 0}
Weights used: ${weights || "unknown"}
Body size: ${tp.bodyTextMetrics?.avgSize || 0}px, line width: ${tp.bodyTextMetrics?.avgWidth || 0}px
Heading case: ${headingCase}
Heading scale: ${(tp.headingProgression || []).map(h => `h${h.level}=${h.size}px`).join(", ") || "unknown"}
Negative letter-spacing on headings: ${(tp.letterSpacingByContext?.headings || []).some(ls => ls.startsWith("-")) ? "yes" : "no"}`;
}

function summarizeSpacing(sp) {
  if (!sp) return "No spacing data";
  return `Grid base: ${sp.gridBase || "none"}px (${sp.gridAdherence || 0}% adherence)
Whitespace ratio: ${sp.whitespaceRatio || 0}% (higher = more whitespace)
Section gaps: ${(sp.sectionGaps || []).slice(0, 3).join(", ")}px
Card padding: avg ${sp.paddingByContext?.cards?.length > 0 ? Math.round(sp.paddingByContext.cards.reduce((a, b) => a + b, 0) / sp.paddingByContext.cards.length) : 0}px
Density: ${sp.densityZones?.spacious > sp.densityZones?.dense ? "spacious" : sp.densityZones?.dense > sp.densityZones?.spacious ? "dense" : "balanced"}`;
}

function summarizeMotion(mp) {
  if (!mp) return "No motion data";
  const topDur = Object.entries(mp.durations || {}).sort((a, b) => b[1] - a[1])[0];
  const topEase = Object.entries(mp.easings || {}).sort((a, b) => b[1] - a[1])[0];
  return `Philosophy: ${mp.motionPhilosophy || "unknown"}
Primary duration: ${topDur ? topDur[0] : "none"}, Primary easing: ${topEase ? esc(topEase[0]) : "none"}
Hover transitions: ${mp.hoverTransitions || 0}, Animated elements: ${mp.animatedCount || 0}
Entrance animations: ${mp.entranceAnimations || 0}, Loop animations: ${mp.loopAnimations || 0}
Reduced-motion support: ${mp.reducedMotionSupport ? "yes" : "no"}`;
}

function summarizeVoice(vp) {
  if (!vp) return "No voice data";
  const avgSentLen = vp.sentenceLengths?.length > 0 ? Math.round(vp.sentenceLengths.reduce((a, b) => a + b, 0) / vp.sentenceLengths.length) : 0;
  return `Sample headings: ${(vp.headings || []).slice(0, 5).map(h => `"${esc(h.text)}"`).join(", ")}
Sample CTAs: ${(vp.ctas || []).slice(0, 5).map(c => `"${esc(c)}"`).join(", ")}
Pronouns: we=${vp.pronouns?.we || 0}, you=${vp.pronouns?.you || 0}
Avg sentence length: ${avgSentLen} words
Contractions: ${vp.contractionCount || 0}, Jargon: ${vp.jargonCount || 0}
Active voice: ${vp.activeVoice || 0}, Passive: ${vp.passiveVoice || 0}
Positive framing: ${vp.positiveFraming || 0}, Negative: ${vp.negativeFraming || 0}
Top words: ${Object.entries(vp.wordFrequency || {}).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([w, c]) => `${esc(w)}(${c})`).join(", ")}`;
}

function summarizeComponents(cp) {
  if (!cp) return "No component data";
  return `Button variants: ${cp.buttons?.variants?.length || 0} (ghost: ${cp.buttons?.hasGhostButtons ? "yes" : "no"}, pill: ${cp.buttons?.hasPillButtons ? "yes" : "no"}, icon-only: ${cp.buttons?.hasIconButtons ? "yes" : "no"})
Card variants: ${cp.cards?.variants?.length || 0}, uniform: ${cp.cards?.uniform ? "yes" : "no"}
Nav: ${cp.navigation?.type || "unknown"}, items: ${cp.navigation?.itemCount || 0}, has CTA: ${cp.navigation?.hasCTA ? "yes" : "no"}
Elevation levels: ${cp.elevationLevels || 0}
Radius pattern: sharp=${cp.radiusPattern?.sharp || 0}, medium=${cp.radiusPattern?.medium || 0}, large=${cp.radiusPattern?.large || 0}, pill=${cp.radiusPattern?.pill || 0}
Border usage: subtle=${cp.borderUsage?.subtle || 0}, none=${cp.borderUsage?.none || 0}`;
}

function summarizeLayout(lp) {
  if (!lp) return "No layout data";
  return `Hero: ${lp.hasHero ? "yes" : "no"}${lp.heroStyle ? ` (${lp.heroStyle.isFullScreen ? "full-screen" : "standard"}, headline: ${lp.heroStyle.hasHeadline ? "yes" : "no"}, CTA: ${lp.heroStyle.hasCTA ? "yes" : "no"}, media: ${lp.heroStyle.hasMedia ? "yes" : "no"})` : ""}
Sections: ${lp.sectionCount || 0}, avg height: ${lp.avgSectionHeight || 0}px
Page flow: ${(lp.pageFlow || []).filter(s => s.heading).map(s => `"${esc(s.heading)}"`).join(" → ") || "none"}
Container width: ${lp.containerWidth || "none"}, alignment: ${lp.contentAlignment || "left"}
Scroll depth: ${lp.scrollDepth || 0} viewports
Pricing: ${lp.hasPricing ? "yes" : "no"}, Testimonials: ${lp.hasTestimonials ? "yes" : "no"}, FAQ: ${lp.hasFAQ ? "yes" : "no"}, Newsletter: ${lp.hasNewsletter ? "yes" : "no"}`;
}

function summarizeA11y(a) {
  if (!a) return "No accessibility data";
  return `Contrast issues: ${a.contrastIssues || 0}
Missing alt: ${a.missingAlt || 0}
Focus styles: ${a.focusVisible ? "defined" : "missing"}
Skip link: ${a.skipLink ? "present" : "missing"}
Heading order correct: ${a.headingOrderCorrect ? "yes" : "no"}
Form labels: ${a.formLabels?.labeled || 0} labeled, ${a.formLabels?.unlabeled || 0} unlabeled
Reduced-motion: ${a.reducedMotion ? "supported" : "not supported"}
ARIA labels: ${a.ariaLabels || 0}`;
}

function esc(s) { return typeof s === "string" ? s.replace(/<[^>]*>/g, "").replace(/[<>"]/g, "").slice(0, 100) : ""; }
