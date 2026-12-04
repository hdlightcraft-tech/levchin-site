/* Development-only generator. Runtime remains plain static HTML/CSS/JS.
   Requires an existing Playwright installation (NODE_PATH may locate it).
   No network access, form submissions or screenshots during generation. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const languages = ['fr', 'en', 'es', 'de', 'it', 'pt', 'ja', 'ko', 'zh'];
const files = ['index.html', 'histoire.html', 'contact.html', 'mentions-legales.html', 'politique-confidentialite.html', 'newsletter-confirmation.html', '404.html'];
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const metadata = JSON.parse(read('i18n/seo.json'));
const accessibility = JSON.parse(read('i18n/accessibility.json'));
function extract(file, start, end, name) {
  const source = read(file);
  return vm.runInNewContext(source.slice(source.indexOf(start), source.indexOf(end)) + `\nJSON.parse(JSON.stringify(${name}))`);
}
const story = extract('maison-copy.js', 'const copy =', 'const article =', 'copy');
const legal = extract('legal-translations.js', 'const legalCopy =', 'function escapeHTML', 'legalCopy');
const privacy = extract('legal-translations.js', 'const privacyCopy =', 'function formatPrivacyDate', 'privacyCopy');
const dates = extract('legal-translations.js', 'const privacyUpdatedLabels =', 'const privacyCopy =', 'privacyUpdatedLabels');
const routes = Object.fromEntries(languages.map(lang => [lang, Object.fromEntries(files.map(file => {
  const prefix = lang === 'fr' ? '/' : `/${lang}/`;
  return [file, prefix + (file === 'index.html' ? '' : path.basename(file, '.html'))];
}))]));
(async () => {
  const browser = await chromium.launch({headless: true, channel: 'chrome'});
  try {
    const page = await browser.newPage();
    await page.route('**/*', route => route.abort());
    const inventory = [];
    for (const language of languages) {
      if (!privacy[language]) throw new Error(`Missing full privacy translation: ${language}`);
      for (const [index, file] of files.entries()) {
        const template = read(`tools/templates/${file}`);
        const result = await page.evaluate(({template, language, index, file, languages, files, routes, metadata, accessibility, story, legal, privacy, dates}) => {
          const doc = new DOMParser().parseFromString(template, 'text/html');
          const urlFor = (lang, file) => routes[lang][file];
          const canonical = 'https://levchin.fr' + urlFor(language, file);
          const seo = metadata[language];
          doc.documentElement.lang = language;
          doc.documentElement.dataset.page = file;
          doc.documentElement.dataset.localized = 'true';
          doc.title = `LEVCHIN | ${seo.titles[index]}`;
          // Old data-title attributes must not overwrite the definitive metadata at runtime.
          for (const lang of languages) doc.querySelector('title').removeAttribute('data-' + lang);
          const meta = (name, content, attribute = 'name') => {
            let element = doc.querySelector(`meta[${attribute}="${name}"]`);
            if (!element) { element = doc.createElement('meta'); element.setAttribute(attribute, name); doc.head.append(element); }
            element.content = content;
          };
          meta('description', seo.descriptions[index]);
          meta('robots', index < 5 ? 'index, follow' : 'noindex, follow');
          for (const prefix of ['og', 'twitter']) {
            const attribute = prefix === 'og' ? 'property' : 'name';
            meta(prefix + ':title', doc.title, attribute);
            meta(prefix + ':description', seo.descriptions[index], attribute);
            meta(prefix + ':image', 'https://levchin.fr/assets/og-image.jpg', attribute);
            meta(prefix + ':image:alt', 'LEVCHIN', attribute);
          }
          meta('og:site_name', 'LEVCHIN', 'property');
          meta('og:locale', seo.locale, 'property');
          meta('og:url', canonical, 'property');
          meta('og:type', 'website', 'property');
          doc.querySelectorAll('link[rel="canonical"], link[hreflang]').forEach(el => el.remove());
          const canonicalLink = doc.createElement('link'); canonicalLink.rel = 'canonical'; canonicalLink.href = canonical; doc.head.append(canonicalLink);
          if (index < 5) for (const lang of [...languages, 'x-default']) {
            const alternate = doc.createElement('link'); alternate.rel = 'alternate'; alternate.hreflang = lang;
            alternate.href = 'https://levchin.fr' + urlFor(lang === 'x-default' ? 'fr' : lang, file); doc.head.append(alternate);
          }
          doc.querySelectorAll('[data-fr]').forEach(el => {
            if (!el.hasAttribute('data-' + language)) throw new Error(`Missing ${language} text in ${file}: ${el.getAttribute('data-fr')}`);
            if (language === 'fr' && el.hasAttribute('data-balanced-about')) return;
            const target = el.querySelector(':scope > .button-text') || el;
            target.textContent = el.getAttribute('data-' + language);
          });
          doc.querySelectorAll('[data-fr-placeholder]').forEach(el => { el.setAttribute('placeholder', el.getAttribute('data-' + language + '-placeholder')); });
          for (const el of doc.querySelectorAll('[aria-label]')) {
            const translations = accessibility[el.getAttribute('aria-label')];
            if (translations) el.setAttribute('aria-label', translations[languages.indexOf(language)]);
          }
          const article = doc.querySelector('.maison-article');
          if (article) {
            article.querySelector('[data-maison-title]').textContent = story[language].title;
            article.querySelector('[data-maison-quote]').textContent = story[language].quote;
            article.querySelectorAll('[data-maison-copy]').forEach(el => {
              el.replaceChildren();
              story[language].paragraphs[Number(el.dataset.maisonCopy)].split('**').forEach((text, i) => {
                if (i % 2) { const strong = doc.createElement('strong'); strong.textContent = text; el.append(strong); }
                else el.append(doc.createTextNode(text));
              });
            });
          }
          const legalBody = doc.querySelector('[data-legal-body]');
          if (legalBody) {
            const container = doc.querySelector('[data-legal-page]');
            const privacyPage = container.dataset.legalPage === 'privacy';
            doc.querySelector('[data-legal-title]').textContent = privacyPage ? legal[language].privacyTitle : legal[language].legalTitle;
            legalBody.replaceChildren(); legalBody.lang = language;
            const updated = new Intl.DateTimeFormat(language === 'pt' ? 'pt-PT' : language, {day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(container.dataset.revised + 'T12:00:00Z'));
            const paragraphs = [dates[language] + (language === 'fr' ? ' : ' : ': ') + updated, ...(privacyPage ? privacy[language] : legal[language].legal.slice(1))];
            paragraphs.forEach((text, i) => {
              const element = doc.createElement(text.startsWith('## ') ? 'h2' : 'p');
              if (!i) element.className = 'legal-updated';
              if (text.startsWith('– ')) element.className = 'legal-list-item';
              element.textContent = text.replace(/^(## |– )/, '').replace(/[;；]$/, '');
              if (text.includes('contact@levchin.fr')) {
                element.replaceChildren(); const parts = text.split('contact@levchin.fr');
                parts.forEach((part, n) => { element.append(doc.createTextNode(part)); if (n < parts.length - 1) { const a = doc.createElement('a'); a.href = 'mailto:contact@levchin.fr'; a.textContent = 'contact@levchin.fr'; element.append(a); } });
              }
              if (text.includes('Cloudflare Turnstile')) {
                const [before, after] = text.split('Cloudflare Turnstile');
                const link = doc.createElement('a');
                link.href = 'https://www.cloudflare.com/turnstile-privacy-policy/';
                link.textContent = 'Cloudflare Turnstile';
                element.replaceChildren(before, link, after);
              }
              legalBody.append(element);
            });
            const back = doc.querySelector('[data-legal-back]');
            (back.querySelector('.button-text') || back).textContent = legal[language].back;
          }
          // Keep resource paths at the root and page links inside the selected language.
          for (const el of doc.querySelectorAll('[src], [href]')) for (const attr of ['src', 'href']) {
            const value = el.getAttribute(attr);
            if (!value || /^(https?:|mailto:|tel:|data:|#)/.test(value)) continue;
            if (el.tagName === 'A') {
              const url = new URL(value, 'https://levchin.fr/');
              const pageName = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
              if (files.includes(pageName)) el.setAttribute(attr, urlFor(language, pageName) + url.search + url.hash);
            } else el.setAttribute(attr, '/' + value.replace(/^\//, ''));
          }
          doc.querySelectorAll('[data-language-select] option').forEach(option => {
            option.toggleAttribute('selected', option.value === language);
            option.dataset.url = urlFor(option.value, file);
          });
          // Crawlable fallback without changing the enhanced selector's visual appearance.
          const select = doc.querySelector('[data-language-select]');
          if (select) {
            const fallback = doc.createElement('noscript');
            const nav = doc.createElement('nav'); nav.setAttribute('aria-label', accessibility.Langue[languages.indexOf(language)]);
            for (const option of select.options) { const link = doc.createElement('a'); link.href = option.dataset.url; link.hreflang = option.value; link.lang = option.value; link.textContent = option.textContent; nav.append(link, doc.createTextNode(' ')); }
            fallback.append(nav); select.closest('label').after(fallback);
          }
          doc.querySelectorAll('script[type="application/ld+json"]').forEach(el => el.remove());
          if (index < 5) {
            const graph = [
              {'@type':'Organization','@id':'https://levchin.fr/#organization',name:'LEVCHIN',url:'https://levchin.fr/',logo:'https://levchin.fr/assets/logo.svg',sameAs:['https://www.instagram.com/maisonlevchin/']},
              {'@type':'WebSite','@id':'https://levchin.fr/#website',name:'LEVCHIN',url:'https://levchin.fr/',inLanguage:languages,publisher:{'@id':'https://levchin.fr/#organization'}},
              {'@type':'WebPage','@id':canonical+'#webpage',url:canonical,name:doc.title,description:seo.descriptions[index],inLanguage:language,isPartOf:{'@id':'https://levchin.fr/#website'}}
            ];
            const json = doc.createElement('script'); json.type = 'application/ld+json'; json.textContent = JSON.stringify({'@context':'https://schema.org','@graph':graph}); doc.head.append(json);
          }
          // Japanese and Korean salutations do not map to the French gendered options.
          if (['ja', 'ko'].includes(language)) doc.querySelectorAll('fieldset.salutations').forEach(el => el.remove());
          const captcha = doc.querySelector('[name="locale"]'); if (captcha) captcha.value = language;
          const newsletterLanguage = doc.querySelector('[name="LANGUE_NEWSLETTER"]'); if (newsletterLanguage) newsletterLanguage.value = language;
          // All generated images keep their existing artwork; only intrinsic dimensions are supplied.
          
          return {html: '<!DOCTYPE html>\n' + doc.documentElement.outerHTML + '\n', title:doc.title, description:seo.descriptions[index], canonical};
        }, {template, language, index, file, languages, files, routes, metadata, accessibility, story, legal, privacy, dates});
        const destination = path.join(root, language === 'fr' ? '' : language, file);
        fs.mkdirSync(path.dirname(destination), {recursive:true}); fs.writeFileSync(destination, result.html);
        inventory.push({language,file,title:result.title,description:result.description,url:result.canonical,indexable:index<5});
      }
    }
    fs.writeFileSync(path.join(root, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + inventory.filter(p=>p.indexable).map(p=>`  <url><loc>${p.url}</loc></url>`).join('\n') + '\n</urlset>\n');
    fs.writeFileSync(path.join(root,'i18n/metadata-inventory.json'), JSON.stringify(inventory,null,2)+'\n');
    console.log(`Generated ${inventory.length} pages; ${inventory.filter(p=>p.indexable).length} indexable URLs.`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
