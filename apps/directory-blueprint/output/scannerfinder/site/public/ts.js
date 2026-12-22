// Turnstile (Cloudflare, anti-bot) pentru formularele site-ului. Se încarcă abia când cineva atinge un formular și se vede doar dacă trebuie bifat ceva.
// În formular: <div data-ts></div> = scriptul paginii cere tokenul cu `await tsToken(form)`; <div data-ts="post"></div> = formular POST clasic, îl trimitem de aici.
// Tokenul merge o singură dată: fiecare apel dă altul. Serverul verifică și refuză cererile fără token. Pe localhost: cheia de test Cloudflare.
(function () {
  var KEY = '0x4AAAAAAG8-LB-vbyDdEYk1', TEST = '1x00000000000000000000AA', NAME = 'cf-turnstile-response', api, st = new Map();
  function load() { // script încărcat dinamic: s.onload, nu turnstile.ready()
    return api || (api = new Promise(function (ok, bad) {
      var s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true;
      s.onload = ok; s.onerror = function () { api = null; s.remove(); bad(new Error('turnstile')); };
      document.head.appendChild(s);
    }));
  }
  function widget(f) {
    if (st.has(f)) return st.get(f).ready;
    var w = { tok: '' }; st.set(f, w);
    return w.ready = load().then(function () {
      var loc = f.querySelector('[data-ts]'), d = document.createElement('div');
      d.style.position = 'absolute'; // nu ocupă loc în formular cât timp nu cere nimic
      loc.appendChild(d);
      w.id = turnstile.render(d, {
        sitekey: /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? TEST : loc.dataset.key || KEY,
        language: (document.documentElement.lang || 'ro').slice(0, 2), theme: loc.dataset.theme || 'light', appearance: 'interaction-only', 'response-field': false,
        size: loc.clientWidth && loc.clientWidth < 300 ? 'compact' : 'normal',
        'before-interactive-callback': function () { d.style.position = ''; d.style.margin = '10px 0'; w.om = true; },
        callback: function (t) { w.tok = t; }, 'expired-callback': function () { w.tok = ''; },
      });
      return w;
    }).catch(function (e) { st.delete(f); throw e; });
  }
  window.tsToken = async function (f) {
    var t = '';
    try {
      var w = await widget(f);
      if (w.used) { w.used = false; w.tok = ''; turnstile.reset(w.id); }
      for (var i = 0; !w.tok && i < (w.om ? 600 : 75); i++) await new Promise(function (r) { setTimeout(r, 200); }); // 15 s; 2 minute dacă omul are ceva de bifat
      t = w.tok; w.tok = ''; w.used = true;
    } catch (e) { /* fără token: serverul refuză și pagina arată eroarea */ }
    var h = f.querySelector('input[name="' + NAME + '"]');
    if (!h) { h = document.createElement('input'); h.type = 'hidden'; h.name = NAME; f.appendChild(h); }
    h.value = t;
    return t;
  };
  document.querySelectorAll('[data-ts]').forEach(function (loc) {
    var f = loc.closest('form'), gata = false, lucru = false;
    if (!f) return;
    f.addEventListener('focusin', function () { widget(f).catch(function () {}); }, { once: true });
    if (loc.dataset.ts !== 'post') return;
    f.addEventListener('submit', function (e) {
      if (gata) { gata = false; return; }
      e.preventDefault(); e.stopImmediatePropagation();
      if (lucru) return;
      lucru = true;
      var b = e.submitter;
      tsToken(f).then(function () { lucru = false; gata = true; f.requestSubmit(b || undefined); gata = false; });
    }, true);
  });
})();
