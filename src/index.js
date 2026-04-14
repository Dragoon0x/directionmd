/**
 * index.js — Orchestrator (all features)
 * For educational and experimental purposes only.
 */

import { extractPatterns } from "./extractor.js";
import { crawlAndExtract } from "./crawler.js";
import { runInference } from "./inference.js";
import { generateDirectionMd } from "./generator.js";
import { generateLLMBrief } from "./llm-inference.js";
import { extractTokens } from "./tokens.js";
import { generateDecisionTree, formatDecisionTreeMd } from "./decision-tree.js";
import { extractContentGovernance, formatGovernanceMd } from "./content-governance.js";
import { inferA11yPhilosophy, inferAnimationChoreography } from "./advanced-inference.js";
import { generatePlatformDirection, formatPlatformMd } from "./platform.js";
import { saveBaseline, loadBaseline, detectDrift, formatDriftMd } from "./drift.js";

export async function direction(url, options = {}) {
  if (!url.startsWith("http")) url = "https://" + url;

  // Step 1: Extract
  let extracted;
  if (options.depth && options.depth > 1) {
    extracted = await crawlAndExtract(url, { depth: options.depth, wait: options.wait || 3000, onProgress: options.onProgress });
  } else {
    extracted = await extractPatterns(url, { wait: options.wait || 3000, onProgress: options.onProgress });
  }

  // Step 2: Core inference
  options.onProgress?.("Running inference engine...");
  const inferences = runInference(extracted);

  // Step 3: Advanced inference (#7 a11y philosophy, #8 choreography)
  options.onProgress?.("Running advanced inference...");
  const a11yPhilosophy = inferA11yPhilosophy(extracted.a11yPatterns, extracted.statePatterns, extracted.componentPatterns);
  const choreography = inferAnimationChoreography(extracted.motionPatterns, extracted.layoutPatterns);

  // Step 4: Content governance (#9)
  const contentGov = extractContentGovernance(extracted.voicePatterns, extracted);
  const contentGovernanceMd = formatGovernanceMd(contentGov);

  // Step 5: Decision tree (#5)
  const trees = generateDecisionTree(extracted, inferences);
  const decisionTreeMd = formatDecisionTreeMd(trees);

  // Step 6: Design tokens
  options.onProgress?.("Extracting design tokens...");
  const tokens = extractTokens(extracted);

  // Step 7: Platform direction (#10)
  const platforms = generatePlatformDirection(extracted, inferences, tokens);
  const platformMd = formatPlatformMd(platforms);

  // Step 8: LLM inference (optional)
  let llmBrief = null;
  const apiKey = options.apiKey || process.env.ANTHROPIC_API_KEY;
  if (options.llm && apiKey) {
    options.onProgress?.("Generating LLM creative brief...");
    llmBrief = await generateLLMBrief(extracted, inferences, apiKey);
  }

  // Step 9: Drift detection (#13)
  let driftReport = null;
  let driftMd = null;
  if (options.baseline) {
    options.onProgress?.("Checking design drift...");
    const baseline = loadBaseline(options.baseline);
    if (baseline) {
      driftReport = detectDrift(extracted, inferences, baseline);
      driftMd = formatDriftMd(driftReport, options.baseline);
    }
  }

  // Step 10: Save baseline
  if (options.saveBaseline) {
    options.onProgress?.("Saving baseline...");
    saveBaseline(extracted, inferences, options.saveBaseline);
  }

  // Step 11: Generate DIRECTION.md
  options.onProgress?.("Generating DIRECTION.md...");
  const extras = {
    a11yPhilosophy,
    choreography,
    contentGovernance: contentGovernanceMd,
    decisionTrees: decisionTreeMd,
    platformDirection: platformMd,
    llmBrief: llmBrief?.brief || null,
    tokenMarkdown: options.tokens ? tokens.markdown : null,
    driftReport: driftMd,
    competitive: null, // Set via separate analyzeCompetitive call
  };
  const markdown = generateDirectionMd(extracted, inferences, extras);

  return { markdown, inferences, tokens, llmBrief, a11yPhilosophy, choreography, contentGovernance: contentGov, decisionTrees: trees, platforms, driftReport, data: extracted, screenshot: extracted.screenshot };
}

export { extractPatterns } from "./extractor.js";
export { crawlAndExtract } from "./crawler.js";
export { runInference } from "./inference.js";
export { generateDirectionMd } from "./generator.js";
export { generateLLMBrief } from "./llm-inference.js";
export { extractTokens } from "./tokens.js";
export { generateDecisionTree, formatDecisionTreeMd } from "./decision-tree.js";
export { analyzeCompetitive, formatCompetitiveMd } from "./competitive.js";
export { extractContentGovernance, formatGovernanceMd } from "./content-governance.js";
export { inferA11yPhilosophy, inferAnimationChoreography } from "./advanced-inference.js";
export { generatePlatformDirection, formatPlatformMd } from "./platform.js";
export { saveBaseline, loadBaseline, detectDrift, formatDriftMd } from "./drift.js";
