/**
 * advanced-inference.js — A11y philosophy + Animation choreography
 *
 * #7: Infers accessibility PHILOSOPHY (not just audit failures)
 * #8: Detects animation choreography patterns (stagger, sequence, scroll-trigger)
 *
 * For educational and experimental purposes only.
 */

// ═══════════════════════════════════════════════════════════════
// #7 — ACCESSIBILITY AS DIRECTION
// ═══════════════════════════════════════════════════════════════

export function inferA11yPhilosophy(a, statePatterns, componentPatterns) {
  const rules = [];
  const philosophy = { approach: "", errorRecovery: "", focusManagement: "", inclusionLevel: "" };

  // ── Determine philosophical approach ───────────────────────
  const signals = { proactive: 0, reactive: 0, absent: 0 };

  if (a.skipLink) signals.proactive += 2;
  if (a.focusVisible) signals.proactive += 2;
  if (a.srOnlyText > 2) signals.proactive += 2;
  if (a.langAttribute) signals.proactive += 1;
  if (a.liveRegions > 0) signals.proactive += 2;
  if (a.ariaLabels > 5) signals.proactive += 1;
  if (a.headingOrderCorrect) signals.proactive += 1;
  if (a.reducedMotion) signals.proactive += 2;
  if (a.formLabels.unlabeled === 0 && a.formLabels.labeled > 0) signals.proactive += 2;

  if (a.contrastIssues > 0) signals.reactive += 1;
  if (a.missingAlt > 0) signals.reactive += 1;
  if (!a.focusVisible) signals.reactive += 2;
  if (!a.skipLink) signals.reactive += 1;
  if (a.formLabels.unlabeled > 0) signals.reactive += 2;

  if (signals.proactive >= 8) {
    philosophy.approach = "inclusive design";
    rules.push("This product treats accessibility as inclusive design, not compliance. Screen reader users get equivalent content, not adapted content. Every feature is designed for keyboard first, mouse second.");
    rules.push("Accessibility is baked into the design process, not bolted on after visual review. When building new features, start with the keyboard experience, then add mouse interactions.");
  } else if (signals.proactive >= 4) {
    philosophy.approach = "compliance-plus";
    rules.push("Accessibility goes beyond minimum compliance but isn't yet fully inclusive. The foundation is solid. The next step is designing WITH assistive technology users, not FOR them.");
    rules.push("Every new feature should pass three checks before visual review: keyboard navigation, screen reader announcement, and color contrast.");
  } else {
    philosophy.approach = "needs foundation";
    rules.push("Accessibility needs foundational work. Start with these non-negotiable basics: visible focus states, heading hierarchy, image alt text, form labels, and color contrast.");
    rules.push("Don't treat accessibility as a separate workstream. Integrate it into design critiques and code review. If a PR lacks focus states, it's not ready to merge.");
  }

  // ── Error recovery philosophy ──────────────────────────────
  const sp = statePatterns || {};
  const errorTone = sp.errors?.tone || "unknown";

  if (errorTone === "instructive") {
    philosophy.errorRecovery = "gentle guidance";
    rules.push("Error recovery is gentle. The product never tells users they're wrong. It suggests what might work better. Every error message names the problem AND provides the fix in the same sentence.");
  } else if (errorTone === "apologetic") {
    philosophy.errorRecovery = "empathetic";
    rules.push("Error recovery is empathetic. The product acknowledges user frustration before offering solutions. This builds trust but should always include a clear next step.");
  } else if (errorTone === "direct") {
    philosophy.errorRecovery = "efficient";
    rules.push("Error recovery is efficient and direct. Users get clear, actionable feedback without emotional language. This works for technical audiences who value speed over softness.");
  } else {
    philosophy.errorRecovery = "undefined";
    rules.push("Error recovery tone is undefined. Establish one: errors should name the problem, explain why, and tell users exactly what to do. Never display raw validation messages or error codes.");
  }

  // ── Focus management philosophy ────────────────────────────
  const hasModals = (componentPatterns?.modals || 0) > 0;
  const hasDrawers = (componentPatterns?.drawers || 0) > 0;
  const hasFocusStyles = a.focusVisible;

  if (hasFocusStyles && (hasModals || hasDrawers)) {
    philosophy.focusManagement = "choreographed";
    rules.push("Focus management is choreographed. When a modal opens, focus traps inside. When it closes, focus returns to the trigger. This isn't just compliance, it's UX craft. Every overlay, dropdown, and expandable section must manage focus intentionally.");
  } else if (hasFocusStyles) {
    philosophy.focusManagement = "present";
    rules.push("Focus styles exist but focus choreography (trap, restore, announce) needs work. Every component that creates a layer (modal, dropdown, tooltip) must trap and restore focus.");
  } else {
    philosophy.focusManagement = "missing";
    rules.push("Focus management is missing. Add visible focus indicators to every interactive element. Build focus trapping for all overlays. Focus should flow logically through the page, never get lost.");
  }

  // ── Inclusion level assessment ─────────────────────────────
  const inclusionScore = signals.proactive - signals.reactive;
  if (inclusionScore >= 6) {
    philosophy.inclusionLevel = "exemplary";
    rules.push("This level of accessibility is rare and valuable. Protect it. Every new hire, every new feature, every design review should reinforce this standard. Make it part of the definition of done.");
  } else if (inclusionScore >= 2) {
    philosophy.inclusionLevel = "progressing";
    rules.push("Accessibility is progressing. The commitment is visible. Next steps: add automated a11y testing to CI, include screen reader testing in QA, and hire or consult with disabled users for usability testing.");
  } else {
    philosophy.inclusionLevel = "foundational";
    rules.push("Build the foundation: automated contrast checking, axe-core in CI, keyboard testing in every PR review. These three things catch 70% of accessibility issues before they ship.");
  }

  // ── Specific philosophical rules ───────────────────────────
  if (a.srOnlyText > 0) {
    rules.push("Screen-reader-only text is used to provide context that sighted users get visually. This is thoughtful. Continue adding sr-only descriptions for icon-only buttons, data visualizations, and decorative content boundaries.");
  }

  if (a.liveRegions > 0) {
    rules.push("Live regions announce dynamic content changes to screen readers. This shows awareness of asynchronous UI patterns. Ensure all toast notifications, form validation results, and loading state changes use aria-live.");
  }

  rules.push("Accessibility is not a feature. It's a quality metric, like performance. It doesn't get its own sprint. It's part of every sprint.");

  return { philosophy, rules };
}

