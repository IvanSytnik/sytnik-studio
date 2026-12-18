/**
 * Refreshes the project screenshots under public/projects.
 *
 *   npx tsx scripts/capture-screenshots.ts              all public targets
 *   npx tsx scripts/capture-screenshots.ts styleme      only targets whose name contains "styleme"
 *   HUNTPILOT_URL=http://127.0.0.1:8765 npx tsx scripts/capture-screenshots.ts huntpilot
 *   npx tsx scripts/capture-screenshots.ts --review-only   rebuild the review page, capture nothing
 *
 * Each target is shot at 1440x900 @2x, resized to exactly 1600x1000 and saved
 * as WebP next to the original as *.new.webp, plus a side-by-side review page
 * (old vs new). Nothing replaces the originals: rename after review.
 *
 * Rules baked in:
 * - Public pages only. Never an admin panel: restaurant-crm/floor-plan.webp is
 *   the admin floor plan and is deliberately not a target.
 * - No paid actions: nothing triggers an AI generation. ShopSmart's "Compare
 *   prices" is computed from the price catalog, without an LLM.
 * - Forms are filled only as far as the screen needs and never submitted.
 * - HuntPilot runs only locally on its demo data with the example profile
 *   ("Alex Muster"): see the HUNTPILOT_URL note below. No real postings,
 *   applications, names or e-mails.
 */
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";

import { chromium, type Page } from "playwright";
import sharp from "sharp";

const ROOT = path.resolve(__dirname, "..");
const VIEWPORT = { width: 1440, height: 900 };
const OUT = { width: 1600, height: 1000, quality: 82 };
const REVIEW = process.env.REVIEW_FILE ?? "/tmp/screens-review.html";

/**
 * HuntPilot has no public deployment. Run its dashboard locally on the demo
 * database with the example profile, then pass its URL:
 *   cd ~/Projects/huntpilot && huntpilot -c <config with profile.dir = example
 *   profile copy, llm.provider = none, telegram disabled> demo
 *   huntpilot -c <same config, data_dir = …/demo> web --port 8765
 * `web` starts the dashboard only: no scheduler, no bot, no scans.
 */
const HUNTPILOT_URL = process.env.HUNTPILOT_URL;

type Target = {
  /** Path under public/, without the .webp extension of the original. */
  file: string;
  url: string;
  scheme: "dark" | "light";
  /** Prepares the screen (navigate, click, scroll). Must never submit or pay. */
  prepare?: (page: Page) => Promise<void>;
  /** Extra CSS, e.g. to hide setup hints that aren't part of the product. */
  css?: string;
  skip?: string;
};

/** Cookie banners, toasts and chat widgets have no place in a portfolio shot. */
const HIDE_NOISE = `
  [id*="cookie" i], [class*="cookie" i], [class*="consent" i],
  [class*="toast" i], [role="status"], [data-sonner-toaster], #crisp-chatbox,
  nextjs-portal { display: none !important; }
  *, *::before, *::after { caret-color: transparent !important; }
`;

const targets: Target[] = [
  {
    file: "projects/restaurant-crm/cover",
    url: "https://restaurant.sytnik-studio.com/de",
    scheme: "dark",
  },
  {
    // The site has one theme; the portfolio's light-theme cover is the menu page.
    file: "projects/restaurant-crm/cover-light",
    url: "https://restaurant.sytnik-studio.com/de/menu",
    scheme: "light",
  },
  {
    file: "projects/restaurant-crm/booking",
    url: "https://restaurant.sytnik-studio.com/de/booking",
    scheme: "light",
    prepare: async (page) => {
      // Pick a party size and a time to show the slot grid in use. Not submitted.
      await page
        .getByRole("button", { name: "4", exact: true })
        .first()
        .click();
      await page
        .getByRole("button", { name: "19:00", exact: true })
        .first()
        .click();
      await page.evaluate(() => {
        const form = document.querySelector("form");
        // Below the sticky header, with the card's top edge visible.
        if (form)
          window.scrollTo(
            0,
            form.getBoundingClientRect().top + window.scrollY - 140
          );
      });
    },
  },
  {
    file: "projects/styleme/upload",
    url: "https://styleme.sytnik-studio.com/",
    scheme: "dark",
  },
  {
    // projects/styleme/cover is a before/after result: it needs a paid generation.
    file: "projects/styleme/cover",
    url: "",
    scheme: "dark",
    skip: "before/after needs a paid generation; keep the existing image",
  },
  {
    file: "projects/englishlearn/cover",
    url: "https://englishlearn.sytnik-studio.com/",
    scheme: "light",
  },
  {
    // Price comparison from the catalog (no LLM): a short list priced at both stores.
    file: "projects/shopsmart-ai/cover",
    url: "https://shopsmart.sytnik-studio.com/",
    scheme: "dark",
    prepare: async (page) => {
      await page
        .getByRole("button", { name: /Compare/ })
        .first()
        .click();
      for (const query of [
        "whole milk",
        "bread rolls",
        "eggs",
        "bananas",
        "pasta",
        "butter",
      ]) {
        await page.getByPlaceholder(/Search/).fill(query);
        const option = page.getByRole("option").first();
        await option.waitFor({ timeout: 10_000 });
        await option.click();
      }
      await page.getByRole("button", { name: /Compare prices/ }).click();
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(800);
      // The result card ("Shop at …: the cheapest single store") at the top.
      await page
        .getByText(/Shop at /)
        .first()
        .evaluate((el) => {
          const card = el.closest("section, [class*='rounded']") ?? el;
          window.scrollTo(
            0,
            card.getBoundingClientRect().top + window.scrollY - 24
          );
        });
    },
  },
  {
    file: "projects/huntpilot/cover",
    url: `${HUNTPILOT_URL}/?kind=job`,
    scheme: "light",
    css: ".alert, .banner, .notice, .warn, [class*='hint'] { display: none !important; }",
  },
  {
    file: "projects/huntpilot/match",
    url: `${HUNTPILOT_URL}/?kind=freelance`,
    scheme: "light",
    prepare: async (page) => {
      // Open the best-scored freelance posting from the demo data.
      await page.locator("a[href^='/p/']").first().click();
      await page.waitForLoadState("networkidle");
    },
  },
  {
    file: "projects/huntpilot/insights",
    url: `${HUNTPILOT_URL}/insights?kind=job`,
    scheme: "light",
  },
];

