/**
 * crawler.js — Multi-page crawling with pattern convergence
 *
 * Crawls N pages from the same site, extracts patterns from each,
 * then merges results. Patterns appearing on multiple pages are
 * system-level. Patterns on one page are page-specific.
 *
 * For educational and experimental purposes only.
 */

import { extractPatterns } from "./extractor.js";
import puppeteer from "puppeteer";

/**
 * Discover internal links from a page
 */
async function discoverLinks(url, maxLinks = 10) {
  let browser;
  try {
    browser = await puppeteer.launch({
      headless: "new",
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
    });
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 });

    const hostname = new URL(url).hostname;
    const links = await page.evaluate((host) => {
      const found = new Set();
      for (const a of document.querySelectorAll("a[href]")) {
        try {
          const href = a.href;
          if (!href || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("#") || href.startsWith("javascript:")) continue;
          const u = new URL(href);
          if (u.hostname === host && u.pathname !== "/" && !u.pathname.match(/\.(pdf|zip|png|jpg|svg|gif|webp|mp4|mp3)$/i)) {
            found.add(u.origin + u.pathname);
          }
        } catch (e) {}
      }
      return [...found];
    }, hostname);

    // Prioritize important pages
    const priority = ["/pricing", "/features", "/about", "/docs", "/blog", "/products", "/solutions", "/enterprise", "/contact", "/faq", "/team", "/careers"];
    const scored = links.map(link => {
      const path = new URL(link).pathname.toLowerCase();
      const pIdx = priority.findIndex(p => path.includes(p));
      return { link, score: pIdx >= 0 ? pIdx : 100 };
    }).sort((a, b) => a.score - b.score);

    return scored.slice(0, maxLinks).map(s => s.link);
  } catch (e) {
    return [];
  } finally {
    try { if (browser) await browser.close(); } catch (e) {}
  }
}

/**
 * Merge color maps from multiple extractions, tracking cross-page frequency
 */
function mergeColorMaps(extractions, key) {
  const merged = {};
  const pagePresence = {};

  for (const ext of extractions) {
    const map = getNestedProp(ext, key) || {};
    for (const [color, count] of Object.entries(map)) {
      merged[color] = (merged[color] || 0) + count;
      if (!pagePresence[color]) pagePresence[color] = 0;
      pagePresence[color]++;
    }
  }

  // Weight by cross-page consistency
  const pageCount = extractions.length;
  const weighted = {};
  for (const [color, count] of Object.entries(merged)) {
    const presence = pagePresence[color] / pageCount; // 0-1
    weighted[color] = Math.round(count * (0.5 + presence * 0.5)); // boost system-level colors
  }

  return weighted;
}

/**
 * Merge simple count objects
 */
function mergeCounts(extractions, key) {
  const merged = {};
  for (const ext of extractions) {
    const map = getNestedProp(ext, key) || {};
    for (const [k, v] of Object.entries(map)) {
      merged[k] = (merged[k] || 0) + (typeof v === "number" ? v : 1);
    }
  }
  return merged;
}

/**
 * Find the most common value across extractions
 */
function consensus(extractions, key) {
  const counts = {};
  for (const ext of extractions) {
    const val = getNestedProp(ext, key);
    if (val !== undefined && val !== null && val !== "" && val !== 0) {
      const k = typeof val === "object" ? JSON.stringify(val) : String(val);
      counts[k] = (counts[k] || 0) + 1;
    }
  }
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  if (sorted.length === 0) return undefined;
  try { return JSON.parse(sorted[0][0]); } catch (e) { return sorted[0][0]; }
}

/**
 * Average a numeric value across extractions
 */
function avgValue(extractions, key) {
  const vals = extractions.map(e => getNestedProp(e, key)).filter(v => typeof v === "number" && v > 0);
  return vals.length > 0 ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
}

/**
 * Collect arrays across extractions and deduplicate
 */