// ═══════════════════════════════════════════════════════════════
// #8 — ANIMATION CHOREOGRAPHY
// ═══════════════════════════════════════════════════════════════

export function inferAnimationChoreography(mp, lp) {
  const rules = [];
  const philosophy = { sequencing: "", stagger: "", scrollBehavior: "", entranceExit: "" };

  // ── Stagger detection ──────────────────────────────────────
  // Look for multiple keyframe animations and sequential timing
  const keyframes = mp.keyframes || [];
  const hasMultipleAnimations = mp.animatedCount > 3;
  const hasSequentialNames = keyframes.some(k => /stagger|delay|seq|cascade/i.test(k.name));

  if (hasSequentialNames || (hasMultipleAnimations && mp.entranceAnimations > 2)) {
    philosophy.stagger = "orchestrated";
    rules.push("Elements enter with staggered timing. The headline leads, supporting content follows, the CTA enters last. This creates a reading order in motion. When building new sections, maintain this sequence: primary content → secondary content → interactive elements. Use 50-80ms stagger delay between siblings.");
  } else if (mp.entranceAnimations > 0) {
    philosophy.stagger = "simple";
    rules.push("Entrance animations exist but aren't staggered. Elements appear individually. If adding stagger in the future, follow reading order: top-to-bottom, left-to-right for LTR languages. Start with 50ms delay between elements.");
  } else {
    philosophy.stagger = "none";
    rules.push("No entrance animations. Elements appear instantly. This is valid for performance-focused products. If adding entrance animation, keep it to above-fold content only. Below-fold content should appear instantly when scrolled to.");
  }

  // ── Entrance vs exit symmetry ──────────────────────────────
  if (mp.entranceAnimations > 0) {
    const hasExitPatterns = keyframes.some(k => /out|exit|leave|fade-out|slide-out/i.test(k.name));
    if (hasExitPatterns) {
      philosophy.entranceExit = "symmetric";
      rules.push("Entrance and exit animations exist. Exits should be faster than entrances (80% of entrance duration). Entrance = ease-out (decelerating). Exit = ease-in (accelerating). Never use the same easing for both.");
    } else {
      philosophy.entranceExit = "entrance-only";
      rules.push("Only entrance animations are defined. When elements leave, they should fade out quickly (80% of entrance duration) or disappear instantly. Don't create elaborate exit animations unless the exit carries important meaning (like confirming a deletion).");
    }
  }

  // ── Scroll behavior ────────────────────────────────────────
  const scrollDepth = lp?.scrollDepth || 0;
  if (scrollDepth > 3 && mp.animatedCount > 0) {
    philosophy.scrollBehavior = "scroll-triggered";
    rules.push("This is a long, scrolling page with animations. Scroll-triggered animations should fire when elements enter the viewport at the 15-20% threshold (not at 0%, which fires too early). Use IntersectionObserver, not scroll event listeners. Once an element has animated in, it stays. Never re-animate on scroll back up.");
  } else if (scrollDepth > 3) {
    philosophy.scrollBehavior = "static-scroll";
    rules.push("Long page without scroll animations. Content is visible immediately. This is the simpler, more accessible approach. If adding scroll animations, apply only to decorative elements, never to content the user needs to read.");
  } else {
    philosophy.scrollBehavior = "minimal";
    rules.push("Short page. Scroll behavior is minimal. Focus motion budget on interactions (hover, focus, toggle) rather than scroll effects.");
  }

  // ── Motion sequencing rules ────────────────────────────────
  const primaryDuration = Object.entries(mp.durations || {}).sort((a, b) => b[1] - a[1])[0];
  const primaryEasing = Object.entries(mp.easings || {}).sort((a, b) => b[1] - a[1])[0];

  if (primaryDuration && primaryEasing) {
    rules.push(`Motion constants: ${primaryDuration[0]} duration, ${esc(primaryEasing[0])} easing. These are the defaults. Variations: half-duration for micro-interactions (opacity, color), double-duration for layout shifts (expand, collapse, page transitions).`);
  }

  // ── Property-specific rules ────────────────────────────────
  const props = mp.properties || {};
  if (props.opacity > 0 && props.transform > 0) {
    rules.push("Opacity and transform are the primary motion properties. This is correct. Never animate width, height, top, left, or margin (these trigger layout recalculation). Use transform: translate/scale instead.");
  } else if (Object.keys(props).length > 0) {
    const animatedProps = Object.entries(props).sort((a, b) => b[1] - a[1]).map(([p]) => p).join(", ");
    rules.push(`Animated properties: ${esc(animatedProps)}. Prefer opacity and transform for performance. Avoid animating properties that trigger layout (width, height, margin, padding).`);
  }

  // ── Loop animation rules ───────────────────────────────────
  if (mp.loopAnimations > 0) {
    rules.push(`${mp.loopAnimations} looping animation(s) detected. Looping animations must respect prefers-reduced-motion. They should be subtle, ambient, and non-distracting. Users should be able to pause them. Never use looping animations on elements that require attention.`);
  }

  // ── Reduced motion choreography ────────────────────────────
  if (mp.reducedMotionSupport) {
    rules.push("prefers-reduced-motion is supported. The reduced motion version should not be 'no motion' — it should be 'essential motion only.' Replace translate/scale with opacity. Replace long transitions with instant changes. Keep meaningful state transitions (checked → unchecked) but remove decorative ones.");
  } else {
    rules.push("prefers-reduced-motion is not supported. Add this CSS as a baseline: @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; } } Then selectively restore essential transitions.");
  }

  return { philosophy, rules };
}

function esc(s) { return typeof s === "string" ? s.replace(/<[^>]*>/g, "").replace(/[<>"]/g, "").slice(0, 100) : ""; }
