/**
 * decision-tree.js — Traversable design decision tree
 *
 * Generates a decision tree an AI agent can walk when building
 * new components, choosing colors, sizing type, or picking motion.
 *
 * For educational and experimental purposes only.
 */

export function generateDecisionTree(data, inf) {
  const trees = {};

  // ── Component Decision Tree ────────────────────────────────
  trees.component = {
    question: "What are you building?",
    branches: {
      "Interactive element": {
        question: "What does it do?",
        branches: {
          "Triggers navigation": { answer: `Text link style. Color: ${inf.color.philosophy.accent === "reserved for actions" ? "accent color" : "inherit text color"}, no background, ${inf.component.philosophy.style === "angular" ? "no" : "subtle"} underline on hover.` },
          "Triggers an action": {
            question: "Is it the primary action on this page?",
            branches: {
              "Yes": { answer: `Primary button. Filled accent background, contrasting text, ${pickRadius(inf)}, ${pickPadding(data)}. Only ONE per viewport.` },
              "No": {
                question: "Is it important but secondary?",
                branches: {
                  "Yes": { answer: `Secondary button. ${inf.component.rules.some(r => r.includes("Ghost") || r.includes("ghost")) ? "Ghost style (transparent bg, border)" : "Outlined style"}. Same radius as primary.` },
                  "No": { answer: "Tertiary action. Text-only button or link style. No background, no border. Accent color or muted text." },
                }
              }
            }
          },
          "Accepts input": {
            question: "What type of input?",
            branches: {
              "Text/email/password": { answer: `Input field. ${pickRadius(inf)}, subtle border, ${data.spacingPatterns.paddingByContext.inputs.length > 0 ? Math.round(data.spacingPatterns.paddingByContext.inputs.reduce((a, b) => a + b, 0) / data.spacingPatterns.paddingByContext.inputs.length) + "px padding" : "comfortable padding"}. Placeholder text in muted color. Never rely on placeholder as label.` },
              "Selection (dropdown/radio/checkbox)": { answer: "Match input styling for borders and radius. Dropdown: same height as text inputs. Checkboxes: use accent color for checked state." },
              "Long text (textarea)": { answer: "Same border/radius as inputs. Min-height 120px. Allow resize vertical only." },
            }
          }
        }
      },
      "Container / wrapper": {
        question: "Does it need visual separation from its surroundings?",
        branches: {
          "Yes, with elevation": { answer: `Card. ${inf.component.philosophy.elevation === "flat" ? "Use background change instead (no shadow)" : `Shadow level 1, ${pickRadius(inf)}`}. Internal padding: ${data.spacingPatterns.paddingByContext.cards.length > 0 ? Math.round(data.spacingPatterns.paddingByContext.cards.reduce((a, b) => a + b, 0) / data.spacingPatterns.paddingByContext.cards.length) + "px" : "generous"}.` },
          "Yes, subtle": { answer: `Section with background change. Use surface color. ${inf.component.philosophy.borders === "subtle" ? "Optionally add 1px border" : "No border"}. Full-width.` },
          "No, just structural": { answer: "Invisible wrapper. Use for flex/grid layout. No visual styling. Padding from spacing scale only." },
        }
      },
      "Content display": {
        question: "What kind of content?",
        branches: {
          "Heading / title": { answer: `Use the heading scale: ${(data.typographyPatterns.headingProgression || []).map(h => `h${h.level}=${h.size}px/${h.weight}`).join(", ") || "follow established hierarchy"}. ${inf.typography.rules.find(r => r.includes("sentence case") || r.includes("uppercase")) || "Use sentence case."}.` },
          "Body text": { answer: `${data.typographyPatterns.bodyTextMetrics.avgSize || 16}px, ${inf.typography.philosophy.personality || "standard"} weight. Max width ${data.typographyPatterns.bodyTextMetrics.avgWidth || 640}px for readability.` },
          "Data / metrics": { answer: "Use tabular numbers if available. Monospace for exact values. Right-align numbers in tables. Use the display/heading font for large stats." },
          "Status / badge": { answer: `Small text (12-13px), ${inf.component.philosophy.style === "rounded" ? "pill radius" : "small radius"}, muted background. Don't use accent color for informational badges.` },
        }
      },
      "Feedback / overlay": {
        question: "What type of feedback?",
        branches: {
          "Confirmation (success)": { answer: `${inf.states?.philosophy?.loading || "Toast notification or inline success message"}. Use green/positive color sparingly. Auto-dismiss after 3-5 seconds.` },
          "Error": { answer: `${inf.states?.philosophy?.errors === "instructive" ? "Name the problem AND the fix in the same message" : "Be direct but helpful"}. Red/error color for the indicator, not the entire message. Keep same voice as the product.` },
          "Modal / dialog": { answer: `${inf.component.philosophy.elevation === "flat" ? "Full-screen overlay on mobile, centered dialog on desktop" : "Centered dialog with shadow level 2-3"}. Focus trap inside. Return focus on close. Max-width 480px for confirmations, 640px for forms.` },
          "Tooltip": { answer: `Dark background, light text. ${pickRadius(inf)}. Arrow pointing to trigger. Max 2 lines. Delay 300ms on hover, instant on focus.` },
        }
      }
    }
  };

  // ── Color Decision Tree ────────────────────────────────────
  trees.color = {
    question: "What is the element's purpose?",
    branches: {
      "Primary action": { answer: "Accent/action color. This is reserved. Don't dilute by using elsewhere." },
      "Body text": { answer: "Primary text color. High contrast against background." },
      "Secondary text": { answer: "Muted text color. Captions, timestamps, helper text." },
      "Background": { answer: `${inf.color.philosophy.mood === "restrained" ? "White or near-white. Color-free." : "Base surface color from the palette."}` },
      "Surface (cards, sections)": { answer: "Slightly different from background. One step up in the gray scale." },
      "Border / divider": { answer: `${inf.component.philosophy.borders === "subtle" ? "Very light, 1px. Should barely be visible." : inf.component.philosophy.borders === "minimal" ? "Avoid. Use spacing instead." : "Standard border color."}` },
      "Status (success/warning/error)": { answer: "Use semantic colors. Green for success, amber for warning, red for error. Don't override accent color." },
      "Decorative": { answer: `${inf.color.philosophy.mood === "restrained" ? "Don't. Use spacing and typography for visual interest." : "Use from the extended palette. Keep muted."}` },
    }
  };

  // ── Motion Decision Tree ───────────────────────────────────
  trees.motion = {
    question: "Why does this element need motion?",
    branches: {
      "State change (hover/focus/active)": {
        answer: `${Object.entries(data.motionPatterns.durations).sort((a, b) => b[1] - a[1])[0]?.[0] || "150ms"} duration. ${Object.entries(data.motionPatterns.easings).sort((a, b) => b[1] - a[1])[0]?.[0] || "ease"}. Property: background-color, box-shadow, or transform.`
      },
      "Element entering the page": {
        answer: `${inf.motion.philosophy.approach === "functional" ? "No entrance animation. Elements appear instantly." : inf.motion.philosophy.approach === "static" ? "No animation." : "Fade in + subtle translateY(8px). 200-300ms. Ease-out. Stagger children by 50ms."}`
      },
      "Element leaving the page": { answer: "Faster than entrance (80% of entrance duration). Fade out. No translateY on exit." },
      "Layout change (expand/collapse)": { answer: "200-300ms. Ease-in-out. Animate height/max-height. Never animate width of text containers." },
      "Loading / progress": { answer: `${inf.states?.philosophy?.loading === "skeleton" ? "Skeleton shimmer animation. Subtle, looping." : "Spinner or progress bar. Keep subdued."}` },
      "Delight / celebration": { answer: `${inf.motion.philosophy.approach === "functional" ? "Don't. Motion is functional here, not decorative." : "Use sparingly. Confetti, check animation. Max 1 second. Never loop."}` },
      "No clear UX reason": { answer: "Don't add it. Every animation must justify its existence." },
    }
  };

  // ── Spacing Decision Tree ──────────────────────────────────
  const grid = data.spacingPatterns.gridBase || 8;
  trees.spacing = {
    question: "What is the spacing between?",
    branches: {
      "Related elements (label + input, icon + text)": { answer: `${grid}px (1 unit). Tight coupling signals relationship.` },
      "Sibling elements (paragraph + paragraph, item + item)": { answer: `${grid * 2}px (2 units). Readable separation without disconnection.` },
      "Grouped content (card content, form group)": { answer: `${grid * 3}px (3 units). Clear breathing room within a container.` },
      "Major sections": { answer: `${grid * 6}-${grid * 8}px (6-8 units). Sections should feel like distinct chapters.` },
      "Page-level (header to content, footer gap)": { answer: `${grid * 8}-${grid * 12}px (8-12 units). Maximum separation.` },
    }
  };

  return trees;
}