function collectArrays(extractions, key, deduplicateBy) {
  const all = [];
  const seen = new Set();
  for (const ext of extractions) {
    const arr = getNestedProp(ext, key) || [];
    for (const item of arr) {
      const sig = deduplicateBy ? (typeof deduplicateBy === "function" ? deduplicateBy(item) : item[deduplicateBy]) : JSON.stringify(item);
      if (!seen.has(sig)) { seen.add(sig); all.push(item); }
    }
  }
  return all;
}

/**
 * Max value across extractions
 */
function maxValue(extractions, key) {
  return Math.max(0, ...extractions.map(e => getNestedProp(e, key) || 0));
}

/**
 * Boolean OR across extractions
 */
function anyTrue(extractions, key) {
  return extractions.some(e => !!getNestedProp(e, key));
}

/**
 * Merge all extractions into one converged result
 */
function convergeExtractions(extractions) {
  if (extractions.length === 0) return null;
  if (extractions.length === 1) return extractions[0];

  const pageCount = extractions.length;
  const base = extractions[0]; // Use first extraction as structure template

  return {
    url: base.url,
    _crawl: { pageCount, urls: extractions.map(e => e.url), converged: true },
    identity: base.identity, // Identity comes from the main page

    colorPatterns: {
      textColors: mergeColorMaps(extractions, "colorPatterns.textColors"),
      bgColors: mergeColorMaps(extractions, "colorPatterns.bgColors"),
      borderColors: mergeColorMaps(extractions, "colorPatterns.borderColors"),
      colorByElement: {
        headings: mergeCounts(extractions, "colorPatterns.colorByElement.headings"),
        body: mergeCounts(extractions, "colorPatterns.colorByElement.body"),
        links: mergeCounts(extractions, "colorPatterns.colorByElement.links"),
        buttons: mergeCounts(extractions, "colorPatterns.colorByElement.buttons"),
        nav: mergeCounts(extractions, "colorPatterns.colorByElement.nav"),
        footer: mergeCounts(extractions, "colorPatterns.colorByElement.footer"),
      },
      colorOnInteractive: mergeCounts(extractions, "colorPatterns.colorOnInteractive"),
      gradients: mergeCounts(extractions, "colorPatterns.gradients"),
      monochromeRatio: avgValue(extractions, "colorPatterns.monochromeRatio"),
      colorVariety: maxValue(extractions, "colorPatterns.colorVariety"),
    },

    typographyPatterns: {
      fontsByRole: {
        heading: mergeCounts(extractions, "typographyPatterns.fontsByRole.heading"),
        body: mergeCounts(extractions, "typographyPatterns.fontsByRole.body"),
        code: mergeCounts(extractions, "typographyPatterns.fontsByRole.code"),
        nav: mergeCounts(extractions, "typographyPatterns.fontsByRole.nav"),
        ui: mergeCounts(extractions, "typographyPatterns.fontsByRole.ui"),
      },
      sizesByContext: {
        headings: collectArrays(extractions, "typographyPatterns.sizesByContext.headings", item => `${item.level}-${item.size}`),
        body: [], nav: [], buttons: [],
      },
      weightDistribution: mergeCounts(extractions, "typographyPatterns.weightDistribution"),
      lineHeightBySize: mergeLineHeights(extractions),
      letterSpacingByContext: { headings: collectArrays(extractions, "typographyPatterns.letterSpacingByContext.headings", v => v), body: [], nav: [], caps: [] },
      textTransforms: mergeCounts(extractions, "typographyPatterns.textTransforms"),
      headingProgression: consensus(extractions, "typographyPatterns.headingProgression") || [],
      bodyTextMetrics: {
        avgSize: avgValue(extractions, "typographyPatterns.bodyTextMetrics.avgSize"),
        avgLineHeight: avgValue(extractions, "typographyPatterns.bodyTextMetrics.avgLineHeight"),
        avgWidth: avgValue(extractions, "typographyPatterns.bodyTextMetrics.avgWidth"),
      },
      fontPairCount: consensus(extractions, "typographyPatterns.fontPairCount") || 0,
      fontStacks: mergeCounts(extractions, "typographyPatterns.fontStacks"),
      casePatterns: {
        headings: mergeCasePatterns(extractions, "typographyPatterns.casePatterns.headings"),
        nav: mergeCasePatterns(extractions, "typographyPatterns.casePatterns.nav"),
        buttons: mergeCasePatterns(extractions, "typographyPatterns.casePatterns.buttons"),
      },
    },

    spacingPatterns: {
      values: mergeCounts(extractions, "spacingPatterns.values"),
      sectionGaps: collectArrays(extractions, "spacingPatterns.sectionGaps", v => Math.round(v / 10) * 10),
      paddingByContext: {
        cards: collectArrays(extractions, "spacingPatterns.paddingByContext.cards", v => Math.round(v)),
        buttons: collectArrays(extractions, "spacingPatterns.paddingByContext.buttons", v => Math.round(v)),
        sections: collectArrays(extractions, "spacingPatterns.paddingByContext.sections", v => Math.round(v)),
        nav: collectArrays(extractions, "spacingPatterns.paddingByContext.nav", v => Math.round(v)),
        inputs: collectArrays(extractions, "spacingPatterns.paddingByContext.inputs", v => Math.round(v)),
      },
      marginPatterns: {
        betweenHeadings: collectArrays(extractions, "spacingPatterns.marginPatterns.betweenHeadings", v => Math.round(v)),
        betweenParagraphs: collectArrays(extractions, "spacingPatterns.marginPatterns.betweenParagraphs", v => Math.round(v)),
        betweenSections: collectArrays(extractions, "spacingPatterns.marginPatterns.betweenSections", v => Math.round(v)),
      },
      gridBase: consensus(extractions, "spacingPatterns.gridBase"),
      gridAdherence: avgValue(extractions, "spacingPatterns.gridAdherence"),
      whitespaceRatio: avgValue(extractions, "spacingPatterns.whitespaceRatio"),
      densityZones: { dense: 0, normal: 0, spacious: 0 },
    },

    motionPatterns: {
      durations: mergeCounts(extractions, "motionPatterns.durations"),
      easings: mergeCounts(extractions, "motionPatterns.easings"),
      properties: mergeCounts(extractions, "motionPatterns.properties"),
      keyframes: collectArrays(extractions, "motionPatterns.keyframes", k => k.name),
      animatedCount: extractions.reduce((s, e) => s + (e.motionPatterns?.animatedCount || 0), 0),
      hoverTransitions: extractions.reduce((s, e) => s + (e.motionPatterns?.hoverTransitions || 0), 0),
      focusTransitions: extractions.reduce((s, e) => s + (e.motionPatterns?.focusTransitions || 0), 0),
      entranceAnimations: extractions.reduce((s, e) => s + (e.motionPatterns?.entranceAnimations || 0), 0),
      loopAnimations: extractions.reduce((s, e) => s + (e.motionPatterns?.loopAnimations || 0), 0),
      motionPhilosophy: consensus(extractions, "motionPatterns.motionPhilosophy") || "unknown",
      reducedMotionSupport: anyTrue(extractions, "motionPatterns.reducedMotionSupport"),
      transitionsByContext: {
        buttons: collectArrays(extractions, "motionPatterns.transitionsByContext.buttons", v => v),
        links: collectArrays(extractions, "motionPatterns.transitionsByContext.links", v => v),
        cards: collectArrays(extractions, "motionPatterns.transitionsByContext.cards", v => v),
        nav: [],
      },
    },

    voicePatterns: {
      headings: collectArrays(extractions, "voicePatterns.headings", h => h.text),
      paragraphs: collectArrays(extractions, "voicePatterns.paragraphs", v => v.slice(0, 50)),
      ctas: collectArrays(extractions, "voicePatterns.ctas", v => v),
      microcopy: collectArrays(extractions, "voicePatterns.microcopy", v => v),
      labels: collectArrays(extractions, "voicePatterns.labels", v => v),
      placeholders: collectArrays(extractions, "voicePatterns.placeholders", v => v),
      sentenceLengths: collectArrays(extractions, "voicePatterns.sentenceLengths", () => Math.random()), // don't dedup numbers
      wordFrequency: mergeCounts(extractions, "voicePatterns.wordFrequency"),
      pronouns: { we: extractions.reduce((s, e) => s + (e.voicePatterns?.pronouns?.we || 0), 0), you: extractions.reduce((s, e) => s + (e.voicePatterns?.pronouns?.you || 0), 0), they: extractions.reduce((s, e) => s + (e.voicePatterns?.pronouns?.they || 0), 0) },
      punctuation: { exclamation: extractions.reduce((s, e) => s + (e.voicePatterns?.punctuation?.exclamation || 0), 0), question: extractions.reduce((s, e) => s + (e.voicePatterns?.punctuation?.question || 0), 0), period: extractions.reduce((s, e) => s + (e.voicePatterns?.punctuation?.period || 0), 0), emoji: extractions.reduce((s, e) => s + (e.voicePatterns?.punctuation?.emoji || 0), 0) },
      toneSignals: { informal: extractions.reduce((s, e) => s + (e.voicePatterns?.toneSignals?.informal || 0), 0), formal: extractions.reduce((s, e) => s + (e.voicePatterns?.toneSignals?.formal || 0), 0), technical: extractions.reduce((s, e) => s + (e.voicePatterns?.toneSignals?.technical || 0), 0), playful: extractions.reduce((s, e) => s + (e.voicePatterns?.toneSignals?.playful || 0), 0), urgent: extractions.reduce((s, e) => s + (e.voicePatterns?.toneSignals?.urgent || 0), 0) },
      capitalization: { allCaps: 0, sentenceCase: 0, titleCase: 0 },
      jargonCount: extractions.reduce((s, e) => s + (e.voicePatterns?.jargonCount || 0), 0),
      contractionCount: extractions.reduce((s, e) => s + (e.voicePatterns?.contractionCount || 0), 0),
      sentenceStarters: mergeCounts(extractions, "voicePatterns.sentenceStarters"),
      paragraphLengths: collectArrays(extractions, "voicePatterns.paragraphLengths", () => Math.random()),
      powerWords: extractions.reduce((s, e) => s + (e.voicePatterns?.powerWords || 0), 0),
      negativeFraming: extractions.reduce((s, e) => s + (e.voicePatterns?.negativeFraming || 0), 0),
      positiveFraming: extractions.reduce((s, e) => s + (e.voicePatterns?.positiveFraming || 0), 0),
      activeVoice: extractions.reduce((s, e) => s + (e.voicePatterns?.activeVoice || 0), 0),
      passiveVoice: extractions.reduce((s, e) => s + (e.voicePatterns?.passiveVoice || 0), 0),
    },

    componentPatterns: base.componentPatterns, // Components are best from homepage
    layoutPatterns: base.layoutPatterns,
    a11yPatterns: {
      contrastIssues: extractions.reduce((s, e) => s + (e.a11yPatterns?.contrastIssues || 0), 0),
      missingAlt: extractions.reduce((s, e) => s + (e.a11yPatterns?.missingAlt || 0), 0),
      ariaUsage: maxValue(extractions, "a11yPatterns.ariaUsage"),
      ariaLabels: maxValue(extractions, "a11yPatterns.ariaLabels"),
      focusVisible: anyTrue(extractions, "a11yPatterns.focusVisible"),
      skipLink: anyTrue(extractions, "a11yPatterns.skipLink"),
      landmarks: mergeCounts(extractions, "a11yPatterns.landmarks"),
      headingOrder: base.a11yPatterns?.headingOrder || [],
      headingOrderCorrect: extractions.every(e => e.a11yPatterns?.headingOrderCorrect !== false),
      formLabels: { labeled: extractions.reduce((s, e) => s + (e.a11yPatterns?.formLabels?.labeled || 0), 0), unlabeled: extractions.reduce((s, e) => s + (e.a11yPatterns?.formLabels?.unlabeled || 0), 0) },
      liveRegions: maxValue(extractions, "a11yPatterns.liveRegions"),
      reducedMotion: anyTrue(extractions, "a11yPatterns.reducedMotion"),
      srOnlyText: maxValue(extractions, "a11yPatterns.srOnlyText"),
      langAttribute: anyTrue(extractions, "a11yPatterns.langAttribute"),
      colorContrastPairs: [],
    },
    responsivePatterns: {
      breakpoints: mergeCounts(extractions, "responsivePatterns.breakpoints"),
      mobileFirst: anyTrue(extractions, "responsivePatterns.mobileFirst"),
      desktopFirst: anyTrue(extractions, "responsivePatterns.desktopFirst"),
      containerQueries: anyTrue(extractions, "responsivePatterns.containerQueries"),
      fluidType: anyTrue(extractions, "responsivePatterns.fluidType"),
      clampUsage: extractions.reduce((s, e) => s + (e.responsivePatterns?.clampUsage || 0), 0),
    },
    techAndSocial: base.techAndSocial,
    statePatterns: base.statePatterns,
    visualHierarchy: base.visualHierarchy,
    iconPatterns: base.iconPatterns,
    imagePhilosophy: base.imagePhilosophy,
    compositionPatterns: base.compositionPatterns,
    screenshot: base.screenshot,
  };
}

