/**
 * Real-browser check of the static export in ../out, driven over the
 * Chrome DevTools Protocol with no extra dependencies. Verifies the
 * integer Web Worker, the lazily loaded kanji/unicode-name chunks, the
 * board diagrams, and form submission in an actual Chromium.
 *
 * Chrome is located via CHROME_BIN, common install paths, or a
 * Playwright browser cache. Run after `next build` (the Nx test target
 * depends on build).
 */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const OUT_DIR = fileURLToPath(new URL("../out/", import.meta.url));
const MIME = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".txt": "text/plain",
  ".webmanifest": "application/manifest+json",
};

function findChrome() {
  const candidates = [
    process.env.CHROME_BIN,
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].filter(Boolean);
  const playwrightCache = join(homedir(), ".cache", "ms-playwright");
  if (existsSync(playwrightCache)) {
    for (const entry of readdirSync(playwrightCache).toSorted().toReversed()) {
      candidates.push(
        join(playwrightCache, entry, "chrome-headless-shell-linux64", "chrome-headless-shell"),
        join(playwrightCache, entry, "chrome-linux64", "chrome"),
        join(playwrightCache, entry, "chrome-linux", "chrome"),
      );
    }
  }
  return candidates.find((candidate) => existsSync(candidate)) ?? null;
}

function serveStatic() {
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? "/", "http://127.0.0.1");
    let path = normalize(join(OUT_DIR, decodeURIComponent(url.pathname)));
    if (!path.startsWith(OUT_DIR)) {
      response.writeHead(403).end();
      return;
    }
    if (existsSync(path) && statSync(path).isDirectory()) path = join(path, "index.html");
    if (!existsSync(path)) path = join(OUT_DIR, "404.html");
    response.writeHead(200, { "content-type": MIME[extname(path)] ?? "application/octet-stream" });
    response.end(readFileSync(path));
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

