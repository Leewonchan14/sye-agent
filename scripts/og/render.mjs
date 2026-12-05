import { execFileSync } from "node:child_process";
import { readdir, readFile, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { chromium } from "playwright";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..", "..");
const cardUrl = pathToFileURL(path.join(here, "card.html")).href;
const outRel = "public/og.png";
const outPath = path.join(root, outRel);

const WIDTH = 1200;
const HEIGHT = 630;

const fail = (message) => {
  throw new Error(message);
};

/** Korean text uses the locally installed Noto Sans CJK KR; verify before render. */
const assertKoreanFont = () => {
  let match = "";
  try {
    match = execFileSync("fc-match", ["Noto Sans CJK KR"], { encoding: "utf8" });
  } catch {
    fail(
      "Noto Sans CJK KR not found (fontconfig failed). Install it with: sudo apt-get install -y fonts-noto-cjk"
    );
  }
  if (!/NotoSansCJK/i.test(match)) {
    fail(
      `Noto Sans CJK KR not found (fc-match returned "${match.trim()}"). Install it with: sudo apt-get install -y fonts-noto-cjk`
    );
  }
};

/**
 * Playwright's pinned headless shell may not be installed while a nearby
 * chromium build is. Try the newest cached binaries instead of failing.
 */
const findCachedChromium = async () => {
  const cacheDir = path.join(os.homedir(), ".cache", "ms-playwright");
  let entries;
  try {
    entries = await readdir(cacheDir);
  } catch {
    return [];
  }
  const builds = entries
    .filter((name) => /^chromium(_headless_shell)?-\d+$/.test(name))
    .sort((a, b) => Number(b.split("-").pop()) - Number(a.split("-").pop()));
  const candidates = [];
  for (const build of builds) {
    for (const candidate of [
      path.join(
        cacheDir,
        build,
        "chrome-headless-shell-linux-arm64",
        "chrome-headless-shell"
      ),
      path.join(
        cacheDir,
        build,
        "chrome-headless-shell-linux64",
        "chrome-headless-shell"
      ),
      path.join(cacheDir, build, "chrome-linux", "chrome"),
    ]) {
      try {
        await stat(candidate);
        candidates.push(candidate);
      } catch {
        // not this one
      }
    }
  }
  return candidates;
};

const launchChromium = async () => {
  try {
    return await chromium.launch();
  } catch (defaultError) {
    const candidates = await findCachedChromium();
    for (const executablePath of candidates) {
      try {
        return await chromium.launch({ executablePath });
      } catch {
        // try the next cached build
      }
    }
    throw defaultError;
  }
};

const main = async () => {
  assertKoreanFont();

  const browser = await launchChromium();
  try {
    const page = await browser.newPage({
      viewport: { width: WIDTH, height: HEIGHT },
      deviceScaleFactor: 1,
    });

    await page.goto(cardUrl, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);

    const fontState = await page.evaluate(() => ({
      geist: document.fonts.check('400 16px "Geist"', "wonchan.kr"),
      geistMedium: document.fonts.check('500 16px "Geist"', "wonchan.kr"),
      geistMono: document.fonts.check('400 13px "Geist Mono"', "wonchan.kr"),
    }));
    if (!fontState.geist || !fontState.geistMedium || !fontState.geistMono) {
      fail(`local Geist woff2 failed to load: ${JSON.stringify(fontState)}`);
    }

    const images = await page.evaluate(() =>
      Array.from(document.images).map((img) => ({
        src: img.getAttribute("src") ?? "",
        loaded: img.complete && img.naturalWidth > 0,
      }))
    );
    const broken = images.filter((img) => !img.loaded);
    if (images.length === 0) fail("no <img> elements found in card.html");
    if (broken.length > 0) {
      fail(`image failed to load: ${broken.map((img) => img.src).join(", ")}`);
    }

    const fits = await page.evaluate(() => {
      const nodes = Array.from(document.querySelectorAll("[data-fit]"));
      const overflows = nodes
        .map((el) => ({
          text: (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 60),
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
        }))
        .filter((item) => item.scrollWidth > item.clientWidth + 1);
      return { checked: nodes.length, overflows };
    });
    if (fits.checked === 0) fail("no [data-fit] elements found in card.html");
    if (fits.overflows.length > 0) {
      fail(
        `fit overflow (${fits.overflows.length}): ${fits.overflows
          .map((o) => `"${o.text}" ${o.scrollWidth}>${o.clientWidth}`)
          .join("; ")}`
      );
    }

    const docSize = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      height: document.documentElement.scrollHeight,
    }));
    if (docSize.width > WIDTH || docSize.height > HEIGHT) {
      fail(`document overflows canvas: ${docSize.width}x${docSize.height}`);
    }

    await page.screenshot({ path: outPath, type: "png" });

    const png = await readFile(outPath);
    const signature = png.subarray(0, 8).toString("hex");
    if (signature !== "89504e470d0a1a0a") fail("output is not a PNG file");
    const pngWidth = png.readUInt32BE(16);
    const pngHeight = png.readUInt32BE(20);
    if (pngWidth !== WIDTH || pngHeight !== HEIGHT) {
      fail(`PNG header is ${pngWidth}x${pngHeight}, expected ${WIDTH}x${HEIGHT}`);
    }

    const { size } = await stat(outPath);
    console.log(`FIT ok 0 overflows (${fits.checked} checked)`);
    console.log(`WROTE ${outRel} ${pngWidth}x${pngHeight} ${size}`);
  } finally {
    await browser.close();
  }
};

try {
  await main();
} catch (error) {
  console.error(`FAIL ${error instanceof Error ? error.message.split("\n")[0] : error}`);
  process.exit(1);
}