async function capture(target: Target) {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: 2,
      colorScheme: target.scheme,
      reducedMotion: "reduce",
      locale: "en-US",
      // Only so the noise-hiding stylesheet applies under strict CSPs (ShopSmart).
      bypassCSP: true,
    });
    const page = await context.newPage();
    // "load" first; slow or polling sites may never go fully idle, so idle is best effort.
    await page.goto(target.url, { waitUntil: "load", timeout: 90_000 });
    await page
      .waitForLoadState("networkidle", { timeout: 15_000 })
      .catch(() => {});
    await page.addStyleTag({ content: HIDE_NOISE + (target.css ?? "") });
    await target.prepare?.(page);
    await page.mouse.move(0, 0); // no hover states in the shot
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() =>
      [...document.images].every(
        (img) => img.complete || img.loading === "lazy"
      )
    );
    await page.waitForTimeout(400);
    const png = await page.screenshot({ type: "png" });
    const out = path.join(ROOT, "public", `${target.file}.new.webp`);
    mkdirSync(path.dirname(out), { recursive: true });
    await sharp(png)
      .resize(OUT.width, OUT.height, { fit: "cover", position: "top" })
      .webp({ quality: OUT.quality })
      .toFile(out);
    return out;
  } finally {
    await browser.close();
  }
}

function reviewPage(rows: { file: string; note?: string }[]) {
  const cell = (src: string | null, label: string) =>
    src
      ? `<figure><img src="file://${src}" loading="lazy"><figcaption>${label}</figcaption></figure>`
      : `<figure class="empty"><div>none</div><figcaption>${label}</figcaption></figure>`;
  const body = rows
    .map(({ file, note }) => {
      const oldPath = path.join(ROOT, "public", `${file}.webp`);
      const newPath = path.join(ROOT, "public", `${file}.new.webp`);
      return `<section><h2>${file}.webp${note ? ` <small>${note}</small>` : ""}</h2><div class="pair">
        ${cell(existsSync(oldPath) ? oldPath : null, "old")}
        ${cell(existsSync(newPath) ? newPath : null, "new")}</div></section>`;
    })
    .join("\n");
  return `<!doctype html><meta charset="utf-8"><title>Screenshots: old vs new</title>
<style>
  body { font: 14px/1.4 system-ui, sans-serif; margin: 24px; background: #f4f4f5; color: #18181b; }
  h2 { font-size: 15px; margin: 28px 0 8px; } small { color: #71717a; font-weight: 400; }
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  figure { margin: 0; } img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; border: 1px solid #d4d4d8; display: block; }
  .empty div { aspect-ratio: 16 / 10; border: 1px dashed #a1a1aa; display: grid; place-items: center; color: #71717a; }
  figcaption { color: #71717a; margin-top: 4px; }
</style>
<h1>Screenshots: old vs new</h1>
${body}`;
}

async function main() {
  const reviewOnly = process.argv.includes("--review-only");
  const filter = process.argv.slice(2).find((a) => !a.startsWith("--"));
  const selected = targets.filter((t) => !filter || t.file.includes(filter));
  const rows: { file: string; note?: string }[] = [];
  for (const target of selected) {
    if (reviewOnly) {
      rows.push({
        file: target.file,
        note: target.skip ? `kept: ${target.skip}` : undefined,
      });
      continue;
    }
    if (target.skip) {
      console.log(`– ${target.file}: skipped (${target.skip})`);
      rows.push({ file: target.file, note: `kept: ${target.skip}` });
      continue;
    }
    if (target.file.includes("huntpilot") && !HUNTPILOT_URL) {
      console.log(
        `– ${target.file}: skipped (set HUNTPILOT_URL to the local demo dashboard)`
      );
      rows.push({ file: target.file, note: "kept: HUNTPILOT_URL not set" });
      continue;
    }
    const started = Date.now();
    try {
      const out = await capture(target);
      console.log(
        `✓ ${path.relative(ROOT, out)} (${((Date.now() - started) / 1000).toFixed(1)} s)`
      );
      rows.push({ file: target.file });
    } catch (error) {
      console.error(
        `✗ ${target.file}: ${(error as Error).message.split("\n")[0]}`
      );
      rows.push({ file: target.file, note: "capture failed, old image kept" });
    }
  }
  rows.push({
    file: "projects/restaurant-crm/floor-plan",
    note: "kept: admin panel, never captured",
  });
  writeFileSync(REVIEW, reviewPage(rows));
  console.log(`\nReview: ${REVIEW}`);
}

main();