// Format decision tree as markdown
export function formatDecisionTreeMd(trees) {
  const lines = ["## Design Decision Trees", "", "Walk these trees when building new elements.", ""];

  for (const [name, tree] of Object.entries(trees)) {
    lines.push(`### ${name.charAt(0).toUpperCase() + name.slice(1)} Decisions`, "");
    renderNode(tree, lines, 0);
    lines.push("");
  }

  return lines.join("\n");
}

function renderNode(node, lines, depth) {
  const indent = "  ".repeat(depth);
  if (node.answer) {
    lines.push(`${indent}→ **${node.answer}**`);
    return;
  }
  lines.push(`${indent}**${node.question}**`);
  for (const [label, child] of Object.entries(node.branches || {})) {
    lines.push(`${indent}- ${label}:`);
    renderNode(child, lines, depth + 1);
  }
}

function pickRadius(inf) {
  if (inf.component.philosophy.style === "angular") return "sharp corners (0-2px)";
  if (inf.component.philosophy.style === "rounded") return "generous radius (12-16px)";
  return "medium radius (6-8px)";
}

function pickPadding(data) {
  const avg = data.spacingPatterns.paddingByContext.buttons.length > 0
    ? Math.round(data.spacingPatterns.paddingByContext.buttons.reduce((a, b) => a + b, 0) / data.spacingPatterns.paddingByContext.buttons.length)
    : 12;
  return `~${avg}px padding`;
}