async function launchChrome(chromeBin) {
  const child = spawn(
    chromeBin,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--remote-debugging-port=0",
      "--remote-allow-origins=*",
      "about:blank",
    ],
    { stdio: ["ignore", "pipe", "pipe"] },
  );
  const wsUrl = await new Promise((resolve, reject) => {
    let buffer = "";
    const timer = setTimeout(() => reject(new Error("Chrome did not start in 30s")), 30_000);
    child.stderr.on("data", (chunk) => {
      buffer += chunk;
      const match = /DevTools listening on (ws:\/\/\S+)/.exec(buffer);
      if (match) {
        clearTimeout(timer);
        resolve(match[1]);
      }
    });
    child.on("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited early with code ${code}: ${buffer}`));
    });
  });
  return { child, wsUrl };
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    this.eventWaiters = [];
    ws.addEventListener("message", (event) => {
      const message = JSON.parse(event.data);
      if (message.id !== undefined) {
        const pending = this.pending.get(message.id);
        if (pending) {
          this.pending.delete(message.id);
          if (message.error) pending.reject(new Error(JSON.stringify(message.error)));
          else pending.resolve(message.result);
        }
        return;
      }
      this.eventWaiters = this.eventWaiters.filter((waiter) => {
        if (waiter.method === message.method && waiter.sessionId === message.sessionId) {
          waiter.resolve(message.params);
          return false;
        }
        return true;
      });
    });
  }

  send(method, params = {}, sessionId = undefined) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
  }

  waitForEvent(method, sessionId, timeoutMs = 30_000) {
    return new Promise((resolve, reject) => {
      const waiter = { method, sessionId, resolve };
      this.eventWaiters.push(waiter);
      setTimeout(() => {
        this.eventWaiters = this.eventWaiters.filter((w) => w !== waiter);
        reject(new Error(`Timed out waiting for ${method}`));
      }, timeoutMs);
    });
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const chromeBin = findChrome();
  if (chromeBin === null) {
    throw new Error("No Chrome/Chromium found; set CHROME_BIN to run the browser check.");
  }
  if (!existsSync(join(OUT_DIR, "index.html"))) {
    throw new Error("apps/web/out/index.html is missing; build before the browser check.");
  }
  const { server, port } = await serveStatic();
  const base = `http://127.0.0.1:${port}`;
  const { child, wsUrl } = await launchChrome(chromeBin);
  const failures = [];
  const check = (name, condition, detail = "") => {
    if (condition) {
      console.log(`ok - ${name}`);
    } else {
      failures.push(name);
      console.log(`FAIL - ${name} ${detail}`);
    }
  };

  try {
    const ws = new WebSocket(wsUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener("open", resolve, { once: true });
      ws.addEventListener("error", reject, { once: true });
    });
    const cdp = new Cdp(ws);
    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
    await cdp.send("Page.enable", {}, sessionId);
    await cdp.send("Runtime.enable", {}, sessionId);

    const evaluate = async (expression) => {
      const result = await cdp.send(
        "Runtime.evaluate",
        { expression, returnByValue: true, awaitPromise: true },
        sessionId,
      );
      if (result.exceptionDetails) {
        throw new Error(`evaluate failed: ${JSON.stringify(result.exceptionDetails)}`);
      }
      return result.result.value;
    };
    const navigate = async (url) => {
      const loaded = cdp.waitForEvent("Page.loadEventFired", sessionId);
      await cdp.send("Page.navigate", { url }, sessionId);
      await loaded;
    };
    const waitForText = async (text, timeoutMs = 30_000) => {
      const deadline = Date.now() + timeoutMs;
      while (Date.now() < deadline) {
        const found = await evaluate(
          `document.body !== null && document.body.innerText.includes(${JSON.stringify(text)})`,
        );
        if (found) return true;
        await sleep(100);
      }
      return false;
    };

    // Integer through the Web Worker: factorization of a 10^18 semiprime.
    await navigate(`${base}/?integer=1000000016000000063`);
    check("worker factorization", await waitForText("1000000007^1 × 1000000009^1"));
    check("worker neighboring primes", await waitForText("Previous prime"));

    // Integer classifications and pi(x).
    await navigate(`${base}/?integer=1000`);
    check("pi(x) exact row", await waitForText("pi(x) exact"));
    check("pi(x) value 168", await waitForText("168"));

    // Lazily loaded unicode names (18.0.0) and kanji data.
    await navigate(`${base}/?unicode=1FAE9`);
    check("unicode name lazy chunk", await waitForText("FACE WITH BAGS UNDER EYES"));
    await navigate(`${base}/?kanji=${encodeURIComponent("漢")}`);
    check("kanji lazy chunk", await waitForText("On readings"));

    // Emoji components use the name table too.
    await navigate(`${base}/?emoji=${encodeURIComponent("🍣")}`);
    check("emoji component name", await waitForText("SUSHI"));

    // Chess and shogi board diagrams and material.
    const fen = encodeURIComponent("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    await navigate(`${base}/?chess=${fen}`);
    check("chess legal moves", await waitForText("Legal moves"));
    check("chess material", await waitForText("Material (white)"));
    const sfen = encodeURIComponent(
      "lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b - 1",
    );
    await navigate(`${base}/?shogi=${sfen}`);
    check("shogi legal moves", await waitForText("Legal moves"));
    check("shogi material", await waitForText("Material (sente)"));

    // Date holiday and color vision rows.
    await navigate(`${base}/?date=2026-09-22`);
    check("citizens holiday row", await waitForText("国民の休日"));
    await navigate(`${base}/?color=ff0000`);
    check("color vision row", await waitForText("Protanopia simulation"));

    // Deepened rows: Collatz/Goldbach, 干支/節気, harmonies/WCAG, CLDR,
    // bidi class, kanji variants, canonical FEN/SFEN.
    await navigate(`${base}/?integer=100`);
    check("goldbach row", await waitForText("Goldbach partitions"));
    check("collatz row", await waitForText("Collatz steps to 1"));
    await navigate(`${base}/?date=2026-12-26`);
    check("sexagenary row", await waitForText("丙午"));
    check("solar term row", await waitForText("冬至"));
    await navigate(`${base}/?color=ff0000`);
    check("harmonies row", await waitForText("Triadic"));
    check("wcag row", await waitForText("WCAG on white"));
    await navigate(`${base}/?emoji=${encodeURIComponent("🍣")}`);
    check("cldr name row", await waitForText("CLDR name"));
    await navigate(`${base}/?unicode=05D0`);
    check("bidi class row", await waitForText("Bidirectional class"));
    await navigate(`${base}/?kanji=${encodeURIComponent("国")}`);
    check("kanji variants row", await waitForText("國"));
    await navigate(`${base}/?chess=${fen}`);
    check("canonical fen row", await waitForText("Canonical FEN"));

    // Deepened rows: twin index, named color, unicode age, hashes,
    // skin tone variations; legacy ?number= alias still resolves.
    await navigate(`${base}/?integer=11`);
    check("twin prime index row", await waitForText("Twin prime pair index"));
    await navigate(`${base}/?number=42`);
    check("legacy number alias", await waitForText("Integer 42"));
    check("integer interpretation is the number", await waitForText("Input interpretation"));
    await navigate(`${base}/?color=ff0000`);
    check("named color row", await waitForText("Nearest named color"));
    await navigate(`${base}/?unicode=3042`);
    check("unicode age row", await waitForText("Unicode age"));
    check("block range row", await waitForText("Block range"));
    check("unicode interpretation is the character", await waitForText("あ"));
    await navigate(`${base}/?unicode=U%2B3106C`);
    check("extension G kanji unicode page", await waitForText("U+3106C"));
    await navigate(`${base}/?kanji=${encodeURIComponent("𱁬")}`);
    check("extension G kanji page", await waitForText("Kanji 𱁬"));
    await navigate(`${base}/?emoji=${encodeURIComponent("👍")}`);
    check("skin tone variations row", await waitForText("Skin tone variations"));
    await navigate(`${base}/?chess=${fen}`);
    check("zobrist row", await waitForText("Zobrist hash"));
    await navigate(`${base}/?shogi=${sfen}`);
    check("position hash row", await waitForText("Position hash"));

    // Detail page shows only its own category input, in pods.
    await navigate(`${base}/?integer=42`);
    check(
      "detail page single input",
      await evaluate(`document.querySelectorAll("input").length === 1`),
    );
    check(
      "detail page own input only",
      await evaluate(
        `document.querySelector('input[name="integer"]') !== null && document.querySelector('input[name="color"]') === null`,
      ),
    );
    check("input interpretation pod", await waitForText("Input interpretation"));
    check("factorization pod", await waitForText("Prime factorization"));
    check(
      "document title is factorization",
      await evaluate(`document.title === "42 = 2 × 3 × 7 | Data"`),
    );
    await navigate(`${base}/?number=42`);
    check("legacy number param shows factorization", await waitForText("2^1 × 3^1 × 7^1"));
    check(
      "legacy number param rewritten to integer",
      await evaluate(
        `window.location.search.includes("integer=42") && !window.location.search.includes("number=")`,
      ),
    );
    await navigate(`${base}/?integer=1111111111111111111`);
    check("repunit page loads", await waitForText("1111111111111111111"));
    check("related links pod", await waitForText("Related"));
    check("digit product row", await waitForText("Digit product"));
    await navigate(`${base}/?shogi=${encodeURIComponent("7g7f_3c3d_8h2b+_3a2b")}`);
    check("underscore kifu canonical row", await waitForText("7g7f_3c3d_8h2b+_3a2b"));
    check(
      "legal moves stay a ul of links",
      await evaluate(
        `document.querySelector("ul.move-links") !== null && document.querySelectorAll("ul.move-links li a").length > 0`,
      ),
    );
    check("checking moves row", await waitForText("Checking moves"));
    await navigate(`${base}/?date=2026-12-26`);
    check("next friday 13th row", await waitForText("2027-08-13"));
    check("zodiac sign row", await waitForText("Capricorn"));
    await navigate(`${base}/?integer=10`);
    check("factorial value row", await waitForText("3628800"));
    await navigate(`${base}/?integer=42`);
    check(
      "mathjax euler typesets factorization",
      await evaluate(
        `new Promise((resolve) => { let n = 0; const t = setInterval(() => { if (document.querySelector("mjx-container")) { clearInterval(t); resolve(true); } else if (++n > 150) { clearInterval(t); resolve(false); } }, 200); })`,
      ),
    );
    await navigate(`${base}/`);
    check("top page all inputs", await evaluate(`document.querySelectorAll("input").length === 8`));
    check(
      "readable shogi kifu examples",
      await evaluate(
        `document.body.innerText.includes("☗7六歩☖3四歩☗2二角成☖同銀") && document.body.innerText.includes("7g7f_3c3d_8h2b+_3a2b")`,
      ),
    );
    await navigate(`${base}/?shogi=${encodeURIComponent("▲７六歩 △３四歩 ▲２二角成 △同銀")}`);
    check("canonical kifu rows", await waitForText("☗7六歩☖3四歩☗2二角成☖同銀"));

    // Keyboard: "/" focuses the first input; skip link exists.
    await navigate(`${base}/`);
    check("skip link", await evaluate(`document.querySelector(".skip-link") !== null`));
    await evaluate(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "/" }))`);
    check(
      "slash focuses first input",
      await evaluate(`document.activeElement?.getAttribute("name") === "integer"`),
    );

    // Form submission from the index page.
    await navigate(`${base}/`);
    check("index forms", await waitForText("Integer"));
    await evaluate(`(() => {
      const input = document.querySelector('input[name="integer"]');
      input.value = "42";
      input.form.requestSubmit();
      return true;
    })()`);
    check("form submission navigates", await waitForText("Integer 42"));
    check("form result factorization", await waitForText("2^1 × 3^1 × 7^1"));

    ws.close();
  } finally {
    child.kill("SIGKILL");
    server.close();
  }

  if (failures.length > 0) {
    console.error(`browser check failed: ${failures.join(", ")}`);
    process.exit(1);
  }
  console.log("browser check passed");
}

await main();
