const fs=require('fs'),http=require('http'),path=require('path');const {chromium}=require('playwright');const root=path.resolve(__dirname,'..');const inventory=require('../i18n/metadata-inventory.json');
(async()=>{const server=http.createServer((req,res)=>{let name=decodeURIComponent(req.url.split('?')[0]);if(name.endsWith('/'))name+='index.html';else if(inventory.some(item=>new URL(item.url).pathname===name))name+='.html';let file=path.join(root,name);if(!fs.existsSync(file)){res.writeHead(404);return res.end('Missing');}res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'application/javascript; charset=utf-8':file.endsWith('.css')?'text/css':file.endsWith('.svg')?'image/svg+xml':'application/octet-stream');res.end(fs.readFileSync(file));});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;const browser=await chromium.launch({headless:true,channel:'chrome'});const results=[];try{for(const js of [false,true]){const context=await browser.newContext({javaScriptEnabled:js});await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));for(const item of inventory){if(item.file==='newsletter-confirmation.html')continue;await page.goto(base+new URL(item.url).pathname);await page.waitForTimeout(30);const check=await page.evaluate(()=>({lang:document.documentElement.lang,title:document.title,h1:document.querySelectorAll('h1').length,canonical:document.querySelector('link[rel=canonical]')?.href,alternate:document.querySelectorAll('link[hreflang]').length,text:document.body.innerText,resources:[...document.querySelectorAll('[src],link[rel=stylesheet]')].map(e=>e.getAttribute('src')||e.getAttribute('href'))}));const failures=[];if(check.lang!==item.language)failures.push('lang');if(check.title!==item.title)failures.push('title');if(check.canonical!==item.url)failures.push('canonical');if(item.indexable&&check.alternate!==10)failures.push('hreflang');if(check.h1!==1)failures.push('h1:'+check.h1);for(const resource of check.resources){if(resource.startsWith('/')){let p=resource.split('?')[0];if(!fs.existsSync(path.join(root,p)))failures.push('missing:'+p);}}for(const width of [320,390,768,1366,1920]){await page.setViewportSize({width,height:900});if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))failures.push('overflow:'+width);}results.push({language:item.language,file:item.file,js,failures});}await context.close();results.push({js,errors});}const context=await browser.newContext({reducedMotion:'reduce'});await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.fulfill({status:200,contentType:'application/json',body:'{"success":true}'}));await context.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new Error('Storage denied')}})});const p=await context.newPage();await p.goto(base+'/en/');await p.locator('#letter-open').click();if(!await p.locator('#letter-dialog').evaluate(e=>e.open))throw Error('Modal not opened');await p.keyboard.press('Escape');if(await p.locator('#letter-dialog').evaluate(e=>e.open))throw Error('Modal not closed');await p.locator('#language-trigger').click();await p.locator('[data-language-value="de"]').click();await p.waitForURL('**/de/');if(await p.locator('html').getAttribute('lang')!=='de')throw Error('Language navigation');await p.goto(base+'/en/contact.html');await p.locator('[data-contact-submit]').click();if(!await p.locator('[data-contact-error]').evaluate(e=>e.classList.contains('is-visible')))throw Error('Required fields validation');await p.locator('#contact-email').fill('audit@example.invalid');await p.locator('#contact-lastname').fill('Audit');await p.locator('#contact-message').fill('Local test intercepted before any delivery.');
const submitContact = p.locator('[data-contact-submit]');
const subject = p.locator('#contact-subject');
const detail = p.locator('#contact-subject-detail');
await submitContact.click();
if (await subject.getAttribute('aria-invalid') !== 'true') throw Error('Missing subject accepted');
await subject.selectOption('other');
await detail.fill('   ');
await submitContact.click();
if (await detail.getAttribute('aria-invalid') !== 'true') throw Error('Blank custom subject accepted');
await detail.fill('Private draft');
await subject.selectOption('press');
if (await detail.isVisible() || await detail.inputValue()) throw Error('Inactive subject retained');
let submittedSubjects = [];
await p.route('**/api/widget.php', route => route.fulfill({json:{contact:'mock',newsletter:'mock'}}));
await p.route('**/form-security.js*', async route => {
  const script=fs.readFileSync(path.join(root,'form-security.js'),'utf8');
  await route.fulfill({contentType:'application/javascript',body:"window.turnstile={render:(el,o)=>{el.options=o;return 'mock'},execute:el=>el.options.callback('synthetic'),remove:()=>{}};"+script});
});
await p.reload();
await p.locator('#contact-email').fill('audit@example.invalid');
await p.locator('#contact-lastname').fill('Audit');
await p.locator('#contact-message').fill('Local test');
await subject.selectOption('press');
await p.route('**/api/forms.php', async route => {
  submittedSubjects = [route.request().postDataJSON().CONTACT_SUBJECT];
  await route.fulfill({contentType:'application/json',body:'{"success":true}'});
});
await submitContact.click();
await p.locator('[data-contact-result]').waitFor({state:'visible'});
if (JSON.stringify(submittedSubjects) !== '["Press and media"]') throw Error('Incorrect preset subject');
for (const lang of ['fr','en','es','de','it','pt','ja','ko','zh']) {
  await p.goto(base + (lang === 'fr' ? '' : '/' + lang) + '/contact');
  await p.locator('#contact-email').fill('audit@example.invalid');
  await p.locator('#contact-lastname').fill('Audit');
  await p.locator('#contact-message').fill('Local test');
  await subject.selectOption('other');
  await detail.fill('  Test subject  ');
  await submitContact.click();
  const status = p.locator('[data-contact-result]');
  await status.waitFor({state:'visible'});
  if (JSON.stringify(submittedSubjects) !== '["Test subject"]' || await detail.isVisible()) throw Error('Custom subject or reset failed');
  for (const width of [320,390,768,1366,1920]) {
    await p.setViewportSize({width,height:900});
    await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const layout = await status.evaluate(el => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return [range.getClientRects().length, el.scrollWidth-el.clientWidth];
    });
    if (layout[0] !== 1 || layout[1] > 1) throw Error('Confirmation layout '+lang+' '+width+' '+layout);
  }
}
await p.goto(base+'/en/');await p.locator('#letter-open').click();await p.locator('#newsletter-email').fill('audit@example.invalid');await p.locator('#newsletter-consent').check();await p.locator('#newsletter-form').evaluate(e=>e.requestSubmit());await p.getByText('Check your inbox to confirm your subscription.').waitFor();for (const language of [...new Set(inventory.map(item => item.language))]) {
  const prefix = language === 'fr' ? '' : '/' + language;
  await p.goto(base + prefix + '/');
  await p.locator('#letter-open').click();
  await p.locator('#newsletter-email').fill('trial@example.invalid');
  await p.locator('#newsletter-consent').check();
  const response = p.waitForResponse('**/api/forms.php');
  await p.locator('#newsletter-form').evaluate(form => form.requestSubmit());
  const payload = (await response).request().postDataJSON();
  if (payload.action !== 'newsletter' || payload.language !== language || payload.OPT_IN !== '1' || !payload.token) throw Error('Newsletter data '+language);
  await p.waitForFunction(() => !document.querySelector('#newsletter-form').hasAttribute('aria-busy'));
  if (!await p.locator('#newsletter-status').isVisible() || await p.locator('#letter-receipt').isVisible()) throw Error('DOI status '+language);
}
await p.route('**/api/forms.php', r => r.fulfill({status:503,json:{success:false}}));
await p.goto(base+'/contact');
await p.locator('#contact-email').fill('audit@example.invalid');
await p.locator('#contact-lastname').fill('Audit');
await p.locator('#contact-message').fill('Service temporarily unavailable');
await subject.selectOption('press');
await submitContact.click();
await p.getByText('Votre envoi n’a pas pu être confirmé. Réessayez dans un instant.').waitFor();
if (!await submitContact.isEnabled()) throw Error('Retry button unavailable');
await p.goto(base+'/newsletter-confirmation.html?lang=ja');await p.waitForURL('**/ja/#newsletter');fs.mkdirSync(path.join(root,'tools/screenshots'),{recursive:true});for(const [url,width,name] of [['/histoire.html',1366,'histoire-fr-desktop'],['/ja/histoire.html',390,'histoire-ja-mobile'],['/de/contact.html',390,'contact-de-mobile']]){await p.setViewportSize({width,height:900});await p.goto(base+url);await p.screenshot({path:path.join(root,'tools/screenshots',name+'.png'),fullPage:true});}await context.close();results.push({interactions:'PASS: storage denied, reduced motion, modal open/Escape, language URL, confirmation route, contact validation and mocked success, newsletter mocked success'});fs.writeFileSync(path.join(root,'i18n/test-results.json'),JSON.stringify(results,null,2));const failed=results.filter(r=>r.failures?.length||r.errors?.length);console.log(JSON.stringify(failed,null,2));if(failed.length)process.exitCode=1;console.log('Checked '+results.filter(r=>r.file).length+' page contexts across five widths');}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1});
