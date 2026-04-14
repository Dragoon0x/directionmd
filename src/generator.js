/**
 * generator.js — DIRECTION.md generator v3 (all features)
 * For educational and experimental purposes only.
 */

export function generateDirectionMd(data, inf, extras = {}) {
  const l=[]; const ln=(t="")=>l.push(t); const hr=()=>ln("---");
  const name=esc(data.identity?.ogSiteName||data.identity?.title?.split(/[|\-–—]/)[0]?.trim()||"Unknown");

  ln("# DIRECTION.md"); ln();
  ln(`> Source: \`${esc(data.url)}\``);
  ln(`> Extracted: ${new Date().toISOString().split("T")[0]}`);
  if(data._crawl) ln(`> Converged from ${data._crawl.pageCount} pages`);
  ln(`> For educational and experimental purposes only.`); ln();
  ln(`This document captures the creative direction behind **${name}**. Not values. Not implementations. The WHY behind every design decision.`); ln(); hr(); ln();

  // Brand Essence
  section(ln,hr,"Brand Essence",inf.brand,b=>{
    if(b.brand.essence){ln(b.brand.essence);ln();}
    if(b.brand.values.length>0)ln(`**Core values:** ${b.brand.values.join(", ")}`);
    if(b.brand.personality.length>0)ln(`**Personality:** ${b.brand.personality.join(", ")}`);
    if(b.brand.positioning)ln(`**Positioning:** ${b.brand.positioning}`);
    if(b.brand.audience)ln(`**Audience:** ${b.brand.audience}`);
    if(b.brand.differentiators.length>0){ln();ln("**Distinctive:**");for(const d of b.brand.differentiators)ln(`- ${d}`);}
    ln();for(const r of b.rules){ln(r);ln();}
  });

  // Archetype
  if(inf.archetype){ln("## Brand Archetype");ln();ln(`**Primary:** ${inf.archetype.primary.description}`);if(inf.archetype.secondary)ln(`**Secondary:** ${inf.archetype.secondary.description}`);ln();hr();ln();}

  // Core 9 direction sections
  dir(ln,hr,"Color Direction",inf.color,[["Approach",inf.color.philosophy.approach],["Accent",inf.color.philosophy.accent],["Mood",inf.color.philosophy.mood]]);
  dir(ln,hr,"Typography Direction",inf.typography,[["System",inf.typography.philosophy.system],["Hierarchy",inf.typography.philosophy.hierarchy],["Feel",inf.typography.philosophy.personality]]);
  dir(ln,hr,"Spacing Direction",inf.spacing,[["System",inf.spacing.philosophy.system],["Whitespace",inf.spacing.philosophy.whitespace],["Density",inf.spacing.philosophy.density]]);
  dir(ln,hr,"Motion Direction",inf.motion,[["Approach",inf.motion.philosophy.approach],["Intent",inf.motion.philosophy.intent]]);
  dir(ln,hr,"Voice & Content Direction",inf.voice,[["Personality",inf.voice.philosophy.personality],["Register",inf.voice.philosophy.formality],["Perspective",inf.voice.philosophy.perspective]]);
  dir(ln,hr,"Component Direction",inf.component,[["Shape",inf.component.philosophy.style],["Elevation",inf.component.philosophy.elevation],["Borders",inf.component.philosophy.borders]]);
  dir(ln,hr,"Layout Direction",inf.layout,[["Structure",inf.layout.philosophy.structure],["Hero",inf.layout.philosophy.hero],["Flow",inf.layout.philosophy.flow]]);

  // #7 - A11y as direction (upgraded)
  if(extras.a11yPhilosophy){
    const ap=extras.a11yPhilosophy;
    ln("## Accessibility Direction");ln();
    if(ap.philosophy.approach)ln(`**Approach:** ${ap.philosophy.approach}`);
    if(ap.philosophy.errorRecovery)ln(`**Error recovery:** ${ap.philosophy.errorRecovery}`);
    if(ap.philosophy.focusManagement)ln(`**Focus management:** ${ap.philosophy.focusManagement}`);
    if(ap.philosophy.inclusionLevel)ln(`**Inclusion level:** ${ap.philosophy.inclusionLevel}`);
    ln();for(const r of ap.rules){ln(r);ln();}hr();ln();
  } else {
    dir(ln,hr,"Accessibility Direction",inf.a11y,[["Stance",inf.a11y.philosophy.stance],["Target",inf.a11y.philosophy.level?"WCAG "+inf.a11y.philosophy.level:""]]);
  }

  dir(ln,hr,"Responsive Direction",inf.responsive,[["Strategy",inf.responsive.philosophy.strategy],["Breakpoints",inf.responsive.philosophy.approach]]);

  // Extended inference sections
  dir(ln,hr,"Error, Empty & Loading States",inf.states,[["Errors",inf.states.philosophy.errors],["Empty states",inf.states.philosophy.emptyStates],["Loading",inf.states.philosophy.loading]]);
  dir(ln,hr,"Visual Hierarchy",inf.hierarchy,[["Distribution",inf.hierarchy.philosophy.distribution],["Primary action",inf.hierarchy.philosophy.primary]]);
  dir(ln,hr,"Content Formula",inf.contentFormula,[["Formula",inf.contentFormula.philosophy.formula],["Arc",inf.contentFormula.philosophy.arc]]);
  dir(ln,hr,"Composition",inf.composition,[["Symmetry",inf.composition.philosophy.symmetry],["Grid",inf.composition.philosophy.grid]]);
  dir(ln,hr,"Iconography",inf.iconography,[["Style",inf.iconography.philosophy.style],["Labeling",inf.iconography.philosophy.labeling]]);
  dir(ln,hr,"Imagery",inf.imagery,[["Style",inf.imagery.philosophy.style],["Treatment",inf.imagery.philosophy.treatment],["Usage",inf.imagery.philosophy.usage]]);

  // Micro-interactions
  if(inf.microInteractions?.rules?.length>0){ln("## Micro-Interactions");ln();for(const r of inf.microInteractions.rules){ln(r);ln();}hr();ln();}

  // #8 - Animation choreography
  if(extras.choreography){
    const ch=extras.choreography;
    ln("## Animation Choreography");ln();
    if(ch.philosophy.stagger)ln(`**Stagger:** ${ch.philosophy.stagger}`);
    if(ch.philosophy.entranceExit)ln(`**Entrance/Exit:** ${ch.philosophy.entranceExit}`);
    if(ch.philosophy.scrollBehavior)ln(`**Scroll behavior:** ${ch.philosophy.scrollBehavior}`);
    ln();for(const r of ch.rules){ln(r);ln();}hr();ln();
  }

  // Cross-system relationships
  if(inf.relationships?.rules?.length>0){ln("## Cross-System Relationships");ln();ln("These rules govern how design systems interact.");ln();for(const r of inf.relationships.rules){ln(r);ln();}hr();ln();}

  // #9 - Content governance
  if(extras.contentGovernance){ln(extras.contentGovernance);hr();ln();}

  // #5 - Decision trees
  if(extras.decisionTrees){ln(extras.decisionTrees);hr();ln();}

  // #10 - Platform direction
  if(extras.platformDirection){ln(extras.platformDirection);hr();ln();}

  // #6 - Competitive positioning
  if(extras.competitive){ln(extras.competitive);hr();ln();}

  // #13 - Drift report
  if(extras.driftReport){ln(extras.driftReport);hr();ln();}

  // Guardrails
  if(inf.guardrails){ln("## Creative Guardrails");ln();ln("### Do");ln();for(const d of inf.guardrails.dos)ln(`- ${d}`);ln();ln("### Don't");ln();for(const d of inf.guardrails.donts)ln(`- ${d}`);ln();hr();ln();}

  // Agent prompt (creative brief)
  ln("## Agent Prompt");ln();ln("Copy this into any AI coding agent:");ln();ln("```");
  if(inf.creativeBrief)ln(inf.creativeBrief);else ln(`Build for ${name}. Design is direction, not decoration.`);
  ln("```");ln();

  // LLM brief
  if(extras.llmBrief){ln("---");ln();ln("## LLM Creative Brief");ln();ln("> Generated by Claude. The heuristic rules above are guardrails. This is the creative layer.");ln();ln(extras.llmBrief);ln();}

  // Tokens
  if(extras.tokenMarkdown){ln("---");ln();ln(extras.tokenMarkdown);ln();}

  return l.join("\n");
}

function dir(ln,hr,title,inf,meta){
  ln(`## ${title}`);ln();
  for(const[k,v]of meta){if(v)ln(`**${k}:** ${v}`);}ln();
  if(inf?.rules)for(const r of inf.rules){ln(r);ln();}
  hr();ln();
}

function section(ln,hr,title,inf,render){ln(`## ${title}`);ln();render(inf);hr();ln();}

function esc(s){return typeof s!=="string"?"":s.replace(/<[^>]*>/g,"").replace(/on\w+\s*=/gi,"").replace(/javascript:/gi,"").replace(/[|]/g,"\\|");}
