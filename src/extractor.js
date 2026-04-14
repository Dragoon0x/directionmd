/**
 * extractor.js — Pattern-oriented extraction
 *
 * Unlike flat style extraction, this captures CONTEXTUAL patterns:
 * how styles relate to element purpose, where things appear in the
 * page hierarchy, and how visual weight is distributed.
 *
 * For educational and experimental purposes only.
 */

import puppeteer from "puppeteer";

export async function extractPatterns(url, options = {}) {
  const { wait = 3000, onProgress } = options;
  const log = onProgress || (() => {});

  log("Launching headless browser...");
  const browser = await puppeteer.launch({
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });

    log(`Loading ${url}...`);
    await page.goto(url, { waitUntil: "networkidle2", timeout: 30000 });
    await new Promise(r => setTimeout(r, wait));

    // ═══ 1. IDENTITY ════════════════════════════════════════
    log("Extracting identity...");
    const identity = await page.evaluate(() => {
      const gm = n => document.querySelector(`meta[name="${n}"]`)?.content || document.querySelector(`meta[property="${n}"]`)?.content || "";
      return {
        title: document.title || "", description: gm("description"),
        ogTitle: gm("og:title"), ogDescription: gm("og:description"),
        ogSiteName: gm("og:site_name"), ogImage: gm("og:image"),
        themeColor: gm("theme-color"), language: document.documentElement.lang || "",
        favicon: document.querySelector('link[rel="icon"]')?.href || "",
        canonical: document.querySelector('link[rel="canonical"]')?.href || "",
      };
    });

    // ═══ 2. COLOR USAGE PATTERNS ════════════════════════════
    log("Mapping color usage patterns...");
    const colorPatterns = await page.evaluate(() => {
      const r = {
        textColors: {}, bgColors: {}, borderColors: {}, accentUsage: [],
        colorByElement: { headings: {}, body: {}, links: {}, buttons: {}, nav: {}, footer: {} },
        colorContrast: [], gradients: {}, colorVariety: 0,
        bgTextPairs: {}, colorOnInteractive: {}, colorOnDecorative: {},
        monochromeRatio: 0, saturationDistribution: [],
      };
      function hex(rgb) {
        if (!rgb || rgb === "transparent") return null;
        const m = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (!m) return null;
        if (m[4] !== undefined && parseFloat(m[4]) === 0) return null;
        return "#" + [m[1], m[2], m[3]].map(x => parseInt(x).toString(16).padStart(2, "0")).join("");
      }
      function hsl(h) {
        if (!h || !h.startsWith("#") || h.length !== 7) return null;
        const r = parseInt(h.slice(1,3),16)/255, g = parseInt(h.slice(3,5),16)/255, b = parseInt(h.slice(5,7),16)/255;
        const max = Math.max(r,g,b), min = Math.min(r,g,b); let hh,s,l=(max+min)/2;
        if (max===min) { hh=s=0; } else { const d=max-min; s=l>0.5?d/(2-max-min):d/(max+min);
          switch(max) { case r: hh=((g-b)/d+(g<b?6:0))/6; break; case g: hh=((b-r)/d+2)/6; break; case b: hh=((r-g)/d+4)/6; break; } }
        return { h: Math.round(hh*360), s: Math.round(s*100), l: Math.round(l*100) };
      }

      const allColors = new Set();
      for (const el of document.querySelectorAll("*")) {
        const cs = getComputedStyle(el);
        const tag = el.tagName.toLowerCase();
        const c = hex(cs.color), bg = hex(cs.backgroundColor), bc = hex(cs.borderColor);
        if (c) { r.textColors[c] = (r.textColors[c]||0)+1; allColors.add(c); }
        if (bg) { r.bgColors[bg] = (r.bgColors[bg]||0)+1; allColors.add(bg); }
        if (bc && bc !== c) { r.borderColors[bc] = (r.borderColors[bc]||0)+1; }

        // Color by element type
        if (/^h[1-6]$/.test(tag) && c) r.colorByElement.headings[c] = (r.colorByElement.headings[c]||0)+1;
        if ((tag === "p" || tag === "span" || tag === "li") && c) r.colorByElement.body[c] = (r.colorByElement.body[c]||0)+1;
        if (tag === "a" && c) r.colorByElement.links[c] = (r.colorByElement.links[c]||0)+1;
        if ((tag === "button" || el.getAttribute("role") === "button") && bg) r.colorByElement.buttons[bg] = (r.colorByElement.buttons[bg]||0)+1;
        const inNav = el.closest("nav") || el.closest("[role='navigation']");
        if (inNav && c) r.colorByElement.nav[c] = (r.colorByElement.nav[c]||0)+1;
        const inFooter = el.closest("footer");
        if (inFooter && c) r.colorByElement.footer[c] = (r.colorByElement.footer[c]||0)+1;

        // Interactive vs decorative color
        const isInteractive = tag === "button" || tag === "a" || tag === "input" || el.getAttribute("role") === "button";
        if (isInteractive && bg && bg !== "#ffffff" && bg !== "#000000") r.colorOnInteractive[bg] = (r.colorOnInteractive[bg]||0)+1;

        // Gradients
        const bgImg = cs.backgroundImage;
        if (bgImg && bgImg.includes("gradient")) r.gradients[bgImg.slice(0,150)] = (r.gradients[bgImg.slice(0,150)]||0)+1;

        // Saturation tracking
        const hslVal = hsl(c);
        if (hslVal) r.saturationDistribution.push(hslVal.s);
      }

      r.colorVariety = allColors.size;
      const monoCount = [...allColors].filter(c => { const h = hsl(c); return h && h.s < 10; }).length;
      r.monochromeRatio = allColors.size > 0 ? Math.round((monoCount / allColors.size) * 100) : 0;

      return r;
    });

    // ═══ 3. TYPOGRAPHY PATTERNS ═════════════════════════════
    log("Extracting typography patterns...");
    const typographyPatterns = await page.evaluate(() => {
      const r = {
        fontsByRole: { heading: {}, body: {}, code: {}, nav: {}, ui: {} },
        sizesByContext: { headings: [], body: [], captions: [], nav: [], buttons: [] },
        weightDistribution: {},
        lineHeightBySize: {},
        letterSpacingByContext: { headings: [], body: [], nav: [], caps: [] },
        textTransforms: {},
        headingProgression: [],
        bodyTextMetrics: { avgSize: 0, avgLineHeight: 0, avgWidth: 0 },
        fontPairCount: 0, fontStacks: {},
        casePatterns: { headings: { upper: 0, title: 0, sentence: 0, lower: 0 }, nav: { upper: 0, title: 0, sentence: 0, lower: 0 }, buttons: { upper: 0, title: 0, sentence: 0, lower: 0 } },
      };

      const fontSet = new Set();
      let bodyTotal = 0, bodyCount = 0, bodyLHTotal = 0, bodyWidthTotal = 0;

      for (const el of document.querySelectorAll("*")) {
        const cs = getComputedStyle(el);
        const tag = el.tagName.toLowerCase();
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0) continue;

        const family = cs.fontFamily.split(",")[0].replace(/["']/g, "").trim();
        fontSet.add(family);
        r.fontStacks[cs.fontFamily] = (r.fontStacks[cs.fontFamily]||0)+1;
        r.weightDistribution[cs.fontWeight] = (r.weightDistribution[cs.fontWeight]||0)+1;

        // Fonts by role
        if (/^h[1-6]$/.test(tag)) {
          r.fontsByRole.heading[family] = (r.fontsByRole.heading[family]||0)+1;
          r.sizesByContext.headings.push({ level: parseInt(tag[1]), size: parseFloat(cs.fontSize), weight: cs.fontWeight, lineHeight: cs.lineHeight, letterSpacing: cs.letterSpacing });
          if (cs.letterSpacing !== "normal") r.letterSpacingByContext.headings.push(cs.letterSpacing);
          // Heading case
          const text = el.textContent.trim();
          if (text === text.toUpperCase() && text.length > 2) r.casePatterns.headings.upper++;
          else if (/^[A-Z]/.test(text)) r.casePatterns.headings.sentence++;
          else r.casePatterns.headings.lower++;
        }
        if (tag === "p" || tag === "li" || tag === "span") {
          r.fontsByRole.body[family] = (r.fontsByRole.body[family]||0)+1;
          if (tag === "p") {
            bodyTotal += parseFloat(cs.fontSize); bodyCount++;
            bodyLHTotal += parseFloat(cs.lineHeight) || 0;
            bodyWidthTotal += rect.width;
          }
        }
        if (tag === "code" || tag === "pre") r.fontsByRole.code[family] = (r.fontsByRole.code[family]||0)+1;
        if (el.closest("nav")) {
          r.fontsByRole.nav[family] = (r.fontsByRole.nav[family]||0)+1;
          r.sizesByContext.nav.push(parseFloat(cs.fontSize));
          const text = el.textContent.trim();
          if (text === text.toUpperCase() && text.length > 2) r.casePatterns.nav.upper++;
        }
        if (tag === "button" || el.getAttribute("role") === "button") {
          r.fontsByRole.ui[family] = (r.fontsByRole.ui[family]||0)+1;
          r.sizesByContext.buttons.push(parseFloat(cs.fontSize));
          const text = el.textContent.trim();
          if (text === text.toUpperCase() && text.length > 2) r.casePatterns.buttons.upper++;
          else if (/^[A-Z]/.test(text)) r.casePatterns.buttons.sentence++;
        }

        if (cs.textTransform !== "none") r.textTransforms[cs.textTransform] = (r.textTransforms[cs.textTransform]||0)+1;

        // Line height by font size
        const px = Math.round(parseFloat(cs.fontSize));
        if (px > 0) {
          const lhRatio = parseFloat(cs.lineHeight) / parseFloat(cs.fontSize);
          if (!isNaN(lhRatio)) r.lineHeightBySize[px] = r.lineHeightBySize[px] || { total: 0, count: 0 };
          if (r.lineHeightBySize[px]) { r.lineHeightBySize[px].total += lhRatio; r.lineHeightBySize[px].count++; }
        }
      }

      // Heading progression
      const headingsByLevel = {};
      for (const h of r.sizesByContext.headings) {
        if (!headingsByLevel[h.level]) headingsByLevel[h.level] = h;
      }
      r.headingProgression = Object.entries(headingsByLevel).sort((a,b) => a[0]-b[0]).map(([level, h]) => ({ level: parseInt(level), size: h.size, weight: h.weight }));

      r.fontPairCount = fontSet.size;
      if (bodyCount > 0) {
        r.bodyTextMetrics.avgSize = Math.round(bodyTotal / bodyCount);
        r.bodyTextMetrics.avgLineHeight = Math.round(bodyLHTotal / bodyCount);
        r.bodyTextMetrics.avgWidth = Math.round(bodyWidthTotal / bodyCount);
      }

      return r;
    });

    // ═══ 4. SPACING PATTERNS ════════════════════════════════
    log("Analyzing spacing patterns...");
    const spacingPatterns = await page.evaluate(() => {
      const r = {
        values: {}, sectionGaps: [], componentGaps: [], inlineGaps: [],
        paddingByContext: { cards: [], buttons: [], sections: [], nav: [], inputs: [] },
        marginPatterns: { betweenHeadings: [], betweenParagraphs: [], betweenSections: [] },
        gridBase: null, gridAdherence: 0, whitespaceRatio: 0,
        densityZones: { dense: 0, normal: 0, spacious: 0 },
      };

      const viewportArea = window.innerWidth * window.innerHeight;
      let contentArea = 0;

      for (const el of document.querySelectorAll("*")) {
        const cs = getComputedStyle(el);
        const tag = el.tagName.toLowerCase();
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0) continue;

        // Track all spacing values
        for (const p of ["paddingTop","paddingBottom","paddingLeft","paddingRight","marginTop","marginBottom","gap"]) {
          const v = cs[p]; if (v && v !== "0px" && v !== "auto") r.values[v] = (r.values[v]||0)+1;
        }

        // Padding by context
        const padding = [parseFloat(cs.paddingTop), parseFloat(cs.paddingRight), parseFloat(cs.paddingBottom), parseFloat(cs.paddingLeft)];
        const avgPad = padding.reduce((a,b) => a+b, 0) / 4;

        if (cs.boxShadow !== "none" && cs.borderRadius !== "0px" && avgPad > 8) r.paddingByContext.cards.push(avgPad);
        if (tag === "button" || el.getAttribute("role") === "button") r.paddingByContext.buttons.push(avgPad);
        if (tag === "section" || el.getAttribute("role") === "region") r.paddingByContext.sections.push(avgPad);
        if (tag === "input" || tag === "textarea") r.paddingByContext.inputs.push(avgPad);

        // Margin between elements
        if (/^h[1-6]$/.test(tag)) r.marginPatterns.betweenHeadings.push(parseFloat(cs.marginBottom));
        if (tag === "p") r.marginPatterns.betweenParagraphs.push(parseFloat(cs.marginBottom));
        if (tag === "section") {
          r.marginPatterns.betweenSections.push(parseFloat(cs.marginBottom) + parseFloat(cs.paddingBottom));
          r.sectionGaps.push(parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom));
        }

        // Content area
        if (rect.width > 50 && rect.height > 20 && el.textContent?.trim().length > 0) {
          contentArea += rect.width * rect.height;
        }

        // Density zones
        if (avgPad > 40) r.densityZones.spacious++;
        else if (avgPad > 16) r.densityZones.normal++;
        else if (avgPad > 0) r.densityZones.dense++;
      }

      r.whitespaceRatio = viewportArea > 0 ? Math.round((1 - contentArea / (viewportArea * 3)) * 100) : 0;
      r.whitespaceRatio = Math.max(0, Math.min(100, r.whitespaceRatio));

      // Grid detection
      const pxValues = Object.entries(r.values).map(([v]) => parseFloat(v)).filter(v => !isNaN(v) && v > 0 && v <= 200);
      for (const base of [4, 8]) {
        const onGrid = pxValues.filter(px => px % base === 0 || Math.abs(px % base) <= 1).length;
        const adherence = Math.round((onGrid / Math.max(pxValues.length, 1)) * 100);
        if (adherence > 50 && (!r.gridBase || adherence > r.gridAdherence)) { r.gridBase = base; r.gridAdherence = adherence; }
      }

      return r;
    });

    // ═══ 5. MOTION PATTERNS ═════════════════════════════════
    log("Extracting motion patterns...");
    const motionPatterns = await page.evaluate(() => {
      const r = {
        durations: {}, easings: {}, properties: {},
        keyframes: [], animatedCount: 0,
        hoverTransitions: 0, focusTransitions: 0,
        entranceAnimations: 0, loopAnimations: 0,
        motionPhilosophy: "unknown",
        reducedMotionSupport: false, prefersReducedMotion: false,
        transitionsByContext: { buttons: [], links: [], cards: [], nav: [] },
      };

      for (const el of document.querySelectorAll("*")) {
        const cs = getComputedStyle(el);
        const tag = el.tagName.toLowerCase();
        const tr = cs.transition;
        if (tr && !tr.includes("0s ease 0s") && tr !== "none 0s ease 0s") {
          const parts = tr.split(",").map(p => p.trim());
          for (const part of parts) {
            const tokens = part.split(/\s+/);
            if (tokens.length >= 2) {
              r.properties[tokens[0]] = (r.properties[tokens[0]]||0)+1;
              r.durations[tokens[1]] = (r.durations[tokens[1]]||0)+1;
              if (tokens[2]) r.easings[tokens[2]] = (r.easings[tokens[2]]||0)+1;
            }
          }
          // By context
          if (tag === "button" || el.getAttribute("role") === "button") r.transitionsByContext.buttons.push(tr.slice(0, 80));
          if (tag === "a") r.transitionsByContext.links.push(tr.slice(0, 80));
          if (cs.boxShadow !== "none" && cs.borderRadius !== "0px") r.transitionsByContext.cards.push(tr.slice(0, 80));
        }
        if (cs.animationName && cs.animationName !== "none") {
          r.animatedCount++;
          const dur = parseFloat(cs.animationDuration);
          if (cs.animationIterationCount === "infinite") r.loopAnimations++;
          else r.entranceAnimations++;
        }
      }

      for (const sheet of document.styleSheets) {
        try {
          for (const rule of sheet.cssRules) {
            if (rule instanceof CSSKeyframesRule) r.keyframes.push({ name: rule.name, steps: rule.cssRules.length });
            if (rule.selectorText?.includes(":hover") && rule.style?.transition) r.hoverTransitions++;
            if (rule.selectorText?.includes(":focus") && rule.style?.transition) r.focusTransitions++;
            if (rule.conditionText?.includes("prefers-reduced-motion")) r.reducedMotionSupport = true;
          }
        } catch (e) {}
      }

      // Infer motion philosophy
      const totalTransitions = Object.values(r.durations).reduce((a,b) => a+b, 0);
      if (totalTransitions === 0 && r.animatedCount === 0) r.motionPhilosophy = "static";
      else if (r.loopAnimations > r.entranceAnimations) r.motionPhilosophy = "decorative";
      else if (r.animatedCount > 10) r.motionPhilosophy = "expressive";
      else if (totalTransitions > 50 && r.animatedCount < 5) r.motionPhilosophy = "functional";
      else r.motionPhilosophy = "subtle";

      return r;
    });

    // ═══ 6. CONTENT VOICE PATTERNS ══════════════════════════
    log("Analyzing content voice...");
    const voicePatterns = await page.evaluate(() => {
      const r = {
        headings: [], paragraphs: [], ctas: [], microcopy: [],
        labels: [], placeholders: [], errorMessages: [],
        sentenceLengths: [], wordFrequency: {},
        pronouns: { we: 0, you: 0, they: 0 },
        punctuation: { exclamation: 0, question: 0, period: 0, emoji: 0 },
        toneSignals: { informal: 0, formal: 0, technical: 0, playful: 0, urgent: 0 },
        capitalization: { allCaps: 0, sentenceCase: 0, titleCase: 0 },
        jargonCount: 0, contractionCount: 0,
        sentenceStarters: {}, paragraphLengths: [],
        powerWords: 0, negativeFraming: 0, positiveFraming: 0,
        activeVoice: 0, passiveVoice: 0,
      };

      for (const h of document.querySelectorAll("h1,h2,h3,h4,h5,h6")) {
        const t = h.textContent.trim();
        if (t.length > 0 && t.length < 200) r.headings.push({ level: parseInt(h.tagName[1]), text: t });
      }

      for (const p of document.querySelectorAll("p")) {
        const t = p.textContent.trim();
        if (t.length > 20 && t.length < 1000) {
          r.paragraphs.push(t);
          r.paragraphLengths.push(t.split(/\s+/).length);
          const sentences = t.split(/[.!?]+/).filter(s => s.trim().length > 5);
          for (const s of sentences) {
            const words = s.trim().split(/\s+/);
            r.sentenceLengths.push(words.length);
            if (words[0]) {
              const starter = words[0].toLowerCase();
              r.sentenceStarters[starter] = (r.sentenceStarters[starter]||0)+1;
            }
            // Passive voice detection (simple heuristic)
            if (/\b(is|are|was|were|been|being)\s+(being\s+)?\w+ed\b/i.test(s)) r.passiveVoice++;
            else r.activeVoice++;
          }
        }
      }

      for (const el of document.querySelectorAll("button, a[class*='btn'], a[role='button'], input[type='submit']")) {
        const t = el.textContent.trim();
        if (t.length > 0 && t.length < 60) r.ctas.push(t);
      }

      for (const el of document.querySelectorAll("small, [class*='caption'], [class*='hint'], [class*='help'], [class*='helper']")) {
        const t = el.textContent.trim();
        if (t.length > 0 && t.length < 200) r.microcopy.push(t);
      }

      for (const el of document.querySelectorAll("label")) { const t = el.textContent.trim(); if (t.length > 0 && t.length < 80) r.labels.push(t); }
      for (const el of document.querySelectorAll("input[placeholder], textarea[placeholder]")) { if (el.placeholder) r.placeholders.push(el.placeholder); }

      // Analyze all text
      const allText = [...r.headings.map(h => h.text), ...r.paragraphs, ...r.ctas].join(" ");
      const lower = allText.toLowerCase();

      // Pronouns
      r.pronouns.we = (lower.match(/\b(we|our|us)\b/g) || []).length;
      r.pronouns.you = (lower.match(/\b(you|your|yours)\b/g) || []).length;
      r.pronouns.they = (lower.match(/\b(they|their|them)\b/g) || []).length;

      // Punctuation
      r.punctuation.exclamation = (allText.match(/!/g) || []).length;
      r.punctuation.question = (allText.match(/\?/g) || []).length;
      r.punctuation.period = (allText.match(/\./g) || []).length;
      r.punctuation.emoji = (allText.match(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}]/gu) || []).length;

      // Tone
      if (/\bhey\b|\bcool\b|\bawesome\b|\bwow\b|!{2,}/i.test(allText)) r.toneSignals.playful++;
      if (/\bplease\b|\bkindly\b|\bthank you\b/i.test(allText)) r.toneSignals.formal++;
      if (/\bAPI\b|\bSDK\b|\bCLI\b|\bendpoint\b|\bconfig\b/i.test(allText)) r.toneSignals.technical++;
      if (/\blimited\b|\bhurry\b|\bnow\b|\btoday only\b/i.test(allText)) r.toneSignals.urgent++;
      if (/\bjust\b|\bsimply\b|\beasy\b|\bquick\b/i.test(allText)) r.toneSignals.informal++;

      // Contractions
      r.contractionCount = (allText.match(/\b\w+n't\b|\b\w+'re\b|\b\w+'ll\b|\b\w+'ve\b|\b\w+'s\b/gi) || []).length;

      // Jargon
      r.jargonCount = (allText.match(/\b(leverage|synergy|paradigm|disrupt|innovative|cutting-edge|world-class|best-in-class|state-of-the-art|robust|scalable|enterprise-grade|mission-critical)\b/gi) || []).length;

      // Power words
      r.powerWords = (lower.match(/\b(free|new|secret|proven|ultimate|guaranteed|exclusive|instant|powerful|transform|unlock|master)\b/g) || []).length;

      // Framing
      r.positiveFraming = (lower.match(/\b(gain|improve|grow|achieve|succeed|win|save|boost|enhance|accelerate)\b/g) || []).length;
      r.negativeFraming = (lower.match(/\b(lose|miss|fail|risk|waste|struggle|problem|pain|frustrat|difficult)\b/g) || []).length;

      // Word frequency
      const words = lower.split(/\s+/);
      const stopWords = new Set(["the","and","for","that","this","with","from","have","will","your","been","they","their","what","about","which","when","more","than","into","some","also","just","like","very","make","over"]);
      for (const w of words) {
        const clean = w.replace(/[^a-z']/g, "");
        if (clean.length > 3 && !stopWords.has(clean)) r.wordFrequency[clean] = (r.wordFrequency[clean]||0)+1;
      }

      return r;
    });

    // ═══ 7. COMPONENT BEHAVIOR PATTERNS ═════════════════════
    log("Detecting component patterns...");
    const componentPatterns = await page.evaluate(() => {
      const r = {
        buttons: { variants: [], hasIconButtons: false, hasGhostButtons: false, hasPillButtons: false, avgHeight: 0 },
        inputs: { variants: [], hasFloatingLabels: false, hasInlineValidation: false },
        cards: { variants: [], hasHoverEffect: false, uniform: true },
        navigation: { type: "unknown", position: "unknown", hasLogo: false, hasCTA: false, hasSearch: false, itemCount: 0 },
        modals: 0, tooltips: 0, drawers: 0, toasts: 0, accordions: 0, tabs: 0,
        forms: [],
        radiusPattern: { small: 0, medium: 0, large: 0, pill: 0, sharp: 0 },
        elevationLevels: 0, borderUsage: { solid: 0, none: 0, subtle: 0 },
      };

      // Buttons
      const btnHeights = [];
      for (const el of document.querySelectorAll("button, a[role='button'], [class*='btn']")) {
        const cs = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0) continue;
        const bg = cs.backgroundColor;
        const transparent = bg === "transparent" || bg === "rgba(0, 0, 0, 0)";
        if (transparent && cs.border !== "none") r.buttons.hasGhostButtons = true;
        if (parseFloat(cs.borderRadius) > 30) r.buttons.hasPillButtons = true;
        if (rect.width < 48 && rect.height < 48 && el.querySelector("svg")) r.buttons.hasIconButtons = true;
        btnHeights.push(rect.height);
        r.buttons.variants.push({ bg, color: cs.color, radius: cs.borderRadius, padding: cs.padding, fontSize: cs.fontSize, fontWeight: cs.fontWeight, border: cs.border, text: el.textContent.trim().slice(0, 30) });
      }
      r.buttons.avgHeight = btnHeights.length > 0 ? Math.round(btnHeights.reduce((a,b) => a+b, 0) / btnHeights.length) : 0;

      // Inputs
      for (const el of document.querySelectorAll("input:not([type='hidden']):not([type='submit']), textarea, select")) {
        const cs = getComputedStyle(el);
        r.inputs.variants.push({ bg: cs.backgroundColor, border: cs.border, radius: cs.borderRadius, padding: cs.padding, fontSize: cs.fontSize });
      }
      r.inputs.hasInlineValidation = !!document.querySelector("[class*='error'], [class*='invalid'], [aria-invalid]");

      // Cards
      const cardRadii = new Set();
      for (const el of document.querySelectorAll("*")) {
        const cs = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        if (cs.boxShadow !== "none" && cs.borderRadius !== "0px" && parseInt(cs.padding) > 8 && rect.width > 100 && rect.height > 80) {
          r.cards.variants.push({ bg: cs.backgroundColor, radius: cs.borderRadius, shadow: cs.boxShadow.slice(0, 80), padding: cs.padding });
          cardRadii.add(cs.borderRadius);
        }
      }
      r.cards.uniform = cardRadii.size <= 2;

      // Navigation
      const nav = document.querySelector("nav, [role='navigation']");
      if (nav) {
        const cs = getComputedStyle(nav);
        r.navigation.position = cs.position;
        r.navigation.hasLogo = !!nav.querySelector("img, svg, [class*='logo']");
        r.navigation.hasCTA = !!nav.querySelector("button, a[class*='btn']");
        r.navigation.hasSearch = !!nav.querySelector("input[type='search'], [class*='search']");
        r.navigation.itemCount = nav.querySelectorAll("a").length;
        if (cs.position === "sticky" || cs.position === "fixed") r.navigation.type = "sticky";
        else r.navigation.type = "static";
      }

      // Patterns
      r.modals = document.querySelectorAll("[class*='modal'], dialog, [role='dialog']").length;
      r.tooltips = document.querySelectorAll("[data-tooltip], [role='tooltip'], [class*='tooltip']").length;
      r.drawers = document.querySelectorAll("[class*='drawer']").length;
      r.accordions = document.querySelectorAll("details, [class*='accordion'], [class*='collapsible']").length;
      r.tabs = document.querySelectorAll("[role='tablist'], [class*='tabs']").length;
      r.forms = [...document.querySelectorAll("form")].map(f => ({ fields: f.querySelectorAll("input:not([type='hidden']), textarea, select").length, submit: f.querySelector("button, input[type='submit']")?.textContent?.trim()?.slice(0, 30) || "" }));

      // Radius pattern
      for (const el of document.querySelectorAll("*")) {
        const r2 = parseFloat(getComputedStyle(el).borderRadius);
        if (isNaN(r2) || r2 === 0) r.radiusPattern.sharp++;
        else if (r2 < 6) r.radiusPattern.small++;
        else if (r2 < 14) r.radiusPattern.medium++;
        else if (r2 < 100) r.radiusPattern.large++;
        else r.radiusPattern.pill++;
      }

      // Elevation
      const shadows = new Set();
      for (const el of document.querySelectorAll("*")) {
        const s = getComputedStyle(el).boxShadow;
        if (s && s !== "none") shadows.add(s);
      }
      r.elevationLevels = shadows.size;

      // Borders
      for (const el of document.querySelectorAll("*")) {
        const cs = getComputedStyle(el);
        if (cs.borderStyle === "none" || cs.borderWidth === "0px") r.borderUsage.none++;
        else if (parseFloat(cs.borderWidth) <= 1) r.borderUsage.subtle++;
        else r.borderUsage.solid++;
      }

      return r;
    });

    // ═══ 8. LAYOUT ARCHITECTURE ═════════════════════════════
    log("Mapping layout architecture...");
    const layoutPatterns = await page.evaluate(() => {
      const r = {
        pageFlow: [], sectionCount: 0, avgSectionHeight: 0,
        hasHero: false, heroStyle: null,
        hasFeatureGrid: false, hasPricing: false, hasFAQ: false,
        hasTestimonials: false, hasNewsletter: false, hasFooterColumns: 0,
        containerWidth: null, contentAlignment: "left",
        flexVsGrid: { flex: 0, grid: 0 },
        symmetry: "unknown", visualWeight: "unknown",
        aboveFoldElements: 0, belowFoldElements: 0,
        scrollDepth: 0,
      };

      const viewportH = window.innerHeight;
      const sections = document.querySelectorAll("section, [role='region'], main > div");
      r.sectionCount = sections.length;
      let totalHeight = 0;

      for (const section of sections) {
        const rect = section.getBoundingClientRect();
        totalHeight += rect.height;
        const heading = section.querySelector("h1,h2,h3");
        const headingText = heading?.textContent?.trim()?.slice(0, 60) || "";
        r.pageFlow.push({
          heading: headingText,
          height: Math.round(rect.height),
          aboveFold: rect.top < viewportH,
          hasGrid: section.querySelector("[class*='grid'], [style*='grid']") !== null,
          hasCTA: section.querySelector("button, a[class*='btn']") !== null,
        });
      }

      r.avgSectionHeight = sections.length > 0 ? Math.round(totalHeight / sections.length) : 0;

      // Hero detection
      const hero = document.querySelector("[class*='hero'], header + section, main > section:first-child, main > div:first-child");
      if (hero) {
        r.hasHero = true;
        const h = hero.querySelector("h1");
        const img = hero.querySelector("img, video");
        const cta = hero.querySelector("button, a[class*='btn']");
        r.heroStyle = {
          hasHeadline: !!h,
          hasMedia: !!img,
          hasCTA: !!cta,
          height: Math.round(hero.getBoundingClientRect().height),
          isFullScreen: hero.getBoundingClientRect().height > viewportH * 0.85,
        };
      }

      // Pattern detection
      const text = document.body.textContent.toLowerCase();
      r.hasPricing = !!document.querySelector("[class*='pricing'], [class*='plan'], [id*='pricing']");
      r.hasFAQ = !!document.querySelector("[class*='faq'], details");
      r.hasTestimonials = !!document.querySelector("[class*='testimonial'], blockquote, [class*='review']");
      r.hasNewsletter = !!document.querySelector("[class*='newsletter'], input[type='email']");

      const footer = document.querySelector("footer");
      if (footer) r.hasFooterColumns = footer.querySelectorAll("ul, [class*='col']").length;

      // Container
      for (const el of document.querySelectorAll("*")) {
        const cs = getComputedStyle(el);
        if (cs.maxWidth !== "none" && cs.maxWidth !== "0px" && cs.maxWidth !== "100%" && !r.containerWidth) {
          r.containerWidth = cs.maxWidth;
        }
      }

      // Content alignment
      const centerAligned = document.querySelectorAll("[style*='text-align: center'], [class*='center'], [class*='mx-auto']").length;
      const leftAligned = document.querySelectorAll("[style*='text-align: left']").length;
      if (centerAligned > leftAligned * 2) r.contentAlignment = "center";
      else r.contentAlignment = "left";

      // Flex vs grid
      for (const el of document.querySelectorAll("*")) {
        const d = getComputedStyle(el).display;
        if (d === "flex" || d === "inline-flex") r.flexVsGrid.flex++;
        if (d === "grid" || d === "inline-grid") r.flexVsGrid.grid++;
      }

      // Scroll depth
      r.scrollDepth = Math.round(document.body.scrollHeight / viewportH);

      // Above/below fold
      for (const el of document.querySelectorAll("h1,h2,h3,p,button,a,img")) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0) {
          if (rect.top < viewportH) r.aboveFoldElements++;
          else r.belowFoldElements++;
        }
      }

      return r;
    });

    // ═══ 9. ACCESSIBILITY STANCE ════════════════════════════
    log("Auditing accessibility patterns...");
    const a11yPatterns = await page.evaluate(() => {
      const r = {
        contrastIssues: 0, missingAlt: 0, ariaUsage: 0, ariaLabels: 0,
        focusVisible: false, skipLink: false, landmarks: {},
        headingOrder: [], headingOrderCorrect: true,
        formLabels: { labeled: 0, unlabeled: 0 },
        liveRegions: 0, reducedMotion: false,
        srOnlyText: 0, langAttribute: false,
        colorContrastPairs: [],
      };

      function hex(rgb) {
        if (!rgb || rgb === "transparent") return null;
        const m = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        return m ? "#" + [m[1], m[2], m[3]].map(x => parseInt(x).toString(16).padStart(2, "0")).join("") : null;
      }
      function lum(h) {
        if (!h?.startsWith("#") || h.length !== 7) return null;
        const rgb = [1,3,5].map(i => { const c = parseInt(h.slice(i,i+2),16)/255; return c <= 0.03928 ? c/12.92 : Math.pow((c+0.055)/1.055, 2.4); });
        return 0.2126*rgb[0]+0.7152*rgb[1]+0.0722*rgb[2];
      }

      let checked = 0;
      for (const el of document.querySelectorAll("p,span,a,h1,h2,h3,h4,h5,h6,li,button,label")) {
        if (checked > 150) break;
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0) continue;
        const cs = getComputedStyle(el);
        const fg = hex(cs.color), bg = hex(cs.backgroundColor);
        if (fg && bg) {
          const l1 = lum(fg), l2 = lum(bg);
          if (l1 !== null && l2 !== null) {
            const ratio = Math.round(((Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05))*100)/100;
            if (ratio < 4.5) r.contrastIssues++;
            r.colorContrastPairs.push({ fg, bg, ratio, pass: ratio >= 4.5 });
          }
          checked++;
        }
      }

      for (const img of document.querySelectorAll("img")) { if (!img.alt && !img.getAttribute("aria-label")) r.missingAlt++; }
      r.ariaUsage = document.querySelectorAll("[role]").length;
      r.ariaLabels = document.querySelectorAll("[aria-label], [aria-labelledby]").length;
      r.skipLink = !!document.querySelector("a[href='#main'], a[href='#content'], a.skip-link");
      r.langAttribute = !!document.documentElement.lang;
      for (const tag of ["header","main","footer","aside","nav","section"]) { const c = document.querySelectorAll(tag).length; if (c > 0) r.landmarks[tag] = c; }
      for (const h of document.querySelectorAll("h1,h2,h3,h4,h5,h6")) { const rect = h.getBoundingClientRect(); if (rect.width > 0) r.headingOrder.push(parseInt(h.tagName[1])); }
      r.headingOrderCorrect = r.headingOrder.every((h,i) => i === 0 || h <= r.headingOrder[i-1]+1);
      for (const input of document.querySelectorAll("input:not([type='hidden']):not([type='submit']), select, textarea")) {
        const hasLabel = (input.id && document.querySelector(`label[for="${input.id}"]`)) || input.getAttribute("aria-label");
        if (hasLabel) r.formLabels.labeled++; else r.formLabels.unlabeled++;
      }
      r.liveRegions = document.querySelectorAll("[aria-live], [role='status'], [role='alert']").length;
      r.srOnlyText = document.querySelectorAll("[class*='sr-only'], [class*='visually-hidden']").length;
      for (const sheet of document.styleSheets) {
        try { for (const rule of sheet.cssRules) { if (rule.selectorText?.includes(":focus-visible") || rule.selectorText?.includes(":focus")) r.focusVisible = true; if (rule.conditionText?.includes("prefers-reduced-motion")) r.reducedMotion = true; } } catch (e) {}
      }

      return r;
    });

    // ═══ 10. RESPONSIVE INTENT ══════════════════════════════
    log("Detecting responsive strategy...");
    const responsivePatterns = await page.evaluate(() => {
      const r = { breakpoints: {}, mobileFirst: false, desktopFirst: false, containerQueries: false, fluidType: false, clampUsage: 0 };
      for (const sheet of document.styleSheets) {
        try {
          const scan = (rules) => {
            for (const rule of rules) {
              if (rule instanceof CSSMediaRule) {
                const text = rule.conditionText || "";
                const matches = text.match(/(\d+)px/g);
                if (matches) { for (const m of matches) { const px = parseInt(m); if (px >= 320 && px <= 2560) r.breakpoints[px] = (r.breakpoints[px]||0) + rule.cssRules.length; } }
                if (text.includes("min-width")) r.mobileFirst = true;
                if (text.includes("max-width")) r.desktopFirst = true;
                scan(rule.cssRules);
              }
              if (rule instanceof CSSContainerRule || rule.conditionText?.includes("container")) r.containerQueries = true;
              if (rule.cssText?.includes("clamp(")) r.clampUsage++;
              if (rule.cssText?.includes("vw") && rule.cssText?.includes("font-size")) r.fluidType = true;
            }
          };
          scan(sheet.cssRules);
        } catch (e) {}
      }
      return r;
    });

    // ═══ 11. TECHNOLOGY & SOCIAL ════════════════════════════
    log("Detecting technology and social...");
    const techAndSocial = await page.evaluate(() => {
      const r = { frameworks: [], cssFramework: null, analytics: [], hosting: [], socialLinks: {} };
      if (document.querySelector("[data-reactroot]") || document.querySelector("#__next")) { r.frameworks.push("React"); if (document.querySelector("#__next")) r.frameworks.push("Next.js"); }
      if (document.querySelector("[data-v-]")) r.frameworks.push("Vue.js");
      if (document.querySelector("[_ngcontent]")) r.frameworks.push("Angular");
      if (document.querySelector("[data-svelte-h]")) r.frameworks.push("Svelte");
      if (document.querySelector("[data-astro-cid]")) r.frameworks.push("Astro");
      if (document.querySelector("[class*='framer-']")) r.frameworks.push("Framer");
      if (document.querySelector("[class*='wf-']") || document.querySelector("[data-wf-site]")) r.frameworks.push("Webflow");

      const vars = [];
      for (const sheet of document.styleSheets) { try { for (const rule of sheet.cssRules) { if (rule.selectorText === ":root") { for (const prop of rule.style) { if (prop.startsWith("--")) vars.push(prop); } } } } catch (e) {} }
      if (vars.some(k => k.startsWith("--tw-"))) r.cssFramework = "Tailwind CSS";
      else if (vars.some(k => k.startsWith("--bs-"))) r.cssFramework = "Bootstrap";
      else if (vars.some(k => k.startsWith("--chakra-"))) r.cssFramework = "Chakra UI";

      if (window.gtag || document.querySelector("script[src*='gtag']")) r.analytics.push("Google Analytics");
      if (document.querySelector("script[src*='segment']")) r.analytics.push("Segment");
      if (document.querySelector("script[src*='plausible']")) r.analytics.push("Plausible");

      const platforms = { twitter: /twitter\.com|x\.com/i, github: /github\.com/i, linkedin: /linkedin\.com/i, discord: /discord/i, youtube: /youtube\.com/i };
      for (const a of document.querySelectorAll("a[href]")) {
        for (const [name, pattern] of Object.entries(platforms)) { if (pattern.test(a.href) && !r.socialLinks[name]) r.socialLinks[name] = a.href.slice(0, 150); }
      }

      return r;
    });

    log("Capturing screenshot...");
    const screenshot = await page.screenshot({ encoding: "base64", fullPage: false });

    // ═══ 12. ERROR / EMPTY / LOADING STATES ═════════════════
    log("Detecting UI state patterns...");
    const statePatterns = await page.evaluate(() => {
      const r = { errors: { messages: [], styling: null, tone: "unknown" }, emptyStates: { found: false, hasIllustration: false, hasCTA: false, texts: [] }, loading: { skeletons: 0, spinners: 0, progressBars: 0, pattern: "unknown" }, success: { toasts: 0, checkmarks: 0, pattern: "unknown" }, tooltipTexts: [], confirmDialogs: 0 };
      // Error patterns
      for (const el of document.querySelectorAll("[class*='error'], [class*='invalid'], [class*='alert-danger'], [class*='form-error'], [role='alert'], [aria-invalid='true']")) {
        const t = el.textContent.trim(); if (t.length > 0 && t.length < 200) r.errors.messages.push(t);
        if (!r.errors.styling) { const cs = getComputedStyle(el); r.errors.styling = { color: cs.color, bg: cs.backgroundColor, fontSize: cs.fontSize, fontWeight: cs.fontWeight }; }
      }
      if (r.errors.messages.length > 0) {
        const joined = r.errors.messages.join(" ").toLowerCase();
        if (/sorry|oops|uh oh/i.test(joined)) r.errors.tone = "apologetic";
        else if (/please|try again|check/i.test(joined)) r.errors.tone = "instructive";
        else if (/invalid|required|must/i.test(joined)) r.errors.tone = "direct";
      }
      // Empty states
      for (const el of document.querySelectorAll("[class*='empty'], [class*='no-results'], [class*='no-data'], [class*='blank-slate'], [class*='zero-state']")) {
        r.emptyStates.found = true; const t = el.textContent.trim(); if (t.length > 0 && t.length < 200) r.emptyStates.texts.push(t);
        if (el.querySelector("img, svg, [class*='illustration']")) r.emptyStates.hasIllustration = true;
        if (el.querySelector("button, a[class*='btn']")) r.emptyStates.hasCTA = true;
      }
      // Loading patterns
      r.loading.skeletons = document.querySelectorAll("[class*='skeleton'], [class*='shimmer'], [class*='placeholder-glow']").length;
      r.loading.spinners = document.querySelectorAll("[class*='spinner'], [class*='loader'], [class*='loading'], [role='status']").length;
      r.loading.progressBars = document.querySelectorAll("progress, [role='progressbar'], [class*='progress']").length;
      if (r.loading.skeletons > 0) r.loading.pattern = "skeleton";
      else if (r.loading.spinners > 0) r.loading.pattern = "spinner";
      else if (r.loading.progressBars > 0) r.loading.pattern = "progress";
      // Success patterns
      r.success.toasts = document.querySelectorAll("[class*='toast'], [class*='success'], [class*='snackbar']").length;
      return r;
    }).catch(() => ({ errors: { messages: [], styling: null, tone: "unknown" }, emptyStates: { found: false, hasIllustration: false, hasCTA: false, texts: [] }, loading: { skeletons: 0, spinners: 0, progressBars: 0, pattern: "unknown" }, success: { toasts: 0, checkmarks: 0, pattern: "unknown" }, tooltipTexts: [], confirmDialogs: 0 }));

    // ═══ 13. VISUAL HIERARCHY ═══════════════════════════════
    log("Mapping visual hierarchy...");
    const visualHierarchy = await page.evaluate(() => {
      const r = { contrastLadder: [], attentionMap: [], weightDistribution: { top: 0, middle: 0, bottom: 0 }, primaryAction: null, secondaryActions: [], prominentElements: [] };
      const vh = window.innerHeight;
      for (const el of document.querySelectorAll("h1,h2,h3,button,a[class*='btn'],img,[class*='hero']")) {
        try {
          const rect = el.getBoundingClientRect(); if (rect.width <= 0) continue;
          const cs = getComputedStyle(el); const area = rect.width * rect.height;
          const weight = area * (parseFloat(cs.fontSize) / 16) * (parseInt(cs.fontWeight) / 400);
          const zone = rect.top < vh * 0.33 ? "top" : rect.top < vh * 0.66 ? "middle" : "bottom";
          r.weightDistribution[zone] += weight;
          if (area > 5000) r.prominentElements.push({ tag: el.tagName.toLowerCase(), text: el.textContent.trim().slice(0, 40), zone, area: Math.round(area), fontSize: cs.fontSize, fontWeight: cs.fontWeight });
        } catch (e) {}
      }
      // Primary action detection
      const btns = [...document.querySelectorAll("button, a[class*='btn'], a[role='button']")];
      const scored = btns.map(b => { try { const r2 = b.getBoundingClientRect(); const cs = getComputedStyle(b); const bg = cs.backgroundColor; const transparent = bg === "transparent" || bg === "rgba(0, 0, 0, 0)"; return { text: b.textContent.trim().slice(0, 30), score: r2.width * r2.height * (transparent ? 0.3 : 1) * (r2.top < vh ? 2 : 1), aboveFold: r2.top < vh }; } catch (e) { return null; } }).filter(Boolean).sort((a, b) => b.score - a.score);
      if (scored[0]) r.primaryAction = scored[0];
      r.secondaryActions = scored.slice(1, 4);
      return r;
    }).catch(() => ({ contrastLadder: [], attentionMap: [], weightDistribution: { top: 0, middle: 0, bottom: 0 }, primaryAction: null, secondaryActions: [], prominentElements: [] }));

    // ═══ 14. ICON SYSTEM ════════════════════════════════════
    log("Analyzing icon system...");
    const iconPatterns = await page.evaluate(() => {
      const r = { style: "unknown", count: 0, sizes: {}, strokeWidths: {}, hasLabels: 0, iconOnly: 0, consistent: true, svgStyles: { filled: 0, outlined: 0, duotone: 0 } };
      const sizesSet = new Set();
      for (const svg of document.querySelectorAll("svg")) {
        const rect = svg.getBoundingClientRect();
        if (rect.width > 0 && rect.width < 64 && rect.height < 64) {
          r.count++;
          const size = `${Math.round(rect.width)}`;
          r.sizes[size] = (r.sizes[size] || 0) + 1;
          sizesSet.add(size);
          // Detect fill vs stroke style
          const paths = svg.querySelectorAll("path, circle, rect, line");
          let hasFill = false, hasStroke = false;
          for (const p of paths) {
            const fill = p.getAttribute("fill"); const stroke = p.getAttribute("stroke");
            if (fill && fill !== "none") hasFill = true;
            if (stroke && stroke !== "none") { hasStroke = true; const sw = p.getAttribute("stroke-width"); if (sw) r.strokeWidths[sw] = (r.strokeWidths[sw] || 0) + 1; }
          }
          if (hasFill && hasStroke) r.svgStyles.duotone++;
          else if (hasFill) r.svgStyles.filled++;
          else if (hasStroke) r.svgStyles.outlined++;
          // Check if icon has adjacent text label
          const parent = svg.parentElement;
          if (parent) { const siblingText = parent.textContent.trim().replace(svg.textContent, "").trim(); if (siblingText.length > 0) r.hasLabels++; else r.iconOnly++; }
        }
      }
      r.consistent = sizesSet.size <= 3;
      if (r.svgStyles.outlined > r.svgStyles.filled * 2) r.style = "outlined";
      else if (r.svgStyles.filled > r.svgStyles.outlined * 2) r.style = "filled";
      else if (r.svgStyles.duotone > 0) r.style = "duotone";
      else if (r.count > 0) r.style = "mixed";
      return r;
    }).catch(() => ({ style: "unknown", count: 0, sizes: {}, strokeWidths: {}, hasLabels: 0, iconOnly: 0, consistent: true, svgStyles: { filled: 0, outlined: 0, duotone: 0 } }));

    // ═══ 15. IMAGE PHILOSOPHY ═══════════════════════════════
    log("Detecting image philosophy...");
    const imagePhilosophy = await page.evaluate(() => {
      const r = { count: 0, avgAspectRatio: 0, treatments: { rounded: 0, sharp: 0, circular: 0 }, objectFits: {}, hasOverlayText: 0, isPhotography: 0, isIllustration: 0, decorativeCount: 0, contentCount: 0, fullBleed: 0, contained: 0, placementPatterns: { hero: 0, inline: 0, background: 0, avatar: 0, card: 0 } };
      const vh = window.innerHeight;
      for (const img of document.querySelectorAll("img")) {
        try {
          const rect = img.getBoundingClientRect(); if (rect.width <= 0) continue;
          r.count++;
          const cs = getComputedStyle(img);
          const radius = parseFloat(cs.borderRadius);
          if (radius > 100) r.treatments.circular++;
          else if (radius > 4) r.treatments.rounded++;
          else r.treatments.sharp++;
          if (cs.objectFit && cs.objectFit !== "fill") r.objectFits[cs.objectFit] = (r.objectFits[cs.objectFit] || 0) + 1;
          if (img.alt === "" || img.getAttribute("role") === "presentation") r.decorativeCount++;
          else r.contentCount++;
          if (rect.width > window.innerWidth * 0.9) r.fullBleed++;
          else r.contained++;
          // Placement
          if (rect.top < vh && rect.width > 300) r.placementPatterns.hero++;
          else if (rect.width < 60 && rect.height < 60) r.placementPatterns.avatar++;
          else if (img.closest("[class*='card']")) r.placementPatterns.card++;
          else r.placementPatterns.inline++;
          // Check for text overlay
          const parent = img.parentElement;
          if (parent) { const siblings = parent.querySelectorAll("h1,h2,h3,p,span"); const hasPosAbove = [...siblings].some(s => { try { const scs = getComputedStyle(s); return scs.position === "absolute" || scs.position === "relative"; } catch(e) { return false; } }); if (hasPosAbove) r.hasOverlayText++; }
        } catch (e) {}
      }
      // Photography vs illustration heuristic (based on size distribution)
      const bgImages = document.querySelectorAll("[style*='background-image'], [class*='bg-']").length;
      r.placementPatterns.background = bgImages;
      return r;
    }).catch(() => ({ count: 0, treatments: { rounded: 0, sharp: 0, circular: 0 }, objectFits: {}, hasOverlayText: 0, decorativeCount: 0, contentCount: 0, fullBleed: 0, contained: 0, placementPatterns: { hero: 0, inline: 0, background: 0, avatar: 0, card: 0 } }));

    // ═══ 16. COMPOSITION PATTERNS ═══════════════════════════
    log("Analyzing composition...");
    const compositionPatterns = await page.evaluate(() => {
      const r = { symmetry: "unknown", alignment: { left: 0, center: 0, right: 0 }, columnUsage: {}, fullBleedSections: 0, containedSections: 0, verticalRhythm: [], sectionAlternation: false, gridBreaks: 0, maxContentWidth: 0, gutterSizes: {}, aspectRatioPreference: "unknown" };
      const vw = window.innerWidth;
      for (const section of document.querySelectorAll("section, main > div, [role='region']")) {
        try {
          const rect = section.getBoundingClientRect();
          if (rect.width >= vw * 0.95) r.fullBleedSections++;
          else r.containedSections++;
          const cs = getComputedStyle(section);
          if (cs.textAlign === "center" || section.querySelector("[class*='center'], [class*='mx-auto']")) r.alignment.center++;
          else if (cs.textAlign === "right") r.alignment.right++;
          else r.alignment.left++;
          r.verticalRhythm.push(Math.round(rect.height));
          if (cs.maxWidth !== "none" && cs.maxWidth !== "0px") { const mw = parseInt(cs.maxWidth); if (mw > r.maxContentWidth) r.maxContentWidth = mw; }
          // Column detection
          const grid = cs.display === "grid" ? cs.gridTemplateColumns : null;
          if (grid && grid !== "none") { const cols = grid.split(/\s+/).length; r.columnUsage[cols] = (r.columnUsage[cols] || 0) + 1; }
          const childFlex = [...section.children].filter(c => getComputedStyle(c).display === "flex" && getComputedStyle(c).flexDirection === "row").length;
          if (childFlex > 0) r.columnUsage[2] = (r.columnUsage[2] || 0) + 1;
          if (cs.gap && cs.gap !== "normal" && cs.gap !== "0px") r.gutterSizes[cs.gap] = (r.gutterSizes[cs.gap] || 0) + 1;
        } catch (e) {}
      }
      // Symmetry
      if (r.alignment.center > r.alignment.left * 2) r.symmetry = "symmetrical";
      else if (r.alignment.left > r.alignment.center * 2) r.symmetry = "asymmetrical";
      else r.symmetry = "mixed";
      // Section alternation (alternating bg colors suggest rhythm)
      const sectionBgs = [];
      for (const s of document.querySelectorAll("section, main > div")) { try { sectionBgs.push(getComputedStyle(s).backgroundColor); } catch (e) {} }
      if (sectionBgs.length >= 4) {
        let alternates = 0;
        for (let i = 1; i < sectionBgs.length; i++) { if (sectionBgs[i] !== sectionBgs[i-1]) alternates++; }
        r.sectionAlternation = alternates > sectionBgs.length * 0.5;
      }
      return r;
    }).catch(() => ({ symmetry: "unknown", alignment: { left: 0, center: 0, right: 0 }, columnUsage: {}, fullBleedSections: 0, containedSections: 0, verticalRhythm: [], sectionAlternation: false, gridBreaks: 0, maxContentWidth: 0, gutterSizes: {} }));

    return {
      url, identity, colorPatterns, typographyPatterns, spacingPatterns,
      motionPatterns, voicePatterns, componentPatterns, layoutPatterns,
      a11yPatterns, responsivePatterns, techAndSocial,
      statePatterns, visualHierarchy, iconPatterns, imagePhilosophy, compositionPatterns,
      screenshot,
    };
  } finally {
    await browser.close();
  }
}
