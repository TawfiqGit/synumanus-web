/**
 * Consentement aux cookies et mesure d'audience GA4 (Franky, 07/12/2026).
 *
 * Règles CNIL appliquées :
 * - aucun traceur avant un « Accepter » explicite (GA4 n'est même pas téléchargé avant) ;
 * - « Refuser » aussi visible et aussi simple que « Accepter » ;
 * - choix conservé 6 mois, puis redemandé ; cookies GA4 limités à 13 mois ;
 * - choix modifiable à tout moment (lien « Gestion des cookies » du pied de page).
 * Sans identifiant GA4 dans config.js (ga4MeasurementId), rien n'est affiché ni chargé.
 *
 * window.synTrack(nom, paramètres) : événement de mesure, ignoré sans consentement.
 * Ne jamais y passer de donnée personnelle (e-mail, nom, téléphone, texte libre).
 */
(() => {
  const id = String(window.SYNUMANUS_CONFIG?.ga4MeasurementId || '');
  const KEY = 'synumanusConsent';
  const SIX_MONTHS = 1000 * 60 * 60 * 24 * 182;
  const queue = [];
  let loaded = false;

  window.synTrack = (name, params = {}) => {
    if (!/^[a-z0-9_]{1,40}$/.test(name)) return;
    if (loaded && typeof window.gtag === 'function') window.gtag('event', name, params);
    else if (readChoice() === 'accepted') queue.push([name, params]);
  };

  const openLinks = document.querySelectorAll('[data-consent-open]');
  if (!/^G-[A-Z0-9]{4,15}$/.test(id)) {
    openLinks.forEach((el) => { el.closest('li')?.setAttribute('hidden', ''); });
    return;
  }

  function readChoice() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (saved && (saved.choice === 'accepted' || saved.choice === 'refused') && Date.now() - saved.at < SIX_MONTHS) return saved.choice;
    } catch (_) { /* stockage indisponible : on redemande */ }
    return '';
  }

  const saveChoice = (choice) => {
    try { localStorage.setItem(KEY, JSON.stringify({ choice, at: Date.now() })); } catch (_) { /* no-op */ }
  };

  const deleteGaCookies = () => {
    const host = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^_ga/.test(n)).forEach((name) => {
      [location.hostname, '.' + host].forEach((domain) => {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${domain}`;
      });
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
    });
  };

  const loadGa = () => {
    if (loaded) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    // Cookies limités à 13 mois (recommandation CNIL).
    window.gtag('config', id, { cookie_expires: 60 * 60 * 24 * 395, cookie_flags: 'SameSite=Lax;Secure' });
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    document.head.appendChild(script);
    loaded = true;
    queue.splice(0).forEach(([name, params]) => window.gtag('event', name, params));
  };

  let banner = null;
  const closeBanner = () => { banner?.remove(); banner = null; };
  const showBanner = () => {
    if (banner) return;
    banner = document.createElement('section');
    banner.className = 'consent-banner';
    banner.setAttribute('aria-labelledby', 'consent-title');
    banner.innerHTML = `
      <div class="consent-inner">
        <div class="consent-text">
          <h2 id="consent-title" class="consent-title">Mesure d’audience</h2>
          <p>Avec votre accord, nous utilisons Google Analytics pour savoir quelles pages sont utiles et améliorer le site. Aucune publicité. Vous pouvez changer d’avis à tout moment. <a class="link" href="/politique-confidentialite/#cookies">En savoir plus</a></p>
        </div>
        <div class="consent-actions">
          <button class="btn btn-secondary" type="button" data-consent="refused">Refuser</button>
          <button class="btn btn-secondary" type="button" data-consent="accepted">Accepter</button>
        </div>
      </div>`;
    banner.addEventListener('click', (event) => {
      const choice = event.target.closest('[data-consent]')?.dataset.consent;
      if (!choice) return;
      saveChoice(choice);
      closeBanner();
      if (choice === 'accepted') loadGa();
      else if (loaded) { deleteGaCookies(); location.reload(); } else deleteGaCookies();
    });
    document.body.appendChild(banner);
  };

  openLinks.forEach((el) => el.addEventListener('click', (event) => { event.preventDefault(); showBanner(); banner?.querySelector('button')?.focus(); }));

  const choice = readChoice();
  if (choice === 'accepted') loadGa();
  else if (!choice) showBanner();

  // Rendez-vous réservé : pages de remerciement atteintes après la réservation.
  if (['/rendez-vous-confirme/', '/campagne/diagnostic-automatisation/merci/'].includes(location.pathname)) {
    window.synTrack('rendez_vous_reserve', { page: location.pathname });
  }

  // Événements transverses : clic vers Google Play (réalisations).
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href*="play.google.com"]');
    if (link) window.synTrack('clic_google_play', { page: location.pathname });
  });
})();
