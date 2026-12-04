// Run from the site root with Playwright available: node tools/test-responsive.cjs [chromium|firefox|webkit]
const fs = require("node:fs");
const path = require("node:path");
const playwright = require("playwright");

const root = process.cwd();
const origin = "http://levchin.test";
const engine = process.argv[2] || "chromium";
const locales = ["", ...fs.readdirSync(root).filter(name => fs.existsSync(path.join(root, name, "index.html")))];
const pages = fs.readdirSync(path.join(root, "tools/templates")).filter(name => name.endsWith(".html"));
const widths = new Set([320, 375, 581, 768, 833, 959, 960, 961, 1024, 1194, 1440, 1920, 3840]);
for (const sheet of fs.readdirSync(root).filter(name => name.endsWith(".css"))) {
  const css = fs.readFileSync(path.join(root, sheet), "utf8");
  for (const match of css.matchAll(/(?:min|max)-width\s*:\s*([\d.]+)(px|em)\s*\)/g)) {
    const point = Math.round(Number(match[1]) * (match[2] === "em" ? 16 : 1));
    for (const width of [point - 1, point, point + 1]) if (width >= 320 && width <= 3840) widths.add(width);
  }
}
const stress = "html{font-size:200%!important} *{letter-spacing:.12em!important;word-spacing:.16em!important;line-height:1.5!important} p{margin-bottom:2em!important}";
const failures = new Map();
let checks = 0;
function record(errors, page, width) {
  checks++;
  for (const error of errors) {
    const key = page.split("/").pop() + " " + error;
    if (!failures.has(key)) failures.set(key, { example: page, width, count: 0 });
    failures.get(key).count++;
  }
}
function inspect() {
  const errors = [];
  const viewport = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > viewport + 1) errors.push("document overflow");
  const header = document.querySelector("header");
  const logo = header?.querySelector("img");
  const back = header?.querySelector(".legal-home-link");
  if (back && logo) {
    const a = back.getBoundingClientRect(), b = logo.getBoundingClientRect();
    if (a.right > b.left + 1 && a.left < b.right - 1 && a.bottom > b.top + 1 && a.top < b.bottom - 1) errors.push("header overlap");
  }
  for (const e of document.querySelectorAll("h1,h2,h3,p,label,legend,button,a[href],select,textarea")) {
    if (!e.getClientRects().length || getComputedStyle(e).visibility !== "visible" || e.closest("[hidden],dialog:not([open])")) continue;
    const rect = e.getBoundingClientRect();
    if (rect.width > 2 && (rect.left < -1 || rect.right > viewport + 1)) errors.push("outside " + (e.id || e.classList[0] || e.tagName));
    if (e.clientWidth > 2 && e.scrollWidth > e.clientWidth + 2 && !["auto","scroll"].includes(getComputedStyle(e).overflowX)) errors.push("text overflow " + (e.id || e.classList[0] || e.tagName));
  }
  return [...new Set(errors)];
}
async function run() {
  const browser = await playwright[engine].launch(engine === "chromium" ? {channel:"chrome"} : {});
  try {
    const context = await browser.newContext({reducedMotion:"reduce", hasTouch:true});
    await context.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin || route.request().method() !== "GET") return route.abort();
      let name = url.pathname.endsWith("/") ? url.pathname + "index.html" : url.pathname;
      if (!path.extname(name)) name += ".html";
      const file = path.resolve(root, "." + name);
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.abort();
      return route.fulfill({path:file});
    });
    for (const locale of locales) {
      const page = await context.newPage();
      for (const name of pages) {
        const url = [locale,name].filter(Boolean).join("/");
        await page.goto(origin + "/" + url);
        await page.evaluate(() => document.fonts.ready.then(() => true));
        for (const width of [...widths].sort((a,b)=>a-b)) {
          await page.setViewportSize({width,height:width === 833 ? 240 : width < 600 ? 740 : 680});
          record(await page.evaluate(inspect),url,width);
        }
        await page.setViewportSize({width:320,height:320});
        const style = await page.addStyleTag({content:stress});
        record(await page.evaluate(inspect),url,"320 text 200% + spacing");
        await style.evaluate(e=>e.remove());
        if (name === "index.html") {
          const toggle = page.locator(".mobile-menu-toggle");
          await page.waitForFunction(() => document.querySelector(".site-header").hasAttribute("data-compact-nav"));
          await toggle.focus();
          await page.keyboard.press("Enter");
          const errors = await page.locator(".site-nav").evaluate(nav => {
            const style = getComputedStyle(nav);
            const logo = document.querySelector(".brand-logo").getBoundingClientRect();
            const bottom = nav.getBoundingClientRect().bottom;
            const hero = document.querySelector(".hero-content").getBoundingClientRect();
            return style.flexDirection !== "row" || style.backgroundColor !== "rgba(0, 0, 0, 0)" || nav.getBoundingClientRect().top < logo.bottom - 1 || bottom > hero.top + 1 ? ["open menu layout"] : [];
          });
          await page.keyboard.press("Tab");
          if (!await page.locator(".site-nav").evaluate(n=>n.contains(document.activeElement))) errors.push("menu keyboard focus");
          await page.keyboard.press("Escape");
          if (await toggle.getAttribute("aria-expanded") !== "false") errors.push("menu Escape");
          await page.locator("#letter-open").click();
          record(await page.evaluate(inspect),url,"newsletter open");
          await page.locator("#letter-close").click();
          await toggle.tap();
          if (await toggle.getAttribute("aria-expanded") !== "true") errors.push("touch open");
          await page.setViewportSize({width:1440,height:500});
          await toggle.waitFor({state:"hidden"});
          if (!await page.locator(".site-nav a").first().isVisible()) errors.push("desktop resize");
          // Exercise a live change in label metrics beyond the usual compact breakpoint.
          const nav = page.locator(".site-nav");
          const lastLink = nav.locator("a").last();
          const original = await lastLink.textContent();
          const enlarged = await page.addStyleTag({content:".site-nav .nav-link {font-size:2rem!important;letter-spacing:.16em!important}"});
          await lastLink.evaluate(a => a.textContent = "Privileged communications and correspondence");
          await page.setViewportSize({width:1024,height:250});
          await toggle.waitFor({state:"visible"});
          await toggle.click();
          for (const width of [1024, 640, 320]) {
            await page.setViewportSize({width,height:250});
            await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
            const fit = await nav.evaluate(n => {
              const rect = n.getBoundingClientRect();
              const hero = document.querySelector(".hero-content").getBoundingClientRect();
              return n.scrollWidth <= n.clientWidth + 1 && rect.bottom <= hero.top + 1;
            });
            if (!fit) errors.push("enlarged menu at " + width);
          }
          await enlarged.evaluate(e => e.remove());
          await lastLink.evaluate((a,text) => a.textContent = text, original);
          record(errors,url,"320 menu");
        } else if (name === "contact.html") {
          await page.locator("[data-contact-submit]").click();
          if (!await page.locator('[aria-invalid="true"]').count()) throw Error("Missing form errors: "+url);
          const search = page.locator(".form-select-custom-searchable").first();
          if (await search.count()) {
            await search.locator(".form-select-button").click();
            await search.locator("input[type=search]").fill("33");
            if (!await search.locator(".form-select-option:visible").count()) throw Error("Empty calling-code search: "+url);
            await page.keyboard.press("Escape");
          }
        } else if (name === "newsletter-confirmation.html") {
          await page.locator("#receipt-title").waitFor({state:"visible"});
        }
      }
      await page.close();
    }
  } finally { await browser.close(); }
  console.log(engine, locales.length, "languages,", pages.length, "pages,", widths.size, "widths,", checks, "checks");
  if (failures.size) { console.table(Object.fromEntries(failures)); process.exitCode = 1; }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
