// Request a fresh invisible challenge only when the visitor submits a valid form.
(() => {
  let library;
  function loadLibrary() {
    if (window.turnstile) return Promise.resolve(window.turnstile);
    if (!library) library = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const timer = setTimeout(fail, 15000);
      function fail() {
        clearTimeout(timer);
        script.remove();
        library = undefined;
        reject(new Error('Verification unavailable'));
      }
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.onerror = fail;
      script.onload = () => {
        if (!window.turnstile) return fail();
        clearTimeout(timer);
        window.turnstile.ready(() => resolve(window.turnstile));
      };
      document.head.append(script);
    });
    return library;
  }

  window.submitLevchinForm = async (form, data, action, language) => {
    const config = await fetch('/api/widget.php', {signal: AbortSignal.timeout(10000)});
    if (!config.ok) throw new Error('Verification unavailable');
    const sitekey = (await config.json())[action];
    if (!sitekey) throw new Error('Verification unavailable');
    const api = await loadLibrary();
    const container = document.createElement('div');
    form.append(container);
    let id, timer;
    try {
      const token = await new Promise((resolve, reject) => {
        const fail = () => reject(new Error('Verification unavailable'));
        timer = setTimeout(fail, 30000);
        id = api.render(container, {sitekey, action, language, execution:'execute',
          callback:resolve, 'error-callback':fail, 'expired-callback':fail, 'timeout-callback':fail});
        api.execute(container);
      });
      const response = await fetch('/api/forms.php', {method:'POST', mode:'same-origin', referrerPolicy:'same-origin',
        headers:{'Content-Type':'application/json'}, signal:AbortSignal.timeout(25000),
        body:JSON.stringify({...Object.fromEntries(data), language, action, token})});
      if (!response.ok || (await response.json()).success !== true) throw new Error('Submission unavailable');
    } finally {
      clearTimeout(timer);
      if (id !== undefined) api.remove(id);
      container.remove();
    }
  };
})();

