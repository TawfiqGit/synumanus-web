/**
 * Synumanus — compléments d'accessibilité et de comportement de la refonte v2.
 * script.js (existant) gère déjà : sous-menus, menu mobile, newsletter, WhatsApp, FAQ, apparitions.
 */
(() => {
  const menuButton = document.querySelector('[data-menu-button]');
  const mobileNav = document.querySelector('[data-mobile-nav]');

  /** closeMobileNav(returnFocus): void — ferme le panneau mobile et rend le focus au bouton. */
  const closeMobileNav = (returnFocus) => {
    if (!menuButton || !mobileNav || !mobileNav.classList.contains('open')) return;
    menuButton.click();
    if (returnFocus) menuButton.focus();
  };

  if (menuButton && mobileNav) {
    const syncLabel = () => {
      const open = menuButton.getAttribute('aria-expanded') === 'true';
      menuButton.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
      // Le panneau fermé ne doit pas être atteint au clavier ni lu par les lecteurs d'écran.
      if (open) mobileNav.removeAttribute('inert'); else mobileNav.setAttribute('inert', '');
      if (open) placeMobileNav();
    };
    // Le panneau démarre sous le header, quelle que soit la position du bandeau d'annonce,
    // et suit le header si la page défile encore (ex. défilement doux vers une section) : le bouton « Fermer » reste visible.
    const placeMobileNav = () => { mobileNav.style.top = `${Math.round(menuButton.closest('[data-header]').getBoundingClientRect().bottom)}px`; };
    window.addEventListener('scroll', () => { if (mobileNav.classList.contains('open')) placeMobileNav(); }, { passive: true });
    syncLabel();
    new MutationObserver(syncLabel).observe(menuButton, { attributes: true, attributeFilter: ['aria-expanded'] });
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeMobileNav(true); });
    window.matchMedia('(min-width: 960px)').addEventListener('change', (event) => { if (event.matches) closeMobileNav(false); });
  }

  // Lien vers une section de la page en cours (ex. À propos › Notre histoire) : aucune page ne se charge,
  // donc on referme nous-mêmes le menu ouvert pour laisser voir la section atteinte.
  document.addEventListener('click', (event) => {
    const link = event.target.closest('.nav-menu a[href*="#"], [data-mobile-nav] a[href*="#"]');
    if (!link || link.pathname !== location.pathname || !link.hash) return;
    closeMobileNav(false);
    document.querySelectorAll('.nav-hub.open').forEach((hub) => {
      hub.classList.remove('open');
      hub.querySelector('[aria-expanded]')?.setAttribute('aria-expanded', 'false');
    });
  });

  // Sous-menu desktop : Échap rend le focus au déclencheur (B3 §0.1).
  document.querySelectorAll('.nav-hub').forEach((hub) => {
    const trigger = hub.querySelector('[aria-expanded]');
    hub.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && hub.classList.contains('open')) trigger?.focus();
    });
    hub.addEventListener('focusout', (event) => {
      if (hub.classList.contains('open') && !hub.contains(event.relatedTarget)) {
        hub.classList.remove('open');
        trigger?.setAttribute('aria-expanded', 'false');
      }
    });
  });

  // Bouton WhatsApp masqué pendant la saisie du formulaire, réaffiché à l'étape créneau
  // ou en cas d'erreur (décision TawfiqDev du 17/11/2026).
  const whatsapp = document.querySelector('.whatsapp-float');
  const form = document.querySelector('[data-project-form]');
  if (whatsapp && form) {
    const booking = document.querySelector('[data-booking-stage]');
    const error = document.querySelector('[data-form-error]');
    const sync = () => {
      const bookingVisible = booking && !booking.hidden;
      // Erreur d'envoi serveur : elle survient à la soumission, donc sur l'étape « Vos coordonnées ».
      const formSteps = form.querySelectorAll('[data-step]');
      const onSubmitStep = !!formSteps.length && formSteps[formSteps.length - 1].classList.contains('is-active');
      // Seule une erreur d'envoi au serveur réaffiche WhatsApp (pas une simple erreur de saisie).
      const errorVisible = onSubmitStep && error && !error.hidden && error.dataset.kind === 'server';
      whatsapp.hidden = !(bookingVisible || errorVisible);
    };
    sync();
    const observer = new MutationObserver(sync);
    [booking, error, form].filter(Boolean).forEach((el) => observer.observe(el, { attributes: true, childList: true, characterData: true, subtree: el !== form }));
    form.querySelectorAll('[data-step]').forEach((step) => observer.observe(step, { attributes: true, attributeFilter: ['class'] }));
  }
})();


/** Méthode au défilement (accueil, services) : l'étape centrée à l'écran s'active. */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  /* ---------- Méthode : l'étape centrée à l'écran s'active, la barre progresse ---------- */
  document.querySelectorAll('[data-scrolly]').forEach((scrolly) => {
    const steps = [...scrolly.querySelectorAll('.scrolly-step')];
    const bar = scrolly.querySelector('[data-scrolly-bar]');
    const activate = (index) => {
      steps.forEach((step, i) => step.classList.toggle('is-active', i === index));
      if (bar) bar.style.setProperty('--progress', String((index + 1) / steps.length));
    };
    if ('IntersectionObserver' in window && !reduce.matches) {
      activate(0);
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => { if (entry.isIntersecting) activate(steps.indexOf(entry.target)); });
      }, { rootMargin: '-45% 0px -45% 0px' });
      steps.forEach((step) => observer.observe(step));
    } else {
      steps.forEach((step) => step.classList.add('is-active'));
    }
  });
})();


/** Animations au défilement (tout le site) : apparition douce des blocs, parcours de la méthode, anneaux.
 *  Seulement si le visiteur n'a pas demandé de réduire les animations (html.motion-ok) ; sinon tout reste affiché. */
(() => {
  if (!document.documentElement.classList.contains('motion-ok') || !('IntersectionObserver' in window)) return;
  // 1. Blocs qui apparaissent : têtes de section, cartes, étapes, questions, listes de garanties.
  const SELECTOR = 'main .section :is(.section-head, .bento > *, .card:not(.bento > *), .journey-step, .faq-item, .guarantees-list > li, .guarantees-rings > li, .steps > li, .check-list > li, .paths > *)';
  const items = [...document.querySelectorAll(SELECTOR)].filter((el) => !el.closest('.hero, [data-scrolly], .rv'));
  const reveal = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      el.classList.add('is-in');
      reveal.unobserve(el);
      // Une fois apparu, le bloc redevient normal (le survol des cartes peut de nouveau le soulever).
      window.setTimeout(() => el.classList.remove('rv', 'is-in'), 900 + (Number(el.dataset.rvI) || 0) * 90);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  items.forEach((el) => {
    const siblings = [...el.parentElement.children].filter((c) => items.includes(c));
    const i = Math.min(siblings.indexOf(el), 5);
    el.dataset.rvI = String(i);
    el.classList.add('rv', `rv-${i}`);
    reveal.observe(el);
  });
  // 2. Parcours de la méthode et anneaux des garanties : l'animation démarre quand la zone est visible.
  const once = new IntersectionObserver((entries) => {
    entries.forEach((entry) => { if (entry.isIntersecting) { entry.target.classList.add('is-in'); once.unobserve(entry.target); } });
  }, { threshold: 0.35 });
  document.querySelectorAll('[data-journey], .guarantees-rings').forEach((el) => once.observe(el));
})();
