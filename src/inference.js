/**
 * inference.js v2 — All 12 improvements
 * For educational and experimental purposes only.
 */

function esc(s) { return typeof s === "string" ? s.replace(/<[^>]*>/g,"").replace(/[<>"]/g,"") : ""; }

// 1. COLOR
export function inferColorPhilosophy(cp) {
  const rules=[],p={approach:"",accent:"",mood:""};
  const chr=Object.keys({...cp.textColors,...cp.bgColors}).filter(c=>{if(!c?.startsWith("#")||c.length!==7)return false;const r=parseInt(c.slice(1,3),16),g=parseInt(c.slice(3,5),16),b=parseInt(c.slice(5,7),16);return Math.max(r,g,b)-Math.min(r,g,b)>30;});
  if(chr.length<=2){p.approach="minimal";rules.push("Color is used with extreme restraint. Monochromatic with one accent. Introducing a new color requires strong justification. When in doubt, use a shade of the existing neutral scale.");}
  else if(chr.length<=5){p.approach="disciplined";rules.push("Color is purposeful. Each hue has a defined role. Never add a color without assigning it a function: action, status, category, or emphasis.");}
  else{p.approach="expressive";rules.push("Color is brand personality. Multiple hues create energy. Test every combination for WCAG contrast.");}
  const ic=Object.keys(cp.colorOnInteractive||{});
  if(ic.length===1){p.accent="reserved for actions";rules.push("One accent color reserved exclusively for interactive elements. Using it on decorative elements dilutes its meaning. A page with too many accented elements has zero emphasis.");}
  else if(ic.length<=3){p.accent="hierarchical";rules.push("Accent colors follow hierarchy: primary for most important action per viewport, secondary for supporting, tertiary for subtle states.");}
  if(cp.monochromeRatio>70){p.mood="restrained";rules.push("Visual language is predominantly neutral. Color is earned. Use it to draw the eye to exactly one thing per viewport.");}
  else if(cp.monochromeRatio>40){p.mood="balanced";rules.push("Neutrals provide structure, color provides emphasis. Saturated colors are accents, never large-area backgrounds.");}
  else{p.mood="chromatic";rules.push("Color is central to the experience. Test every combination for accessibility.");}
  if(Object.keys(cp.gradients||{}).length>0)rules.push("Gradients are vocabulary. Consistent direction. Never on body text.");
  else rules.push("Flat, solid colors. For interest, use spacing and typography, not color effects.");
  return{philosophy:p,rules};
}

// 2. TYPOGRAPHY
export function inferTypographyPhilosophy(tp) {
  const rules=[],p={system:"",hierarchy:"",personality:""};
  if(tp.fontPairCount<=1){p.system="single typeface";rules.push("One typeface does everything. Hierarchy from weight, size, spacing. This restraint IS the brand.");}
  else if(tp.fontPairCount===2){const hf=Object.entries(tp.fontsByRole.heading).sort((a,b)=>b[1]-a[1])[0]?.[0]||"";const bf=Object.entries(tp.fontsByRole.body).sort((a,b)=>b[1]-a[1])[0]?.[0]||"";p.system="paired typefaces";rules.push(`Two typefaces: ${esc(hf)} for display, ${esc(bf)} for body. Never introduce a third.`);}
  else{p.system="multi-typeface";rules.push("Multiple typefaces. Each needs a documented role. Audit for redundancy.");}
  if(tp.headingProgression.length>=3){const sizes=tp.headingProgression.map(h=>h.size);const ratios=[];for(let i=0;i<sizes.length-1;i++)ratios.push(Math.round((sizes[i]/sizes[i+1])*100)/100);const avg=ratios.length>0?ratios.reduce((a,b)=>a+b,0)/ratios.length:1;const con=ratios.every(r=>Math.abs(r-avg)<0.2);p.hierarchy=con?"mathematical":"organic";if(con&&avg>1.1)rules.push(`Headings follow ~${avg}x scale ratio. New levels must continue this progression.`);else rules.push("Heading sizes designed by feel. Match visual weight of adjacent levels.");}
  if(tp.letterSpacingByContext.headings.some(ls=>ls.startsWith("-")))rules.push("Large text uses tighter tracking. As size increases, tighten letter-spacing.");
  if(tp.casePatterns.headings.upper>tp.casePatterns.headings.sentence)rules.push("Headings uppercase. Apply consistently. Never mix on same page.");
  else rules.push("Headings sentence case. No title case. Treat headings as statements, not titles.");
  if(tp.casePatterns.buttons.upper>tp.casePatterns.buttons.sentence)rules.push("Button text uppercase for visual distinction.");
  if(tp.bodyTextMetrics.avgSize>=18){p.personality="confident";rules.push("Body text runs large. Don't shrink to fit content. Edit the content.");}
  else if(tp.bodyTextMetrics.avgSize>=16){p.personality="professional";rules.push("Standard body size. Caption text can go smaller, body stays here.");}
  else if(tp.bodyTextMetrics.avgSize>0){p.personality="dense";rules.push("Body text runs small. Compensate with generous line-height.");}
  if(tp.bodyTextMetrics.avgWidth>500&&tp.bodyTextMetrics.avgWidth<=700)rules.push("Content width well-controlled (60-75 chars). Maintain this.");
  else if(tp.bodyTextMetrics.avgWidth>700)rules.push("Lines run wide. Consider narrower measure for reading comfort.");
  const wts=Object.entries(tp.weightDistribution).sort((a,b)=>b[1]-a[1]);
  if(wts.length<=3)rules.push(`${wts.length} font weights. Each serves a purpose. Don't add without removing.`);
  return{philosophy:p,rules};
}

// 3. SPACING
export function inferSpacingPhilosophy(sp) {
  const rules=[],p={density:"",system:"",whitespace:""};
  if(sp.gridBase){p.system=`${sp.gridBase}px grid`;rules.push(`All spacing follows a ${sp.gridBase}px grid (${sp.gridAdherence}% adherence). Values that break the grid introduce visual noise.`);}
  else{p.system="organic";rules.push("Spacing by visual judgment. Match surrounding rhythm.");}
  if(sp.whitespaceRatio>60){p.whitespace="generous";rules.push("Generous whitespace is defining. Space creates breathing room and signals confidence. Never fill space because it's empty.");}
  else if(sp.whitespaceRatio>35){p.whitespace="balanced";rules.push("When in doubt, add more space rather than less.");}
  else{p.whitespace="compact";p.density="high";rules.push("Density is valued. Every pixel of padding serves a purpose.");}
  const total=sp.densityZones.dense+sp.densityZones.normal+sp.densityZones.spacious;
  if(total>0){if(sp.densityZones.spacious>total*0.4){p.density="spacious";rules.push("Components breathe with generous padding. Maintain it.");}else if(sp.densityZones.dense>total*0.5){p.density="dense";rules.push("Components tightly packed. Tool-like, efficient. Don't add padding to look nicer.");}}
  if(sp.sectionGaps.length>0){const avg=Math.round(sp.sectionGaps.reduce((a,b)=>a+b,0)/sp.sectionGaps.length);rules.push(`Sections separated by ~${avg}px. New sections maintain this rhythm.`);}
  if(sp.paddingByContext.cards.length>0){const avg=Math.round(sp.paddingByContext.cards.reduce((a,b)=>a+b,0)/sp.paddingByContext.cards.length);rules.push(`Cards use ~${avg}px internal padding. All cards share this regardless of content.`);}
  return{philosophy:p,rules};
}

// 4. MOTION
export function inferMotionPhilosophy(mp) {
  const rules=[],p={approach:mp.motionPhilosophy,intent:""};
  if(mp.motionPhilosophy==="static"){p.intent="none";rules.push("No motion. Elements appear instantly. If adding: start with 150ms ease on buttons/links.");}
  else if(mp.motionPhilosophy==="functional"){p.intent="state communication";rules.push("Motion is functional. Transitions communicate state changes. Nothing bounces. Nothing overshoots.");const dur=Object.entries(mp.durations).sort((a,b)=>b[1]-a[1])[0];if(dur)rules.push(`Primary duration ${dur[0]}. Shorter for micro-interactions, longer for layout shifts.`);const ea=Object.entries(mp.easings).sort((a,b)=>b[1]-a[1])[0];if(ea)rules.push(`Default easing ${esc(ea[0])}. Don't mix without reason.`);}
  else if(mp.motionPhilosophy==="expressive"){p.intent="delight";rules.push("Motion is expressive, part of brand personality. Orchestrate, don't randomize.");}
  else{p.intent="subtle feedback";rules.push("Subtle transitions provide feedback without drawing attention.");}
  if(mp.reducedMotionSupport)rules.push("prefers-reduced-motion respected. All new animations MUST include reduced-motion alternative.");
  else rules.push("prefers-reduced-motion NOT handled. Add it to all animations.");
  return{philosophy:p,rules};
}

// 5. VOICE
export function inferVoiceDirection(vp) {
  const rules=[],p={personality:"",formality:"",perspective:""};
  if(vp.contractionCount>3){p.formality="conversational";rules.push("Contractions used freely. Conversational voice. Continue.");}
  else if(vp.contractionCount===0&&vp.paragraphs.length>3){p.formality="formal";rules.push("Contractions avoided. Formal authority. Maintain.");}
  if(vp.jargonCount===0)rules.push("Writing avoids jargon. 'Leverage' → 'use'. 'Robust' → describe what it does.");
  else if(vp.jargonCount>3)rules.push("Corporate jargon appears. Consider whether it serves or distances.");
  if(vp.pronouns.you>vp.pronouns.we*2){p.perspective="user-centric";rules.push("Voice addresses reader directly. Every feature answers 'what does this do for YOU?'");}
  else if(vp.pronouns.we>vp.pronouns.you*2){p.perspective="company-centric";rules.push("Voice uses 'we' frequently. Balance with 'you' for benefits.");}
  else if(vp.pronouns.we>0&&vp.pronouns.you>0){p.perspective="partnership";rules.push("Balanced 'we' and 'you'. If a sentence has 'we', next connects to 'you'.");}
  else{p.perspective="neutral";rules.push("Avoids personal pronouns. Institutional tone.");}
  if(vp.sentenceLengths.length>0){const avg=Math.round(vp.sentenceLengths.reduce((a,b)=>a+b,0)/vp.sentenceLengths.length);if(avg<12)rules.push("Short punchy sentences. Keep under 15 words.");else if(avg<20)rules.push("Moderate sentences. Aim 12-18 words. Vary short and long.");else rules.push("Long sentences. Ensure followable on first read.");}
  const cl=vp.ctas.map(c=>c.toLowerCase());
  if(cl.some(c=>/free|try|explore|learn/.test(c)))rules.push("Low-commitment CTAs. Product sells itself. Keep invitation gentle.");
  else if(cl.some(c=>/buy|subscribe|sign up/.test(c)))rules.push("Direct CTAs. Clear about action and outcome.");
  const al=vp.ctas.length>0?vp.ctas.reduce((a,c)=>a+c.split(/\s+/).length,0)/vp.ctas.length:0;
  if(al>0&&al<=2)rules.push("Ultra-short CTAs (1-2 words). Every word earns its place.");
  else if(al<=4)rules.push("Concise CTAs. Action and outcome in one phrase.");
  if(vp.positiveFraming>vp.negativeFraming*2)rules.push("Positive framing. Talk about what users GAIN, not what they AVOID.");
  if(vp.activeVoice>vp.passiveVoice*3)rules.push("Strongly active voice. Keep it. Passive only when actor unknown.");
  const traits=[];
  if(p.formality==="conversational")traits.push("conversational");if(p.formality==="formal")traits.push("authoritative");
  if(vp.toneSignals.technical>2)traits.push("technical");if(vp.toneSignals.playful>2)traits.push("playful");if(vp.jargonCount===0)traits.push("plain-spoken");
  p.personality=traits.length>0?traits.join(", "):"neutral";
  return{philosophy:p,rules};
}

// 6. COMPONENT
export function inferComponentPhilosophy(cp) {
  const rules=[],p={style:"",elevation:"",borders:""};
  const vc=new Set(cp.buttons.variants.map(v=>v.bg)).size;
  if(vc>=3)rules.push("3+ button tiers: primary (filled), secondary (ghost), tertiary (text). Every button fits a tier.");
  else if(vc===2)rules.push("Two button styles. Primary = accent. Use for ONE action per screen.");
  if(cp.buttons.hasGhostButtons)rules.push("Ghost buttons for available-but-not-emphasized actions.");
  if(cp.buttons.hasIconButtons)rules.push("Icon-only buttons MUST have aria-label.");
  const{small,medium,large,pill,sharp}=cp.radiusPattern;const tr=small+medium+large+pill+sharp;
  if(tr>0){if(sharp>tr*0.6){p.style="angular";rules.push("Sharp corners. Structured, architectural.");}else if(medium>tr*0.3){p.style="soft";rules.push("Moderate rounding. Approachable without childish.");}else if(large+pill>tr*0.3){p.style="rounded";rules.push("Generous rounding. Friendly. Don't mix sharp and rounded on same type.");}}
  if(cp.elevationLevels===0){p.elevation="flat";rules.push("No shadows. Don't add them to 'make things pop'.");}
  else if(cp.elevationLevels<=3){p.elevation="structured";rules.push("Clear elevation: 0=inline, 1=cards, 2=overlays.");}
  else{p.elevation="layered";rules.push("Rich depth. Shadow intensity correlates with z-index.");}
  if(cp.borderUsage.subtle>cp.borderUsage.solid*3){p.borders="subtle";rules.push("Borders subtle (1px, light). Separate without dividing.");}
  else if(cp.borderUsage.none>(cp.borderUsage.subtle+cp.borderUsage.solid)*2){p.borders="minimal";rules.push("Borders mostly absent. Separation from spacing and backgrounds.");}
  if(cp.cards.uniform)rules.push("Cards share consistent styling. New types inherit base, customize content only.");
  if(cp.navigation.type==="sticky")rules.push("Sticky nav. Keep compact. Every pixel steals from content.");
  if(cp.navigation.hasCTA)rules.push("Nav includes CTA. One is enough. Don't add more.");
  return{philosophy:p,rules};
}

// 7. LAYOUT
export function inferLayoutDirection(lp) {
  const rules=[],p={structure:"",hero:"",flow:""};
  if(lp.hasHero&&lp.heroStyle){if(lp.heroStyle.isFullScreen){p.hero="immersive";rules.push("Full-viewport hero. Don't clutter with multiple messages.");}
  else if(lp.heroStyle.hasCTA&&lp.heroStyle.hasHeadline){p.hero="conversion-focused";rules.push("Hero = headline + CTA. Nothing else competes.");}
  if(lp.heroStyle.hasMedia)rules.push("Hero pairs text with media. Media supports message. If it needs explaining, wrong media.");}
  if(lp.pageFlow.length>=3){const n=lp.pageFlow.filter(s=>s.heading).map(s=>s.heading);if(n.length>=3){p.flow="narrative";rules.push(`Page narrative: ${n.slice(0,5).map(s=>`"${esc(s)}"`).join(" → ")}. New pages follow similar arc.`);}}
  if(lp.containerWidth)rules.push(`Content constrained to ${esc(lp.containerWidth)}. Don't break out unless deliberate full-bleed.`);
  if(lp.contentAlignment==="center")rules.push("Center-aligned. For content-heavy, consider left for readability.");
  else rules.push("Left-aligned. Center reserved for hero headlines, CTAs, page titles. Don't center paragraphs.");
  if(lp.scrollDepth>5){p.structure="long-form";rules.push("Long page. Each scroll reveals something new. Don't repeat.");}
  else if(lp.scrollDepth<=2){p.structure="compact";rules.push("Compact page. Every element justifies its presence.");}
  return{philosophy:p,rules};
}

// 8. ACCESSIBILITY
export function inferA11yDirection(a) {
  const rules=[],p={stance:"",level:""};
  if(a.contrastIssues===0&&a.missingAlt===0&&a.focusVisible&&a.skipLink&&a.headingOrderCorrect){p.stance="first-class";p.level="AA";rules.push("Accessibility is first-class. Every new feature must meet these standards before shipping.");}
  else{p.stance="needs attention";if(a.contrastIssues>0)rules.push(`${a.contrastIssues} contrast issues. Fix before adding features.`);if(a.missingAlt>0)rules.push(`${a.missingAlt} images missing alt.`);if(!a.focusVisible)rules.push("No focus styles defined.");if(!a.skipLink)rules.push("No skip link.");if(!a.headingOrderCorrect)rules.push("Heading levels skip.");}
  if(a.formLabels.unlabeled>0)rules.push(`${a.formLabels.unlabeled} inputs lack labels. Placeholder is NOT a label.`);
  if(!a.reducedMotion)rules.push("prefers-reduced-motion not supported. Add it.");
  rules.push("Test with a screen reader. Navigate with keyboard only.");
  return{philosophy:p,rules};
}

// 9. RESPONSIVE
export function inferResponsiveDirection(rp) {
  const rules=[],p={strategy:"",approach:""};
  if(rp.mobileFirst&&!rp.desktopFirst){p.strategy="mobile-first";rules.push("Mobile-first (min-width). Base = smallest screen. Desktop = enhancement.");}
  else if(rp.desktopFirst){p.strategy="desktop-first";rules.push("Desktop-first (max-width). Consider migrating to mobile-first.");}
  else if(rp.mobileFirst&&rp.desktopFirst){p.strategy="mixed";rules.push("Mixed queries. Standardize to one strategy.");}
  const bps=Object.entries(rp.breakpoints).sort((a,b)=>parseInt(a[0])-parseInt(b[0]));
  if(bps.length>0){p.approach=`${bps.length} breakpoints`;rules.push(`Breakpoints: ${bps.map(([px])=>px+"px").join(", ")}. Don't add without strong justification.`);}
  if(rp.fluidType||rp.clampUsage>0)rules.push("Fluid typography (clamp/vw). Text scales smoothly. Continue clamp() for responsive sizing.");
  rules.push("Mobile is not smaller desktop. Touch targets 44x44px. Content hierarchy may change, not just stack.");
  return{philosophy:p,rules};
}

// 10. ERROR/EMPTY/LOADING
export function inferStatePhilosophy(sp) {
  const rules=[],p={errors:"",emptyStates:"",loading:""};
  if(sp.errors.messages.length>0){p.errors=sp.errors.tone;
    if(sp.errors.tone==="apologetic")rules.push("Errors are apologetic. Continue but also tell users what to do next.");
    else if(sp.errors.tone==="instructive")rules.push("Errors are instructive. Every error names the problem AND the fix.");
    else if(sp.errors.tone==="direct")rules.push("Errors are direct. Consider adding brief explanation of why.");
    else rules.push("Error messages have no consistent tone. Establish one: errors are conversations, not warnings.");
  }else rules.push("No error patterns detected. When building: errors are conversations. Every error names the problem and fix. Same voice as the product.");
  if(sp.emptyStates.found){if(sp.emptyStates.hasIllustration&&sp.emptyStates.hasCTA){p.emptyStates="opportunity";rules.push("Empty states = opportunities. Illustration + CTA. Show what this space could become.");}
  else if(sp.emptyStates.hasCTA){p.emptyStates="action-oriented";rules.push("Empty states point to action. Keep focused on single next step.");}
  else{p.emptyStates="informational";rules.push("Empty states exist but lack CTAs. Add a clear action. 'Nothing here yet' is never enough.");}}
  else rules.push("No empty state patterns. When building: one clear action. No sad illustrations. Show what this space could become.");
  if(sp.loading.pattern==="skeleton"){p.loading="skeleton";rules.push("Skeleton screens for loading. Best pattern. Never fall back to spinners for content loads.");}
  else if(sp.loading.pattern==="spinner"){p.loading="spinner";rules.push("Spinners used. Consider skeleton screens for content loads. Keep spinners for indeterminate actions.");}
  else rules.push("No loading patterns. Use skeletons for content, spinners for actions, progress bars for uploads.");
  return{philosophy:p,rules};
}

// 11. VISUAL HIERARCHY
export function inferVisualHierarchy(vh,cp) {
  const rules=[],p={distribution:"",primary:""};
  const total=vh.weightDistribution.top+vh.weightDistribution.middle+vh.weightDistribution.bottom;
  if(total>0){const topPct=Math.round(vh.weightDistribution.top/total*100);
    if(topPct>60){p.distribution="top-heavy";rules.push("Visual weight concentrated at top. Hero demands attention. Below-fold works harder.");}
    else if(topPct>40){p.distribution="balanced";rules.push("Visual weight distributed evenly. Ensure one element per section is clearly primary.");}
    else{p.distribution="progressive";rules.push("Weight builds as you scroll. Narrative momentum. Maintain the crescendo.");}}
  if(vh.primaryAction){p.primary=vh.primaryAction.text;rules.push(`Primary action "${esc(vh.primaryAction.text)}" must remain most prominent button. Never let another outweigh it.`);
    if(vh.secondaryActions.length>0)rules.push(`Secondary actions (${vh.secondaryActions.map(a=>`"${esc(a.text)}"`).join(", ")}) must be visually subordinate.`);}
  if(vh.prominentElements.length>0){const af=vh.prominentElements.filter(e=>e.zone==="top");
    if(af.length>5)rules.push(`${af.length} prominent elements above fold. May create competition. Reduce to 3-4.`);
    else if(af.length<=3)rules.push("Above-fold focused. Few prominent elements, clear hierarchy. Maintain restraint.");}
  rules.push("Contrast ladder: highest for primary actions, medium for content, lowest for chrome. Never invert.");
  return{philosophy:p,rules};
}

// 12. CONTENT FORMULA
export function inferContentFormula(vp,lp) {
  const rules=[],p={formula:"unknown",arc:""};
  const headings=vp.headings.map(h=>h.text.toLowerCase());
  const hasProblem=headings.some(h=>/problem|challenge|struggle|pain|why|tired/i.test(h));
  const hasSolution=headings.some(h=>/solution|how|introducing|meet|built for/i.test(h));
  const hasProof=headings.some(h=>/testimonial|review|case stud|trusted|loved by/i.test(h));
  const hasFeatures=headings.some(h=>/feature|benefit|what you get|capabilit/i.test(h));
  const hasPricing=headings.some(h=>/pricing|plan|tier/i.test(h));
  if(hasProblem&&hasSolution){p.formula="problem-solution";rules.push("Problem → Solution structure. Lead with pain, name it specifically, present product as answer.");}
  else if(hasFeatures&&hasProof){p.formula="feature-proof";rules.push("Feature → Proof structure. Every feature claim has adjacent proof point.");}
  else if(hasFeatures){p.formula="feature-led";rules.push("Feature-led. Consider adding user stories or social proof for emotional resonance.");}
  const arc=[];if(lp.hasHero)arc.push("hook");if(hasFeatures)arc.push("features");if(hasProof)arc.push("proof");if(hasPricing)arc.push("pricing");
  if(arc.length>=3){p.arc=arc.join(" → ");rules.push(`Page arc: ${arc.join(" → ")}. New pages follow this sequence.`);}
  const fc={declarative:0,question:0,command:0};
  for(const h of headings){if(h.endsWith("?"))fc.question++;else if(/^(get|start|try|build|create|discover)/.test(h))fc.command++;else fc.declarative++;}
  const dom=Object.entries(fc).sort((a,b)=>b[1]-a[1])[0];
  if(dom&&dom[1]>2)rules.push(`Headings primarily ${dom[0]}. Maintain for consistency.`);
  return{philosophy:p,rules};
}

// 13. COMPOSITION
export function inferCompositionPhilosophy(comp) {
  const rules=[],p={symmetry:comp.symmetry,grid:"",rhythm:""};
  if(comp.symmetry==="symmetrical")rules.push("Symmetrical composition. Center-axis creates balance. Break only for deliberate emphasis.");
  else if(comp.symmetry==="asymmetrical")rules.push("Asymmetrical composition. Off-center creates dynamism. The asymmetry is intentional.");
  else rules.push("Mixed symmetry. Center for marketing sections, left for content.");
  if(comp.fullBleedSections>comp.containedSections)rules.push("Content goes edge-to-edge. Full-bleed is default.");
  else if(comp.containedSections>comp.fullBleedSections*2)rules.push("Content contained within max-width. Full-bleed reserved for deliberate moments.");
  if(comp.sectionAlternation)rules.push("Sections alternate backgrounds. This creates rhythm. Maintain the pattern.");
  const cols=Object.entries(comp.columnUsage).sort((a,b)=>b[1]-a[1]);
  if(cols.length>0){p.grid=`${cols[0][0]}-column dominant`;rules.push(`${cols[0][0]}-column grid most common. Use as default. Other column counts are exceptions.`);}
  if(comp.maxContentWidth>0)rules.push(`Max content width ${comp.maxContentWidth}px. Respect for all text content.`);
  return{philosophy:p,rules};
}

// 14. ICONOGRAPHY
export function inferIconographyDirection(ip) {
  const rules=[],p={style:ip.style,labeling:"",system:""};
  if(ip.count===0){rules.push("No icons detected. If adding: one style (outlined or filled), never mix. Every icon-only element gets aria-label.");return{philosophy:p,rules};}
  if(ip.style==="outlined")rules.push("Icons outlined (stroke). Light, modern feel. Match stroke weight.");
  else if(ip.style==="filled")rules.push("Icons filled (solid). Bold, confident. Maintain consistent optical size.");
  else if(ip.style==="mixed")rules.push("Icon styles mixed. Inconsistency. Standardize: outlined for UI, filled for emphasis.");
  if(ip.consistent){p.system="consistent";rules.push("Icon sizes consistent (2-3 sizes). Maintain: 16px inline, 20-24px UI, 32-48px features.");}
  else{p.system="varied";rules.push("Icon sizes vary. Standardize to 2-3 sizes.");}
  if(ip.hasLabels>ip.iconOnly*2){p.labeling="labeled";rules.push("Icons paired with text labels. Continue. Icon-only is last resort.");}
  else if(ip.iconOnly>ip.hasLabels*2){p.labeling="icon-only";rules.push("Many icons without text. Ensure aria-label and universal understanding.");}
  return{philosophy:p,rules};
}

// 15. IMAGERY
export function inferImageryPhilosophy(img) {
  const rules=[],p={style:"",treatment:"",usage:""};
  if(img.count===0){rules.push("No images. Text-first design. Don't add images as decoration.");return{philosophy:p,rules};}
  if(img.treatments.rounded>img.treatments.sharp*2){p.treatment="rounded";rules.push("Images rounded. Same border-radius for all.");}
  else if(img.treatments.sharp>img.treatments.rounded*2){p.treatment="sharp";rules.push("Images sharp corners. Editorial feel. Don't round.");}
  if(img.treatments.circular>0)rules.push("Circular images for people/avatars only.");
  if(img.fullBleed>img.contained){p.usage="full-bleed";rules.push("Images go edge-to-edge. Creates immersion.");}
  else{p.usage="contained";rules.push("Images contained within content width. Don't let them break out.");}
  if(img.hasOverlayText>0)rules.push("Text overlays images. Ensure contrast. Use semi-transparent overlay.");
  else rules.push("Text and images separated. Safer approach.");
  if(img.placementPatterns.hero>0)rules.push("Hero images are prominent. High-quality, intentional. Never stock.");
  if(img.placementPatterns.card>img.placementPatterns.inline)rules.push("Images in cards. Consistent aspect ratios across card images.");
  if(img.decorativeCount>img.contentCount){p.style="decorative";rules.push("Most images decorative. Keep subtle.");}
  else{p.style="content";rules.push("Images carry content meaning. Every image adds information text alone doesn't.");}
  return{philosophy:p,rules};
}

// 16. MICRO-INTERACTIONS
export function inferMicroInteractions(mp,cp) {
  const rules=[];
  const bt=mp.transitionsByContext.buttons;
  if(bt.length>0){if(bt.some(t=>t.includes("background")||t.includes("all")))rules.push("Buttons change background on hover. Hover = confirmation of interactivity. Maintain across all variants.");
    if(bt.some(t=>t.includes("transform")))rules.push("Buttons have transform on hover. Keep subtle (< 1.05x scale).");
    if(bt.some(t=>t.includes("shadow")))rules.push("Buttons gain shadow on hover. 'Lifting' effect. Use consistently.");}
  else rules.push("No button hover transitions. Add subtle feedback: darken background 10% or add light shadow.");
  if(mp.transitionsByContext.links.length>0&&mp.transitionsByContext.links.some(t=>t.includes("color")))rules.push("Links change color on hover. If no underlines, color change is only signal. Make it obvious.");
  if(mp.focusTransitions>0)rules.push("Focus states transitioned. Thoughtful. Match timing with hover transitions.");
  if(mp.hoverTransitions>20)rules.push("Hover transitions widespread. Every interactive element responds. Maintain completeness.");
  else if(mp.hoverTransitions>0&&mp.hoverTransitions<10)rules.push("Some elements have hover, others don't. Add feedback to ALL interactive elements or remove from all.");
  return{rules};
}

// 17. BRAND ARCHETYPE
export function classifyArchetype(allInf) {
  const s={sage:0,creator:0,ruler:0,hero:0,explorer:0,caregiver:0,jester:0,everyman:0,lover:0,magician:0,rebel:0,innocent:0};
  if(allInf.color.philosophy.approach==="minimal"){s.ruler+=2;s.sage+=2;}if(allInf.color.philosophy.mood==="chromatic"){s.jester+=2;s.creator+=1;}
  if(allInf.typography.philosophy.system==="single typeface"){s.ruler+=2;s.sage+=1;}if(allInf.typography.philosophy.personality==="confident"){s.hero+=2;s.ruler+=1;}
  if(allInf.spacing.philosophy.whitespace==="generous"){s.ruler+=1;s.creator+=2;}if(allInf.spacing.philosophy.density==="dense"){s.sage+=2;}
  if(allInf.motion.philosophy.approach==="functional"){s.sage+=2;s.ruler+=1;}if(allInf.motion.philosophy.approach==="expressive"){s.creator+=2;s.magician+=2;}
  if(allInf.voice.philosophy.formality==="conversational"){s.everyman+=2;s.jester+=1;}if(allInf.voice.philosophy.formality==="formal"){s.ruler+=2;}
  if(allInf.voice.philosophy.personality?.includes("technical"))s.sage+=3;if(allInf.voice.philosophy.personality?.includes("playful"))s.jester+=3;
  if(allInf.voice.philosophy.personality?.includes("plain-spoken")){s.everyman+=2;s.innocent+=1;}if(allInf.voice.philosophy.perspective==="user-centric"){s.caregiver+=2;}
  if(allInf.component.philosophy.elevation==="flat"){s.sage+=1;}if(allInf.component.philosophy.style==="rounded"){s.innocent+=2;}if(allInf.component.philosophy.style==="angular"){s.ruler+=2;}
  if(allInf.a11y.philosophy.stance==="first-class"){s.caregiver+=2;}
  const desc={sage:"The Sage — values knowledge, expertise, truth",creator:"The Creator — values innovation, self-expression, craft",ruler:"The Ruler — values control, stability, order",hero:"The Hero — values achievement, mastery, courage",explorer:"The Explorer — values freedom, discovery",caregiver:"The Caregiver — values service, protection",jester:"The Jester — values joy, humor",everyman:"The Everyman — values belonging, honesty",lover:"The Lover — values beauty, intimacy",magician:"The Magician — values transformation, vision",rebel:"The Rebel — values liberation, disruption",innocent:"The Innocent — values simplicity, trust"};
  const sorted=Object.entries(s).sort((a,b)=>b[1]-a[1]);
  return{primary:{name:sorted[0][0],score:sorted[0][1],description:desc[sorted[0][0]]},secondary:{name:sorted[1][0],score:sorted[1][1],description:desc[sorted[1][0]]},scores:s};
}

// 18. BRAND SYNTHESIS
export function synthesizeBrand(allInf,identity,vp,lp,archetype) {
  const rules=[],brand={essence:"",values:[],personality:[],positioning:"",audience:"",differentiators:[]};
  const signals=[];
  if(allInf.color.philosophy.mood==="restrained")signals.push({trait:"restraint",w:3});if(allInf.color.philosophy.mood==="chromatic")signals.push({trait:"vibrancy",w:3});
  if(allInf.spacing.philosophy.whitespace==="generous")signals.push({trait:"confidence",w:2});if(allInf.spacing.philosophy.density==="dense")signals.push({trait:"efficiency",w:2});
  if(allInf.typography.philosophy.personality==="confident")signals.push({trait:"authority",w:2});if(allInf.voice.philosophy.formality==="conversational")signals.push({trait:"approachability",w:2});
  if(allInf.voice.philosophy.formality==="formal")signals.push({trait:"professionalism",w:2});if(allInf.motion.philosophy.approach==="functional")signals.push({trait:"purpose",w:1});
  if(allInf.a11y.philosophy.stance==="first-class")signals.push({trait:"care",w:2});
  const ts={};for(const s of signals)ts[s.trait]=(ts[s.trait]||0)+s.w;
  const top=Object.entries(ts).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([t])=>t);
  brand.essence=`${archetype.primary.description.split(" — ")[1]||archetype.primary.description}. The design expresses ${top.join(", ")}.`;
  brand.values=top;brand.personality=allInf.voice.philosophy.personality?allInf.voice.philosophy.personality.split(", "):[];
  const ctas=vp.ctas.map(c=>c.toLowerCase());
  if(ctas.some(c=>/free|try|demo/.test(c))){brand.positioning="product-led growth";rules.push("Users try before committing. Remove friction.");}
  else if(ctas.some(c=>/contact|talk|schedule/.test(c))){brand.positioning="sales-led";rules.push("Goal is conversation, not close. Content educates.");}
  else if(ctas.some(c=>/buy|purchase/.test(c))){brand.positioning="direct commerce";rules.push("Shortest path to purchase.");}
  else brand.positioning="content-led";
  if(vp.toneSignals.technical>3){brand.audience="technical users";rules.push("Audience is technical. Precise language. Code examples. Respect time.");}
  else if(vp.toneSignals.informal>3){brand.audience="general consumers";rules.push("Broad audience. No technical assumptions. Visual clarity.");}
  else{brand.audience="professional users";rules.push("Professional but not necessarily technical. Clear, confident.");}
  if(allInf.spacing.philosophy.whitespace==="generous")brand.differentiators.push("generous whitespace");
  if(allInf.typography.philosophy.system==="single typeface")brand.differentiators.push("typographic restraint");
  if(allInf.color.philosophy.approach==="minimal")brand.differentiators.push("minimal color");
  if(allInf.motion.philosophy.approach==="functional")brand.differentiators.push("functional motion only");
  if(allInf.a11y.philosophy.stance==="first-class")brand.differentiators.push("accessibility first-class");
  rules.push("This is what the brand IS. If a decision doesn't feel like it belongs, it doesn't ship.");
  return{brand,rules};
}

// 19. RELATIONSHIPS
export function inferRelationships(allInf) {
  const rules=[];
  if(allInf.color.philosophy.approach==="minimal"&&allInf.typography.philosophy.system==="single typeface")rules.push("COLOR × TYPE: Both use extreme restraint. Never add new color AND new font simultaneously.");
  if(allInf.spacing.philosophy.whitespace==="generous"&&allInf.typography.philosophy.personality==="confident")rules.push("SPACE × TYPE: Generous whitespace + large text = quiet authority. If you tighten spacing, reduce type proportionally.");
  if(allInf.spacing.philosophy.density==="dense"&&allInf.typography.philosophy.personality==="dense")rules.push("SPACE × TYPE: Both dense. Same goal: show more. Don't loosen one without the other.");
  if(allInf.motion.philosophy.approach==="functional"&&allInf.component.philosophy.elevation==="flat")rules.push("MOTION × DEPTH: Flat in space and time. Don't add shadow OR bouncy animation.");
  if(allInf.color.philosophy.mood==="restrained"&&allInf.motion.philosophy.approach==="functional")rules.push("COLOR × MOTION: Both restrained. Accent and transition are only 'life'. Protect their scarcity.");
  if(allInf.voice.philosophy.formality==="conversational"&&allInf.layout.philosophy.structure==="long-form")rules.push("VOICE × LAYOUT: Conversational on long page. Scroll is a conversation. Sections build like paragraphs.");
  if(allInf.a11y.philosophy.stance==="first-class")rules.push("A11Y × ALL: Every new component, animation, color tested for keyboard, screen reader, contrast BEFORE visual review.");
  if(rules.length===0)rules.push("No strong cross-system patterns. Document how changes in one system affect others.");
  return{rules};
}

// 20. GUARDRAILS
export function generateGuardrails(allInf,archetype) {
  const dos=[],donts=[];
  if(allInf.color.philosophy.accent==="reserved for actions"){dos.push("Use accent on exactly one interactive element per viewport");donts.push("Use accent on decorative elements, backgrounds, or borders");}
  if(allInf.color.philosophy.approach==="minimal")donts.push("Introduce a new hue without removing an existing one");
  if(allInf.typography.philosophy.system==="single typeface")donts.push("Add a second typeface under any circumstance");
  if(allInf.typography.philosophy.system==="paired typefaces")donts.push("Add a third typeface or swap heading/body roles");
  dos.push("Let type hierarchy do the heavy lifting: size, weight, spacing");
  if(allInf.spacing.philosophy.whitespace==="generous"){dos.push("When crowded, add space before adding separators");donts.push("Fill empty space with decorative elements");}
  if(allInf.spacing.philosophy.system.includes("grid"))dos.push(`Keep all spacing on the ${allInf.spacing.philosophy.system}`);
  if(allInf.motion.philosophy.approach==="functional"){dos.push("Use transitions only to confirm state changes");donts.push("Add bouncing, wiggling, or purely decorative animations");}
  if(allInf.voice.philosophy.formality==="conversational"){dos.push("Write like explaining to a smart friend");donts.push("Use jargon: leverage, synergy, paradigm, robust, cutting-edge");}
  if(allInf.voice.philosophy.perspective==="user-centric")dos.push("Frame every feature as a user benefit");
  if(allInf.component.philosophy.elevation==="flat")donts.push("Add drop shadows to make things 'pop'");
  if(allInf.component.philosophy.borders==="minimal")donts.push("Add borders for visual interest — use spacing");
  dos.push("Test every feature with keyboard navigation before visual review");donts.push("Ship interactive elements without visible focus state");
  donts.push("Center-align paragraphs longer than 3 lines");donts.push("Use more than one exclamation mark per page");donts.push("Copy a competitor's design language");
  if(archetype.primary.name==="sage")dos.push("Lead with knowledge and clarity");
  if(archetype.primary.name==="ruler")dos.push("Maintain visual consistency above novelty");
  if(archetype.primary.name==="creator")dos.push("Give users tools to express themselves");
  if(archetype.primary.name==="hero")dos.push("Show users what they can achieve");
  return{dos,donts};
}

// 21. CREATIVE BRIEF
export function generateCreativeBrief(allInf,brand,archetype) {
  const lines=[];
  lines.push(`You're building for a brand that ${brand.brand.essence.split(".")[0].toLowerCase()}.`);lines.push("");
  if(brand.brand.values.length>0)lines.push(`Core values: ${brand.brand.values.join(", ")}. Every decision reinforces these.`);lines.push("");
  lines.push(`This brand is ${archetype.primary.description.split(" — ")[1]||"purposeful"}.${archetype.secondary?` It also channels ${archetype.secondary.description.split(" — ")[1]||"thoughtfulness"}.`:""}`);lines.push("");
  const vt=[];
  if(allInf.color.philosophy.mood==="restrained")vt.push("color is a reward, not a default");
  if(allInf.spacing.philosophy.whitespace==="generous")vt.push("empty space signals confidence");
  if(allInf.typography.philosophy.personality==="confident")vt.push("large text commands attention");
  if(allInf.component.philosophy.elevation==="flat")vt.push("depth comes from content, not decoration");
  if(allInf.motion.philosophy.approach==="functional")vt.push("motion serves function, never delight alone");
  if(vt.length>0){lines.push(`Visually: ${vt.join(". ")}. When unsure whether to add an element, remove one instead.`);lines.push("");}
  if(allInf.voice.philosophy.personality){lines.push(`Voice is ${allInf.voice.philosophy.personality}. ${allInf.voice.philosophy.perspective==="user-centric"?"User is always the subject.":""}`);lines.push("");}
  lines.push("Design is direction, not decoration. Every choice serves a purpose. If you can't explain why, simplify.");
  return lines.join("\n");
}

// MASTER
export function runInference(data) {
  const color=inferColorPhilosophy(data.colorPatterns);const typography=inferTypographyPhilosophy(data.typographyPatterns);const spacing=inferSpacingPhilosophy(data.spacingPatterns);const motion=inferMotionPhilosophy(data.motionPatterns);const voice=inferVoiceDirection(data.voicePatterns);const component=inferComponentPhilosophy(data.componentPatterns);const layout=inferLayoutDirection(data.layoutPatterns);const a11y=inferA11yDirection(data.a11yPatterns);const responsive=inferResponsiveDirection(data.responsivePatterns);
  const allInf={color,typography,spacing,motion,voice,component,layout,a11y,responsive};
  const defState={errors:{messages:[],styling:null,tone:"unknown"},emptyStates:{found:false,hasIllustration:false,hasCTA:false,texts:[]},loading:{skeletons:0,spinners:0,progressBars:0,pattern:"unknown"},success:{toasts:0},tooltipTexts:[],confirmDialogs:0};
  const defVH={weightDistribution:{top:0,middle:0,bottom:0},primaryAction:null,secondaryActions:[],prominentElements:[]};
  const defComp={symmetry:"unknown",alignment:{left:0,center:0,right:0},columnUsage:{},fullBleedSections:0,containedSections:0,verticalRhythm:[],sectionAlternation:false,maxContentWidth:0,gutterSizes:{}};
  const defIcon={style:"unknown",count:0,sizes:{},strokeWidths:{},hasLabels:0,iconOnly:0,consistent:true,svgStyles:{filled:0,outlined:0,duotone:0}};
  const defImg={count:0,treatments:{rounded:0,sharp:0,circular:0},objectFits:{},hasOverlayText:0,decorativeCount:0,contentCount:0,fullBleed:0,contained:0,placementPatterns:{hero:0,inline:0,background:0,avatar:0,card:0}};
  allInf.states=inferStatePhilosophy(data.statePatterns||defState);
  allInf.hierarchy=inferVisualHierarchy(data.visualHierarchy||defVH,data.componentPatterns);
  allInf.contentFormula=inferContentFormula(data.voicePatterns,data.layoutPatterns);
  allInf.composition=inferCompositionPhilosophy(data.compositionPatterns||defComp);
  allInf.iconography=inferIconographyDirection(data.iconPatterns||defIcon);
  allInf.imagery=inferImageryPhilosophy(data.imagePhilosophy||defImg);
  allInf.microInteractions=inferMicroInteractions(data.motionPatterns,data.componentPatterns);
  const archetype=classifyArchetype(allInf);const brand=synthesizeBrand(allInf,data.identity,data.voicePatterns,data.layoutPatterns,archetype);
  const relationships=inferRelationships(allInf);const guardrails=generateGuardrails(allInf,archetype);const creativeBrief=generateCreativeBrief(allInf,brand,archetype);
  return{...allInf,archetype,brand,relationships,guardrails,creativeBrief};
}