// ── Helpers ──────────────────────────────────────────────────

function getNestedProp(obj, path) {
  return path.split(".").reduce((o, k) => o?.[k], obj);
}

function mergeLineHeights(extractions) {
  const merged = {};
  for (const ext of extractions) {
    const lh = ext.typographyPatterns?.lineHeightBySize || {};
    for (const [size, data] of Object.entries(lh)) {
      if (!merged[size]) merged[size] = { total: 0, count: 0 };
      merged[size].total += data.total || 0;
      merged[size].count += data.count || 0;
    }
  }
  return merged;
}

function mergeCasePatterns(extractions, key) {
  const result = { upper: 0, title: 0, sentence: 0, lower: 0 };
  for (const ext of extractions) {
    const cp = getNestedProp(ext, key) || {};
    for (const k of Object.keys(result)) result[k] += cp[k] || 0;
  }
  return result;
}

/**
 * Main crawl function
 */
export async function crawlAndExtract(url, options = {}) {
  const { depth = 5, wait = 3000, onProgress } = options;
  const log = onProgress || (() => {});

  if (!url.startsWith("http")) url = "https://" + url;

  // Step 1: Extract from main page
  log(`[1/${depth + 1}] Extracting main page...`);
  const mainExtraction = await extractPatterns(url, { wait, onProgress: (m) => log(`  ${m}`) });

  if (depth <= 1) return mainExtraction;

  // Step 2: Discover internal links
  log("Discovering internal links...");
  const links = await discoverLinks(url, depth);
  log(`Found ${links.length} internal pages to crawl`);

  if (links.length === 0) return mainExtraction;

  // Step 3: Extract from discovered pages
  const extractions = [mainExtraction];

  for (let i = 0; i < links.length; i++) {
    log(`[${i + 2}/${links.length + 1}] Extracting ${links[i]}...`);
    try {
      const ext = await extractPatterns(links[i], { wait, onProgress: (m) => log(`  ${m}`) });
      extractions.push(ext);
    } catch (e) {
      log(`  Failed: ${e.message.slice(0, 80)}`);
    }
  }

  // Step 4: Converge patterns
  log(`Converging patterns from ${extractions.length} pages...`);
  const converged = convergeExtractions(extractions);

  return converged;
}

export { discoverLinks, convergeExtractions };
