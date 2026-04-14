/**
 * platform.js — Platform-specific direction
 *
 * Generates tailored direction for React, email, mobile, and native.
 * One extraction, multiple platform-specific outputs.
 *
 * For educational and experimental purposes only.
 */

export function generatePlatformDirection(data, inf, tokens) {
  return {
    react: generateReactDirection(data, inf, tokens),
    email: generateEmailDirection(data, inf, tokens),
    mobile: generateMobileDirection(data, inf, tokens),
  };
}

function generateReactDirection(data, inf, tokens) {
  const rules = [];
  const code = {};

  // Tailwind class recommendations
  const colorTokens = tokens?.colors || {};
  const spacingTokens = tokens?.spacing || {};
  const radiusTokens = tokens?.radii || {};

  // Primary button
  const accentColor = colorTokens["color-action"] || "#5e6ad2";
  const radius = inf.component?.philosophy?.style === "angular" ? "rounded-none" : inf.component?.philosophy?.style === "rounded" ? "rounded-xl" : "rounded-lg";
  const padding = data.spacingPatterns.paddingByContext.buttons.length > 0
    ? `py-${Math.round(data.spacingPatterns.paddingByContext.buttons[0] / 4)} px-${Math.round(data.spacingPatterns.paddingByContext.buttons[0] / 2)}`
    : "py-2.5 px-5";

  code.primaryButton = `className="${radius} ${padding} bg-[${accentColor}] text-white font-semibold text-sm transition-colors hover:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[${accentColor}]"`;
  code.secondaryButton = `className="${radius} ${padding} bg-transparent border border-gray-200 text-gray-700 font-medium text-sm transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2"`;

  // Card
  const cardPad = data.spacingPatterns.paddingByContext.cards.length > 0
    ? `p-${Math.round(data.spacingPatterns.paddingByContext.cards[0] / 4)}`
    : "p-6";
  const shadow = inf.component?.philosophy?.elevation === "flat" ? "" : "shadow-md";
  code.card = `className="${radius} ${cardPad} ${shadow} bg-white border border-gray-100"`;

  // Input
  code.input = `className="${radius} py-2.5 px-4 border border-gray-200 text-sm w-full focus:border-[${accentColor}] focus:ring-1 focus:ring-[${accentColor}] outline-none transition-colors"`;

  // Section spacing
  const sectionGap = data.spacingPatterns.sectionGaps.length > 0
    ? Math.round(data.spacingPatterns.sectionGaps[0] / 4)
    : 20;
  code.section = `className="py-${sectionGap} px-6 max-w-[${data.layoutPatterns.containerWidth || '1200px'}] mx-auto"`;

  // Typography
  const headingFont = Object.entries(data.typographyPatterns.fontsByRole.heading).sort((a, b) => b[1] - a[1])[0]?.[0] || "sans-serif";
  const bodyFont = Object.entries(data.typographyPatterns.fontsByRole.body).sort((a, b) => b[1] - a[1])[0]?.[0] || "sans-serif";

  rules.push("### React / Tailwind Direction");
  rules.push("");
  rules.push(`**Font stack:** heading: "${esc(headingFont)}", body: "${esc(bodyFont)}"`);
  rules.push("");
  rules.push("**Component classes:**");
  rules.push("");
  rules.push("```jsx");
  rules.push(`// Primary button`);
  rules.push(`<button ${code.primaryButton}>Get Started</button>`);
  rules.push("");
  rules.push(`// Secondary button`);
  rules.push(`<button ${code.secondaryButton}>Learn More</button>`);
  rules.push("");
  rules.push(`// Card`);
  rules.push(`<div ${code.card}>...</div>`);
  rules.push("");
  rules.push(`// Input`);
  rules.push(`<input ${code.input} />`);
  rules.push("");
  rules.push(`// Section`);
  rules.push(`<section ${code.section}>...</section>`);
  rules.push("```");
  rules.push("");
  rules.push(`**Motion:** Use \`transition-colors\` for state changes. Duration: ${Object.entries(data.motionPatterns.durations).sort((a, b) => b[1] - a[1])[0]?.[0] || "200ms"}. ${inf.motion?.philosophy?.approach === "functional" ? "No entrance animations. No bouncing." : ""}`);
  rules.push("");
  rules.push(`**Spacing grid:** Use multiples of ${data.spacingPatterns.gridBase || 4}px. Tailwind: gap-${(data.spacingPatterns.gridBase || 4) / 4}, p-${(data.spacingPatterns.gridBase || 4) / 4}, m-${(data.spacingPatterns.gridBase || 4) / 4}.`);

  return rules.join("\n");
}

