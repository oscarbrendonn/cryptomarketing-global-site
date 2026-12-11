(() => {
  'use strict';
  const dialog = document.getElementById('help-dialog');
  const launcher = document.querySelector('.help-launcher');
  if (!dialog || !launcher || typeof dialog.showModal !== 'function') return;
  const form = dialog.querySelector('form');
  const status = dialog.querySelector('.help-status');
  const submit = dialog.querySelector('.help-submit');
  const texts = JSON.parse(dialog.querySelector('[data-help-messages]').textContent);
  let opener = launcher;
  let busy = false;
  const show = (trigger) => {
    if (dialog.open) return;
    opener = trigger || launcher;
    launcher.setAttribute('aria-expanded', 'true');
    dialog.showModal();
    dialog.querySelector('.help-close').focus({preventScroll:true});
  };
  const close = () => dialog.close();
  launcher.hidden = false;
  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-help-open]');
    if (target) { event.preventDefault(); show(target); }
  });
  dialog.querySelector('.help-close').addEventListener('click', close);
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) close();
  });
  dialog.addEventListener('close', () => {
    launcher.setAttribute('aria-expanded', 'false');
    if (opener?.isConnected) opener.focus({preventScroll:true});
  });
  dialog.querySelectorAll('[data-help-anchor]').forEach(a => a.addEventListener('click', close));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || !form.reportValidity()) return;
    const honey = form.elements.namedItem('_honey') || form.elements.namedItem('website');
    if (honey?.value) { status.textContent = texts.failed; return; }
    const email = form.elements.email.value.trim();
    const message = form.elements.message.value.trim();
    if (/\bxnxx\b/iu.test(message)) { status.textContent = texts.failed; return; }
    if (!message) { form.elements.message.focus(); return; }
    busy = true; submit.disabled = true; submit.textContent = texts.sending; status.textContent = '';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    try {
      const canonical = document.querySelector('link[rel=canonical]')?.href || location.origin + location.pathname;
      const response = await fetch(form.action, {
        method:'POST', headers:{'Content-Type':'application/json','Accept':'application/json'},
        body:JSON.stringify({email, message, page:canonical, language:document.documentElement.lang,
          _subject:form.dataset.subject, _template:'table', _captcha:'false', _honey:'', _blacklist:'xnxx'}),
        signal:controller.signal, credentials:'omit', referrerPolicy:'origin'
      });
      const result = await response.json();
      if (!response.ok || !(result.success === true || result.success === 'true')) throw new Error('Delivery not accepted');
      form.reset(); status.textContent = texts.sent;
    } catch (e) {
      status.textContent = texts.failed;
    } finally {
      clearTimeout(timeout); busy = false; submit.disabled = false; submit.textContent = texts.send;
    }
  });
})();
