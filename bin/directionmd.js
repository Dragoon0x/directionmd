#!/usr/bin/env node
import { Command } from "commander";
import chalk from "chalk";
import ora from "ora";
import { direction } from "../src/index.js";
import { analyzeCompetitive, formatCompetitiveMd } from "../src/competitive.js";
import { writeFileSync, existsSync } from "fs";
import { resolve } from "path";

const program = new Command();
program.name("directionmd").description("Infer creative direction from any live URL").version("0.3.0");

program
  .argument("<url>", "URL to extract creative direction from")
  .option("-o, --output <path>", "output file path", "./DIRECTION.md")
  .option("--depth <n>", "crawl N internal pages for accuracy", "1")
  .option("--llm", "enhance with Claude API (ANTHROPIC_API_KEY)", false)
  .option("--tokens", "output design tokens (CSS, Tailwind, Style Dictionary)", false)
  .option("--compare <urls...>", "compare against competitor URLs")
  .option("--baseline <path>", "compare against saved baseline for drift detection")
  .option("--save-baseline <path>", "save current extraction as baseline")
  .option("--json", "output raw inference data as JSON", false)
  .option("--wait <ms>", "wait time for dynamic content", "3000")
  .action(async (url, options) => {
    console.log("");
    console.log(chalk.bold("  directionmd") + chalk.dim("  · design is direction, not decoration"));
    console.log(chalk.dim(`  ${url}`));
    if (parseInt(options.depth) > 1) console.log(chalk.dim(`  Crawling ${options.depth} pages`));
    if (options.llm) console.log(chalk.dim("  LLM inference enabled"));
    if (options.compare) console.log(chalk.dim(`  Comparing against ${options.compare.length} competitor(s)`));
    if (options.baseline) console.log(chalk.dim(`  Drift check against ${options.baseline}`));
    console.log("");

    const spinner = ora({ text: "Launching browser...", color: "yellow" }).start();

    try {
      const result = await direction(url, {
        depth: parseInt(options.depth),
        wait: parseInt(options.wait),
        llm: options.llm,
        tokens: options.tokens,
        baseline: options.baseline,
        saveBaseline: options.saveBaseline,
        onProgress: (msg) => { spinner.text = msg; },
      });

      // Competitive analysis (separate crawl)
      let competitiveMd = null;
      if (options.compare && options.compare.length > 0) {
        spinner.text = "Running competitive analysis...";
        const compReport = await analyzeCompetitive(url, options.compare, {
          wait: parseInt(options.wait),
          onProgress: (msg) => { spinner.text = msg; },
        });
        const primaryName = result.data.identity?.ogSiteName || result.data.identity?.title?.split(/[|\-–—]/)[0]?.trim() || "You";
        competitiveMd = formatCompetitiveMd(compReport, primaryName);
      }

      spinner.succeed("Complete");
      console.log("");

      // Build final markdown (append competitive if present)
      let finalMd = result.markdown;
      if (competitiveMd) {
        finalMd = finalMd.replace(/## Agent Prompt/, competitiveMd + "\n---\n\n## Agent Prompt");
      }

      // Write DIRECTION.md
      const outputPath = resolve(options.output);
      writeFileSync(outputPath, finalMd, "utf-8");
      console.log(chalk.green("  ✓") + ` DIRECTION.md → ${outputPath}`);

      // Write token files
      if (options.tokens && result.tokens) {
        const dir = resolve(outputPath, "..");
        writeFileSync(resolve(dir, "tokens.css"), result.tokens.css, "utf-8");
        writeFileSync(resolve(dir, "tailwind.tokens.js"), result.tokens.tailwind, "utf-8");
        writeFileSync(resolve(dir, "tokens.json"), result.tokens.styleDictionary, "utf-8");
        console.log(chalk.green("  ✓") + " tokens.css + tailwind.tokens.js + tokens.json");
      }

      if (options.saveBaseline) console.log(chalk.green("  ✓") + ` Baseline saved → ${resolve(options.saveBaseline)}`);
      if (result.llmBrief?.brief) console.log(chalk.green("  ✓") + chalk.dim(` LLM brief (${result.llmBrief.tokens} tokens)`));
      if (result.llmBrief?.error) console.log(chalk.yellow("  ⚠") + ` LLM: ${result.llmBrief.error.slice(0, 80)}`);

      if (options.json) {
        const jp = outputPath.replace(/\.md$/, ".json");
        writeFileSync(jp, JSON.stringify(result.inferences, null, 2), "utf-8");
        console.log(chalk.green("  ✓") + ` Inferences → ${jp}`);
      }

      // Drift report
      if (result.driftReport) {
        const dr = result.driftReport;
        if (dr.violations.length > 0 || dr.warnings.length > 0) {
          console.log(chalk.yellow(`\n  Drift detected (score: ${dr.score}/100):`));
          for (const v of dr.violations.slice(0, 5)) console.log(chalk.red(`    ✗ ${v.message.slice(0, 100)}`));
          for (const w of dr.warnings.slice(0, 3)) console.log(chalk.yellow(`    ⚠ ${w.message.slice(0, 100)}`));
        } else {
          console.log(chalk.green("  ✓") + " No drift detected");
        }
      }

      // Summary
      const inf = result.inferences;
      console.log("");
      console.log(chalk.white(`  ${inf.brand.brand.essence}`));
      console.log(chalk.dim(`  Archetype: ${inf.archetype.primary.name} / ${inf.archetype.secondary.name}`));
      const totalRules = Object.values(inf).reduce((s, sec) => s + (sec.rules?.length || 0), 0)
        + (result.a11yPhilosophy?.rules?.length || 0)
        + (result.choreography?.rules?.length || 0)
        + (result.contentGovernance?.rules?.length || 0);
      console.log(chalk.dim(`  ${totalRules} creative rules · ${Object.keys(result.tokens?.colors || {}).length} color tokens · ${Object.keys(result.tokens?.spacing || {}).length} spacing tokens`));
      if (result.data._crawl) console.log(chalk.dim(`  Converged from ${result.data._crawl.pageCount} pages`));
      console.log("");
    } catch (err) {
      spinner.fail("Failed");
      console.error(chalk.red(`\n  ${err.message}\n`));
      process.exit(1);
    }
  });

program.parse();