function generateEmailDirection(data, inf, tokens) {
  const rules = [];
  const colorTokens = tokens?.colors || {};

  // Email-safe font stacks
  const headingFont = Object.entries(data.typographyPatterns.fontsByRole.heading).sort((a, b) => b[1] - a[1])[0]?.[0] || "Arial";
  const bodyFont = Object.entries(data.typographyPatterns.fontsByRole.body).sort((a, b) => b[1] - a[1])[0]?.[0] || "Arial";

  const emailSafe = {
    "Inter": "Arial, Helvetica, sans-serif",
    "DM Sans": "Arial, Helvetica, sans-serif",
    "Roboto": "Arial, Helvetica, sans-serif",
    "Open Sans": "Arial, Helvetica, sans-serif",
    "Lato": "Arial, Helvetica, sans-serif",
    "Poppins": "Arial, Helvetica, sans-serif",
    "Montserrat": "Arial, Helvetica, sans-serif",
    "Playfair Display": "Georgia, Times New Roman, serif",
    "Merriweather": "Georgia, Times New Roman, serif",
    "Instrument Serif": "Georgia, Times New Roman, serif",
    "JetBrains Mono": "Courier New, monospace",
    "Fira Code": "Courier New, monospace",
  };

  const headingSafe = emailSafe[headingFont] || "Arial, Helvetica, sans-serif";
  const bodySafe = emailSafe[bodyFont] || "Arial, Helvetica, sans-serif";

  rules.push("### Email Direction");
  rules.push("");
  rules.push(`**Font stacks (email-safe):**`);
  rules.push(`- Headings: \`${headingSafe}\` (replacing ${esc(headingFont)})`);
  rules.push(`- Body: \`${bodySafe}\` (replacing ${esc(bodyFont)})`);
  rules.push("");

  // Colors that work on dark backgrounds
  const accent = colorTokens["color-action"] || "#5e6ad2";
  const textColor = colorTokens["color-text"] || "#1a1a1a";
  rules.push("**Colors:**");
  rules.push(`- Primary CTA: \`${accent}\` on white background (test in dark mode)`);
  rules.push(`- Body text: \`${textColor}\` (ensure 4.5:1 contrast in all email clients)`);
  rules.push(`- Links: Use \`${accent}\` with underline (Gmail strips link styles without underline)`);
  rules.push("");
  rules.push("**Layout constraints:**");
  rules.push("- Max width: 600px");
  rules.push("- Use tables for layout (flexbox/grid not supported)");
  rules.push("- Inline all CSS (no external stylesheets)");
  rules.push("- Buttons: use `<a>` with padding and background-color, not `<button>`");
  rules.push(`- Button padding: 12px 24px minimum for mobile tap targets`);
  rules.push(`- Body font size: 16px minimum (14px is too small on mobile email clients)`);
  rules.push("");
  rules.push("**Voice:** Same tone as the product. Email is a conversation, not a broadcast.");

  return rules.join("\n");
}

function generateMobileDirection(data, inf, tokens) {
  const rules = [];

  rules.push("### Mobile Direction");
  rules.push("");
  rules.push("**Touch targets:** Every interactive element must be at least 44x44px. This includes icons, links, and form controls. If the visual element is smaller, expand the tap target with padding.");
  rules.push("");

  // Navigation adaptation
  if (data.componentPatterns.navigation.type === "sticky") {
    rules.push("**Navigation:** Replace the sticky top nav with a bottom tab bar on mobile. Max 5 tabs. The most important action goes in the center. Use the nav CTA as a floating action button if it's the primary conversion point.");
  } else {
    rules.push("**Navigation:** Collapse to a hamburger menu. Place the primary CTA outside the hamburger (always visible). Keep the hamburger button at least 44x44px.");
  }
  rules.push("");

  // Cards
  rules.push("**Cards:** Cards become full-width on mobile (no side margins except container padding). Stack vertically. Remove horizontal scrolling galleries unless explicitly designed for swipe.");
  rules.push("");

  // Typography
  const bodySize = data.typographyPatterns.bodyTextMetrics.avgSize || 16;
  rules.push(`**Typography:** Body text stays at ${Math.max(bodySize, 16)}px. Headings scale down by 20-30% from desktop. Line length should be 35-50 characters on mobile.`);
  rules.push("");

  // Spacing
  const grid = data.spacingPatterns.gridBase || 8;
  rules.push(`**Spacing:** Container padding: ${grid * 2}px on each side. Section spacing reduces by 30-40% from desktop. Card internal padding stays the same (don't compress content).`);
  rules.push("");

  // Forms
  rules.push("**Forms:** Inputs go full-width. Labels above inputs (not beside). Use appropriate input types: `type='email'` for email, `type='tel'` for phone, `inputmode='numeric'` for numbers. Avoid dropdowns; use radio buttons or segmented controls for 2-5 options.");
  rules.push("");

  // Motion
  if (inf.motion?.philosophy?.approach === "expressive") {
    rules.push("**Motion:** Reduce animation complexity on mobile. Remove parallax effects. Keep transitions under 200ms. Respect prefers-reduced-motion. No autoplay video.");
  } else {
    rules.push("**Motion:** Keep transitions under 200ms. Remove any scroll-triggered animations that could cause jank. No autoplay video without user consent.");
  }
  rules.push("");

  // Gestures
  rules.push("**Gestures:** Support swipe-to-dismiss for modals and drawers. Pull-to-refresh for list views. Long-press for context menus. Always provide a non-gesture alternative.");

  return rules.join("\n");
}

export function formatPlatformMd(platforms) {
  const lines = ["## Platform-Specific Direction", ""];
  lines.push("One design system, adapted for each platform's constraints.", "");

  if (platforms.react) { lines.push(platforms.react); lines.push(""); lines.push("---"); lines.push(""); }
  if (platforms.email) { lines.push(platforms.email); lines.push(""); lines.push("---"); lines.push(""); }
  if (platforms.mobile) { lines.push(platforms.mobile); lines.push(""); }

  return lines.join("\n");
}

function esc(s) { return typeof s === "string" ? s.replace(/<[^>]*>/g, "").replace(/[<>"]/g, "").slice(0, 80) : ""; }
