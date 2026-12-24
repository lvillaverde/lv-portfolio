/*
 * Runs after `react-scripts build`. Opens every page listed in src/data/seo.json
 * in headless Chrome and saves the rendered HTML into build/, so crawlers that
 * don't run JavaScript get real content instead of an empty <div id="root">.
 *
 * Output:
 *   build/index.html        home, pre-rendered
 *   build/<route>.html      one per case study (GitHub Pages serves it at /<route>)
 *   build/404.html          the plain app shell, so unknown URLs still boot the app
 *   build/sitemap.xml
 */
const fs = require("fs");
const http = require("http");
const path = require("path");
const puppeteer = require("puppeteer");
const seo = require("../src/data/seo.json");

const BUILD_DIR = path.join(__dirname, "..", "build");
const EMPTY_ROOT = '<div id="root"></div>';
const MIME = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".gif": "image/gif", ".ico": "image/x-icon", ".woff": "font/woff",
  ".woff2": "font/woff2", ".mp4": "video/mp4", ".webm": "video/webm",
};

const escapeHtml = (s) =>
  s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Static file server for build/. Any non-file URL gets the untouched app shell.
function serve(shell) {
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    const file = path.join(BUILD_DIR, urlPath);
    const isFile =
      file.startsWith(BUILD_DIR) && urlPath !== "/" && urlPath !== "/index.html" &&
      fs.existsSync(file) && fs.statSync(file).isFile();
    if (isFile) {
      res.writeHead(200, { "Content-Type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream" });
      fs.createReadStream(file).pipe(res);
    } else {
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(shell);
    }
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

function buildPage(shell, page, rootHtml) {
  const url = seo.siteUrl + (page.path === "/" ? "/" : page.path);
  const title = escapeHtml(page.title);
  const description = escapeHtml(page.description);
  const headTags = [
    `<title>${title}</title>`,
    `<meta data-seo="description" name="description" content="${description}"/>`,
    `<link data-seo="canonical" rel="canonical" href="${url}"/>`,
    `<meta data-seo="og:title" property="og:title" content="${title}"/>`,
    `<meta data-seo="og:description" property="og:description" content="${description}"/>`,
    `<meta data-seo="og:url" property="og:url" content="${url}"/>`,
  ].join("");

  return shell
    .replace(/<title>[\s\S]*?<\/title>/, "")
    .replace(/<(meta|link)\b[^>]*\bdata-seo=[^>]*>/g, "")
    .replace("</head>", () => `${headTags}</head>`)
    .replace(EMPTY_ROOT, () => `<div id="root" data-prerendered>${rootHtml}</div>`);
}

async function main() {
  const shell = fs.readFileSync(path.join(BUILD_DIR, "index.html"), "utf8");
  if (!shell.includes(EMPTY_ROOT)) {
    throw new Error("build/index.html is not a fresh app shell. Run `react-scripts build` first.");
  }

  const server = await serve(shell);
  const origin = `http://127.0.0.1:${server.address().port}`;
  // --no-sandbox: required on GitHub's Ubuntu runners; we only load our own build.
  const browser = await puppeteer.launch({ args: ["--no-sandbox"] });

  try {
    for (const page of seo.pages) {
      const tab = await browser.newPage();
      await tab.setViewport({ width: 1440, height: 900 });
      // Reduced motion makes the app render its final state instead of mid-animation frames.
      await tab.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
      // Don't hit analytics or other third parties while snapshotting.
      await tab.setRequestInterception(true);
      tab.on("request", (req) => (req.url().startsWith(origin) ? req.continue() : req.abort()));
      const errors = [];
      tab.on("pageerror", (err) => errors.push(err.message));

      await tab.goto(origin + page.path, { waitUntil: "networkidle0" });
      await tab.waitForSelector("#root h1");
      await new Promise((r) => setTimeout(r, 1000));

      if (errors.length) throw new Error(`${page.path} threw while rendering: ${errors.join("; ")}`);
      if (new URL(tab.url()).pathname !== page.path) {
        throw new Error(`${page.path} redirected to ${tab.url()}. Is the route missing from src/App.js?`);
      }

      const rootHtml = await tab.evaluate(() => document.getElementById("root").innerHTML);
      const outFile = page.path === "/" ? "index.html" : `${page.path.slice(1)}.html`;
      fs.writeFileSync(path.join(BUILD_DIR, outFile), buildPage(shell, page, rootHtml));
      console.log(`prerendered ${page.path} -> build/${outFile} (${Math.round(rootHtml.length / 1024)} KB)`);
      await tab.close();
    }
  } finally {
    await browser.close();
    server.close();
  }

  fs.writeFileSync(path.join(BUILD_DIR, "404.html"), shell);

  const today = new Date().toISOString().slice(0, 10);
  const urls = seo.pages
    .map((p) => `  <url><loc>${seo.siteUrl}${p.path === "/" ? "/" : p.path}</loc><lastmod>${today}</lastmod></url>`)
    .join("\n");
  fs.writeFileSync(
    path.join(BUILD_DIR, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
  );
  console.log("wrote build/404.html and build/sitemap.xml");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
