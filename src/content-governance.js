/**
 * content-governance.js — Content governance rules
 *
 * Analyzes extracted content for formatting patterns, heading lengths,
 * paragraph limits, capitalization conventions, and generates a
 * terminology glossary from word frequency.
 *
 * For educational and experimental purposes only.
 */

export function extractContentGovernance(vp, data) {
  const rules = [];
  const governance = {
    headingLimits: {},
    paragraphRules: {},
    formatting: {},
    terminology: [],
    patterns: {},
  };

  // ── Heading length limits by level ─────────────────────────
  const headingsByLevel = {};
  for (const h of vp.headings || []) {
    if (!headingsByLevel[h.level]) headingsByLevel[h.level] = [];
    headingsByLevel[h.level].push(h.text.split(/\s+/).length);
  }

  for (const [level, lengths] of Object.entries(headingsByLevel)) {
    const avg = Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length);
    const max = Math.max(...lengths);
    const limit = Math.min(max + 2, avg + 5); // Allow a bit above max
    governance.headingLimits[`h${level}`] = { avg, max, limit };
    rules.push(`h${level} headings: keep under ${limit} words (current avg: ${avg}, max: ${max}).`);
  }

  // ── Paragraph rules ────────────────────────────────────────
  const paraLengths = vp.paragraphLengths || [];
  if (paraLengths.length > 0) {
    const avgLen = Math.round(paraLengths.reduce((a, b) => a + b, 0) / paraLengths.length);
    const maxLen = Math.max(...paraLengths);
    governance.paragraphRules = { avgWords: avgLen, maxWords: maxLen };

    if (avgLen < 30) rules.push(`Paragraphs are short (avg ${avgLen} words). Keep paragraphs under ${Math.max(40, maxLen)} words. If longer, split.`);
    else if (avgLen < 60) rules.push(`Paragraphs are moderate (avg ${avgLen} words). Aim for 2-4 sentences per paragraph.`);
    else rules.push(`Paragraphs run long (avg ${avgLen} words). Consider shortening for scanability.`);
  }

  // ── Sentence count per paragraph ───────────────────────────
  const sentenceCounts = (vp.paragraphs || []).map(p => {
    const sentences = p.split(/[.!?]+/).filter(s => s.trim().length > 5);
    return sentences.length;
  }).filter(c => c > 0);

  if (sentenceCounts.length > 0) {
    const avgSentences = Math.round(sentenceCounts.reduce((a, b) => a + b, 0) / sentenceCounts.length);
    const maxSentences = Math.max(...sentenceCounts);
    governance.paragraphRules.avgSentences = avgSentences;
    governance.paragraphRules.maxSentences = maxSentences;
    rules.push(`Paragraphs contain ${avgSentences} sentences on average (max ${maxSentences}). ${maxSentences <= 4 ? "This discipline is good. Maintain it." : "Consider limiting to 4 sentences max."}`);
  }

  // ── List vs prose detection ────────────────────────────────
  const listCount = data.architecture?.sections?.reduce((s, sec) => s + (sec.childCount > 3 ? 1 : 0), 0) || 0;
  const proseCount = (vp.paragraphs || []).length;
  if (proseCount > 0) {
    const ratio = listCount / proseCount;
    if (ratio > 0.5) rules.push("Lists are used frequently. When listing 3+ items, use a list. For narratives and explanations, use prose.");
    else rules.push("Prose is dominant over lists. Use prose for explanations. Switch to lists only for 3+ comparable items or steps.");
    governance.patterns.listVsProse = ratio > 0.5 ? "list-heavy" : "prose-dominant";
  }

  // ── Capitalization conventions ─────────────────────────────
  const headingCase = (vp.headings || []).map(h => {
    const t = h.text;
    if (t === t.toUpperCase() && t.length > 3) return "uppercase";
    if (/^[A-Z][a-z]/.test(t) && t.split(/\s+/).filter(w => /^[A-Z]/.test(w)).length <= 1) return "sentence";
    if (t.split(/\s+/).every(w => /^[A-Z]/.test(w) || w.length <= 3)) return "title";
    return "sentence";
  });

  const caseCounts = { sentence: 0, title: 0, uppercase: 0 };
  for (const c of headingCase) caseCounts[c]++;
  const dominantCase = Object.entries(caseCounts).sort((a, b) => b[1] - a[1])[0];
  if (dominantCase) {
    governance.formatting.headingCase = dominantCase[0];
    rules.push(`Headings use ${dominantCase[0]} case (${dominantCase[1]}/${headingCase.length}). Apply consistently. Don't mix styles.`);
  }

  // ── CTA capitalization ─────────────────────────────────────
  const ctaCases = (vp.ctas || []).map(c => {
    if (c === c.toUpperCase() && c.length > 3) return "uppercase";
    if (/^[A-Z][a-z]/.test(c)) return "sentence";
    return "other";
  });
  const ctaDominant = ctaCases.filter(c => c === "sentence").length > ctaCases.filter(c => c === "uppercase").length ? "sentence" : "uppercase";
  governance.formatting.ctaCase = ctaDominant;
  rules.push(`CTA text uses ${ctaDominant} case. Keep consistent.`);

  // ── Number formatting ──────────────────────────────────────
  const allText = [...(vp.paragraphs || []), ...(vp.headings || []).map(h => h.text)].join(" ");
  const hasCommaNumbers = /\d{1,3},\d{3}/.test(allText);
  const hasKNotation = /\d+[Kk]\b/.test(allText);
  const hasMNotation = /\d+[Mm]\b/.test(allText);

  if (hasKNotation || hasMNotation) {
    governance.formatting.numberFormat = "abbreviated";
    rules.push("Numbers use abbreviated format (1K, 2.5M). Apply consistently for all large numbers.");
  } else if (hasCommaNumbers) {
    governance.formatting.numberFormat = "comma-separated";
    rules.push("Numbers use comma separation (1,000). Apply consistently.");
  } else {
    governance.formatting.numberFormat = "standard";
  }

  // ── Terminology glossary ───────────────────────────────────
  const wordFreq = Object.entries(vp.wordFrequency || {})
    .filter(([w]) => w.length > 4)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20);

  // Detect product-specific terms (words that appear frequently but aren't common English)
  const commonWords = new Set(["about", "after", "again", "could", "every", "first", "found", "great", "their", "there", "these", "thing", "think", "those", "three", "through", "under", "using", "where", "which", "while", "world", "would", "years", "other", "people", "right", "should", "start", "still"]);

  governance.terminology = wordFreq
    .filter(([w]) => !commonWords.has(w))
    .map(([word, count]) => ({ word, count, isProductTerm: count > 3 }));

  if (governance.terminology.length > 0) {
    const topTerms = governance.terminology.filter(t => t.isProductTerm).slice(0, 8);
    if (topTerms.length > 0) {
      rules.push(`Key terminology: ${topTerms.map(t => `"${esc(t.word)}" (${t.count}x)`).join(", ")}. Use these terms consistently. Don't synonym-swap.`);
    }
  }

  // ── Punctuation conventions ────────────────────────────────
  const punc = vp.punctuation || {};
  if ((punc.exclamation || 0) === 0 && (vp.paragraphs || []).length >= 2) {
    rules.push("Exclamation marks are not used. Maintain this restraint. Emphasis comes from word choice, not punctuation.");
    governance.formatting.exclamationPolicy = "never";
  } else if ((punc.exclamation || 0) > (punc.period || 1) * 0.2) {
    rules.push("Exclamation marks appear frequently. Consider reducing. One per page maximum.");
    governance.formatting.exclamationPolicy = "frequent";
  }

  if ((punc.emoji || 0) > 0) {
    governance.formatting.emojiPolicy = "used";
    rules.push("Emoji are used in content. Keep to UI elements and microcopy. Never in headings or body paragraphs.");
  } else {
    governance.formatting.emojiPolicy = "avoided";
    rules.push("No emoji detected. This creates a professional tone. Don't introduce emoji.");
  }

  return { governance, rules };
}

export function formatGovernanceMd(gov) {
  const lines = ["## Content Governance", ""];
  for (const r of gov.rules) { lines.push(r); lines.push(""); }

  if (gov.governance.terminology.length > 0) {
    lines.push("### Terminology Glossary", "");
    lines.push("| Term | Frequency | Status |");
    lines.push("|------|-----------|--------|");
    for (const t of gov.governance.terminology.slice(0, 15)) {
      lines.push(`| ${esc(t.word)} | ${t.count}x | ${t.isProductTerm ? "core term" : "common"} |`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

function esc(s) { return typeof s === "string" ? s.replace(/<[^>]*>/g, "").replace(/[|]/g, "\\|") : ""; }
