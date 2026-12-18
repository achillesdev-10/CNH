/* CNH Service — bandeau de consentement (témoins et mesure d'audience)
 * Aucun cookie publicitaire ni tiers. Le choix est gardé dans localStorage.
 * La mesure d'audience interne (compteur de visites) n'est envoyée qu'après « Tout accepter ».
 */
(function () {
  'use strict';

  var CONSENT_KEY = 'cnh_cookie_consent';
  var VISIT_KEY = 'cnh_visit_sent';

  function readConsent() {
    try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; }
  }
  function saveConsent(value) {
    try { localStorage.setItem(CONSENT_KEY, value); } catch (e) {}
  }
  function sessionGet(key) {
    try { return sessionStorage.getItem(key); } catch (e) { return null; }
  }
  function sessionSet(key, value) {
    try { sessionStorage.setItem(key, value); } catch (e) {}
  }

  function sendVisit() {
    var choice = readConsent();
    if (choice !== 'accepted') return;
    if (sessionGet(VISIT_KEY) === '1') return;
    sessionSet(VISIT_KEY, '1');
    try {
      fetch('/api/stats/visit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
        keepalive: true
      }).catch(function () {});
    } catch (e) {}
  }

  function injectStyle() {
    if (document.getElementById('cnh-consent-style')) return;
    var style = document.createElement('style');
    style.id = 'cnh-consent-style';
    style.textContent =
      '.cnh-cookie-banner{position:fixed;z-index:10050;left:16px;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));margin:0 auto;max-width:780px;background:#0f172a;color:#f8fafc;border:1px solid #334155;border-radius:14px;box-shadow:0 18px 50px rgba(2,6,23,.45);padding:18px 20px;display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;font-size:.9rem;line-height:1.5}' +
      '.cnh-cookie-banner[hidden]{display:none}' +
      '.cnh-cookie-text{flex:1 1 340px;min-width:0}' +
      '.cnh-cookie-text strong{display:block;font-size:.98rem;font-weight:800;margin-bottom:4px;color:#fff}' +
      '.cnh-cookie-text p{margin:0;color:#cbd5e1}' +
      '.cnh-cookie-text a{color:#7dd3fc;text-decoration:underline;font-weight:600}' +
      '.cnh-cookie-actions{display:flex;gap:10px;flex-wrap:wrap;flex:0 0 auto}' +
      '.cnh-cookie-actions button{font-family:inherit;font-size:.88rem;font-weight:700;border-radius:10px;padding:11px 16px;min-height:44px;cursor:pointer;border:2px solid transparent;transition:background .2s ease,border-color .2s ease,color .2s ease}' +
      '.cnh-cookie-accept{background:#fff;color:#0f172a}' +
      '.cnh-cookie-accept:hover{background:#e0f2fe}' +
      '.cnh-cookie-refuse{background:transparent;color:#f8fafc;border-color:#94a3b8}' +
      '.cnh-cookie-refuse:hover{border-color:#fff;background:rgba(255,255,255,.08)}' +
      '.cnh-cookie-actions button:focus-visible,.cnh-cookie-text a:focus-visible{outline:3px solid #38bdf8;outline-offset:2px}' +
      '.cnh-cookie-actions button[aria-pressed="true"]{box-shadow:0 0 0 3px #38bdf8}' +
      '@media(max-width:640px){.cnh-cookie-banner{left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));padding:16px;gap:12px}.cnh-cookie-actions{width:100%}.cnh-cookie-actions button{flex:1 1 120px}}';
    (document.head || document.documentElement).appendChild(style);
  }

  function buildBanner() {
    var existing = document.getElementById('cnhCookieBanner');
    if (existing) return existing;
    injectStyle();
    var banner = document.createElement('div');
    banner.id = 'cnhCookieBanner';
    banner.className = 'cnh-cookie-banner';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-modal', 'false');
    banner.setAttribute('aria-labelledby', 'cnhCookieTitle');
    banner.setAttribute('aria-describedby', 'cnhCookieText');
    banner.hidden = true;
    banner.innerHTML =
      '<div class="cnh-cookie-text">' +
        '<strong id="cnhCookieTitle">Respect de votre vie privée</strong>' +
        '<p id="cnhCookieText">Nous utilisons des témoins essentiels au fonctionnement du site et une mesure d\'audience interne, sans publicité ni traceur tiers. Cette mesure n\'est activée qu\'avec votre accord. Pour en savoir plus, consultez notre <a href="/confidentialite">politique de confidentialité</a> et nos <a href="/conditions">conditions d\'utilisation</a>.</p>' +
      '</div>' +
      '<div class="cnh-cookie-actions">' +
        '<button type="button" class="cnh-cookie-accept" data-consent-choice="accepted">Tout accepter</button>' +
        '<button type="button" class="cnh-cookie-refuse" data-consent-choice="refused">Tout refuser</button>' +
      '</div>';
    document.body.appendChild(banner);
    banner.querySelectorAll('[data-consent-choice]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        saveConsent(btn.getAttribute('data-consent-choice'));
        banner.hidden = true;
        updatePressed();
        if (readConsent() === 'accepted') sendVisit();
      });
    });
    return banner;
  }

  function updatePressed() {
    var choice = readConsent();
    document.querySelectorAll('[data-consent-choice]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-consent-choice') === choice ? 'true' : 'false');
    });
  }

  function openBanner() {
    var banner = buildBanner();
    updatePressed();
    banner.hidden = false;
  }

  window.CNHConsent = {
    get: readConsent,
    open: openBanner,
    close: function () { var b = document.getElementById('cnhCookieBanner'); if (b) b.hidden = true; }
  };

  function init() {
    var banner = buildBanner();
    updatePressed();
    if (!readConsent()) banner.hidden = false;
    document.addEventListener('click', function (e) {
      var trigger = e.target.closest ? e.target.closest('[data-consent-open]') : null;
      if (trigger) {
        e.preventDefault();
        openBanner();
      }
    });
    sendVisit();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
