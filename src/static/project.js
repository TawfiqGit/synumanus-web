/**
 * setupProjectForm(): void
 * Gère le parcours complet « Démarrer un projet » :
 * 1–3. projet et besoin, budget et calendrier, coordonnées,
 * 4. calendrier de réservation systeme.io (lot 2, 23/11/2026 : 4 étapes au lieu de 5).
 */
const setupProjectForm = () => {
  const form = document.querySelector('[data-project-form]');
  if (!form) return;

  // Étapes de saisie + étape de réservation : calculé depuis le HTML (4 aujourd'hui).
  const TOTAL_FLOW_STEPS = form.querySelectorAll('[data-step]').length + 1;
  const BOOKING_STEP = TOTAL_FLOW_STEPS;
  const STORAGE_KEY = 'synumanusProjectSubmitted';
  const randomToken = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('');
  const tabId = randomToken();
  let submissionToken = randomToken();
  let trackingToken = null;
  let presenceTimer = null;
  let presencePending = false;
  let pageLeaving = false;
  let sending = false;
  const presenceEndpoint = window.SYNUMANUS_CONFIG?.projectPresenceEndpoint || '/api/project-presence.php';

  const signalPresence = async (event = 'present', beacon = false) => {
    if (!trackingToken || (pageLeaving && event !== 'leave')) return;
    const body = JSON.stringify({ token: trackingToken, tabId, event });
    if (beacon && navigator.sendBeacon?.(presenceEndpoint, new Blob([body], { type: 'application/json' }))) return;
    if (presencePending && !beacon) return;
    if (!beacon) presencePending = true;
    try {
      const response = await fetch(presenceEndpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body,
        keepalive: true, signal: AbortSignal.timeout(10000)
      });
      if (response.ok) {
        const result = await response.json();
        if (result.appointment_booked) clearInterval(presenceTimer);
      }
    } catch (_) { /* Une présence perdue est gérée par le délai de grâce du serveur. */ }
    finally { if (!beacon) presencePending = false; }
  };

  const startPresence = () => {
    clearInterval(presenceTimer);
    signalPresence();
    presenceTimer = setInterval(() => signalPresence(), 30000);
  };
  window.addEventListener('pagehide', () => {
    pageLeaving = true;
    clearInterval(presenceTimer);
    signalPresence('leave', true);
  });
  window.addEventListener('pageshow', () => {
    pageLeaving = false;
    if (trackingToken) startPresence();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && trackingToken) startPresence();
    else signalPresence('present', true);
  });

  const steps = [...form.querySelectorAll('[data-step]')];
  const nextButton = form.querySelector('[data-next-step]');
  const prevButton = form.querySelector('[data-prev-step]');
  const submitButton = form.querySelector('[data-submit-project]');
  const nav = form.querySelector('[data-form-navigation]');
  const errorBox = form.querySelector('[data-form-error]');
  const bookingStage = document.querySelector('[data-booking-stage]');
  const calendarFrame = document.querySelector('[data-systemeio-calendar-frame]');
  const calendarLocalMock = document.querySelector('[data-calendar-local-mock]');
  const calendarRedirecting = document.querySelector('[data-calendar-redirecting]');
  const localBookingConfirm = document.querySelector('[data-local-booking-confirm]');
  const progressWrap = document.querySelector('.form-progress-wrap');
  const stepLabel = document.querySelector('[data-step-label]');
  const progressBar = document.querySelector('[data-progress-bar]');
  let currentStep = 0;
  const historyItems = [...document.querySelectorAll('[data-history-step]')];
  const answers = new Map();
  let submitted = false;

  const rememberStep = (index) => {
    const values = [...steps[index].querySelectorAll('input, textarea, select')]
      .filter(field => !['radio', 'checkbox'].includes(field.type) || field.checked)
      .map(field => field.value.trim()).filter(Boolean);
    answers.set(index, values.join(' · '));
  };

  const renderHistory = (activeIndex) => {
    historyItems.forEach((item, index) => {
      const complete = answers.has(index) || (submitted && index < steps.length);
      const current = index === activeIndex;
      item.classList.toggle('is-complete', complete);
      item.classList.toggle('is-current', current);
      const button = item.querySelector('button');
      button.disabled = submitted || !complete || index >= activeIndex;
      if (current) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
      item.querySelector('.history-number').textContent = complete ? '✓' : String(index + 1);
      item.querySelector('[data-history-answer]').textContent = answers.get(index) || (current ? 'En cours' : complete ? 'Validé' : 'À venir');
    });
  };

  const focusStep = () => {
    const heading = steps[currentStep].querySelector('h2');
    heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
    progressWrap?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const isLocal = ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
  const params = new URLSearchParams(window.location.search);
  const bookingConfirmed = params.get('booking') === 'confirmed';

  // Tunnels de campagne : liste fermée (aucune redirection vers une adresse reçue dans l'URL).
  const CAMPAIGNS = {
    'diagnostic-automatisation': { thanks: '/campagne/diagnostic-automatisation/merci/', projectType: 'Automatisation ou IA' },
  };
  const CAMPAIGN_KEY = 'synumanusCampaign';
  const configuredThanks = String(window.SYNUMANUS_CONFIG?.systemeIoBookingConfirmationUrl || '');
  const DEFAULT_THANKS = /^\/[a-z0-9\-\/]*$/i.test(configuredThanks) ? configuredThanks : '/rendez-vous-confirme/';

  /** currentCampaign(): string — campagne de l'URL, sinon celle mémorisée pendant la visite. */
  const currentCampaign = () => {
    const fromUrl = params.get('campagne') || '';
    if (CAMPAIGNS[fromUrl]) {
      try { sessionStorage.setItem(CAMPAIGN_KEY, fromUrl); } catch (_) { /* stockage désactivé */ }
      return fromUrl;
    }
    try {
      const stored = sessionStorage.getItem(CAMPAIGN_KEY) || '';
      return CAMPAIGNS[stored] ? stored : '';
    } catch (_) { return ''; }
  };

  /** confirmationUrl(): string — page de remerciement après la réservation. */
  const confirmationUrl = () => CAMPAIGNS[currentCampaign()]?.thanks || DEFAULT_THANKS;

  /** sourceLabel(): string — origine transmise au serveur (campagne et paramètres UTM). */
  const sourceLabel = () => {
    const parts = [];
    const campaign = currentCampaign();
    if (campaign) parts.push(`campagne=${campaign}`);
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].forEach((key) => {
      const value = (params.get(key) || '').replace(/[^a-z0-9 _.\-]/gi, '').slice(0, 40);
      if (value) parts.push(`${key}=${value}`);
    });
    return parts.join('; ');
  };

  /**
   * setError(message?: string, kind?: 'validation' | 'server'): void
   * kind = 'server' pour une erreur d'envoi : le bouton WhatsApp réapparaît alors (décision du 17/11).
   */
  const setError = (message = '', kind = 'validation') => {
    if (!errorBox) return;
    errorBox.hidden = !message;
    errorBox.textContent = message;
    errorBox.dataset.kind = message ? kind : '';
  };

  /** setProgress(stepNumber: number): void */
  const setProgress = (stepNumber) => {
    renderHistory(stepNumber - 1);
    if (progressWrap) progressWrap.hidden = false;
    if (stepLabel) stepLabel.textContent = `Étape ${stepNumber} / ${TOTAL_FLOW_STEPS}`;
    progressBar?.parentElement.setAttribute('aria-valuenow', String(stepNumber));
    if (progressBar) {
      const advancement = Math.max(0, Math.min(1, (stepNumber - 1) / (TOTAL_FLOW_STEPS - 1)));
      progressBar.style.width = `${(stepNumber / TOTAL_FLOW_STEPS) * 100}%`;
      progressBar.style.backgroundColor = `hsl(212, 85%, ${25 + advancement * 40}%)`;
    }
  };

  /** fieldsForStep(step: Element): HTMLElement[] */
  const fieldsForStep = (step) => [...step.querySelectorAll('input, textarea, select')]
    .filter((field) => field.type !== 'hidden' && field.name !== 'website');

  /* ---------- Erreurs par champ (B3, B6 AC-11.2 validé le 23/11/2026) ---------- */
  const FIELD_MESSAGES = {
    projectType: 'Choisissez la nature de votre projet.',
    maturity: 'Indiquez où en est votre projet.',
    businessProblem: 'Décrivez votre besoin en quelques phrases (20 caractères minimum).',
    budget: 'Choisissez une fourchette, même large : on affinera ensemble.',
    lastName: 'Indiquez votre nom.',
    firstName: 'Indiquez votre prénom.',
    email: 'Indiquez un e-mail valide, par exemple nom@entreprise.fr',
    phone: 'Indiquez un numéro de téléphone, par exemple 06 12 34 56 78.',
  };

  /** controlsFor(field): HTMLElement[] — un champ, ou tous les boutons radio du même groupe. */
  const controlsFor = (field) => (field.type === 'radio'
    ? [...form.querySelectorAll(`input[type="radio"][name="${CSS.escape(field.name)}"]`)]
    : [field]);

  /** errorElementFor(field): HTMLElement — message placé sous le champ ou sous le groupe, créé une fois. */
  const errorElementFor = (field) => {
    const id = `error-${field.name}`;
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement('p');
      el.id = id;
      el.className = 'field-error';
      el.hidden = true;
      const anchor = field.closest('fieldset, .field-group') || field;
      anchor.append(el);
    }
    return el;
  };

  /** describe(control, id, add): void — ajoute ou retire l'id du message dans aria-describedby. */
  const describe = (control, id, add) => {
    const ids = new Set((control.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
    if (add) ids.add(id); else ids.delete(id);
    if (ids.size) control.setAttribute('aria-describedby', [...ids].join(' '));
    else control.removeAttribute('aria-describedby');
  };

  /** markField(field, invalid): void — état visuel + aria-invalid + message relié au champ. */
  const markField = (field, invalid) => {
    const message = FIELD_MESSAGES[field.name] || 'Ce champ est obligatoire.';
    const el = errorElementFor(field);
    controlsFor(field).forEach((control) => {
      control.classList.toggle('is-invalid', invalid);
      if (invalid) control.setAttribute('aria-invalid', 'true'); else control.removeAttribute('aria-invalid');
      describe(control, el.id, invalid);
    });
    el.textContent = invalid ? message : '';
    el.hidden = !invalid;
  };

  // Même règle que le serveur : 20 caractères hors espaces de début et de fin (08/12/2026).
  const problemField = form.querySelector('#businessProblem');
  const checkProblemLength = () => {
    if (!problemField) return;
    const length = [...problemField.value.trim()].length;
    problemField.setCustomValidity(length > 0 && length < 20 ? FIELD_MESSAGES.businessProblem : '');
  };
  problemField?.addEventListener('input', checkProblemLength);

  /** validateStep(step: Element): boolean */
  const validateStep = (step) => {
    setError('');
    let firstInvalid = null;
    const seenGroups = new Set();

    checkProblemLength();
    fieldsForStep(step).forEach((field) => {
      if (field.type === 'radio') {
        if (seenGroups.has(field.name)) return;
        seenGroups.add(field.name);
      }
      const invalid = !field.checkValidity();
      markField(field, invalid);
      if (invalid && !firstInvalid) firstInvalid = field;
    });

    if (firstInvalid) {
      setError('Complétez les champs obligatoires avant de continuer.');
      // Focus sur le premier champ en erreur (pour un groupe radio : son premier choix).
      controlsFor(firstInvalid)[0].focus({ preventScroll: true });
      firstInvalid.closest('fieldset, .field-group')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    return true;
  };

  // Un champ signalé en erreur est revérifié dès qu'il change ; le message disparaît une fois corrigé.
  form.addEventListener('input', (event) => {
    const field = event.target;
    if (!field.name || !FIELD_MESSAGES[field.name]) return;
    if (field.getAttribute('aria-invalid') === 'true' && field.checkValidity()) markField(field, false);
  });
  form.addEventListener('change', (event) => {
    const field = event.target;
    if (field.type === 'radio' && field.getAttribute('aria-invalid') === 'true') markField(field, false);
  });

  /**
   * prefilledCalendarUrl(url): string — le calendrier systeme.io lit le paramètre « email »
   * pour pré-remplir son champ : le visiteur ne ressaisit pas l'adresse déjà donnée.
   */
  const prefilledCalendarUrl = (url) => {
    const email = submittedEmail;
    if (!email) return url;
    try {
      const target = new URL(url, window.location.href);
      target.searchParams.set('email', email);
      return target.toString();
    } catch (_) { return url; }
  };

  // Réservation confirmée dans le calendrier systeme.io : il prévient la page parente par
  // postMessage (« funnel_step_<id>_form_submit_success »). On masque aussitôt l'iframe
  // pour que l'écran de confirmation systeme.io ne soit jamais visible, puis on envoie
  // le visiteur sur la page de remerciement du site.
  let bookingDone = false;
  let submittedEmail = '';
  const calendarOrigin = (() => {
    try { return new URL(String(window.SYNUMANUS_CONFIG?.systemeIoCalendarUrl || '')).origin; } catch (_) { return ''; }
  })();
  window.addEventListener('message', (event) => {
    if (bookingDone || !calendarFrame || !calendarOrigin) return;
    if (event.origin !== calendarOrigin || event.source !== calendarFrame.contentWindow) return;
    const type = typeof event.data === 'object' && event.data ? String(event.data.type || '') : '';
    if (!/^funnel_step_\d+_form_submit_success$/.test(type)) return;
    bookingDone = true;
    calendarFrame.hidden = true;
    if (calendarRedirecting) calendarRedirecting.hidden = false;
    try { sessionStorage.removeItem(STORAGE_KEY); } catch (_) { /* no-op */ }
    window.location.assign(confirmationUrl());
  });

  /** mountSystemeIoCalendar(): void */
  const mountSystemeIoCalendar = () => {
    const calendarUrl = String(window.SYNUMANUS_CONFIG?.systemeIoCalendarUrl || '').trim();

    if (calendarUrl) {
      if (calendarFrame) {
        calendarFrame.src = prefilledCalendarUrl(calendarUrl);
        calendarFrame.hidden = false;
      }
      if (calendarLocalMock) calendarLocalMock.hidden = true;
      return;
    }

    if (isLocal && calendarLocalMock) {
      calendarLocalMock.hidden = false;
      if (calendarFrame) calendarFrame.hidden = true;
      return;
    }

    if (calendarFrame) calendarFrame.hidden = true;
    if (calendarLocalMock) calendarLocalMock.hidden = true;
  };

  /** showBookingStage(): void */
  const showBookingStage = () => {
    submitted = true;
    form.hidden = true;
    if (bookingStage) bookingStage.hidden = false;
    setProgress(BOOKING_STEP);
    mountSystemeIoCalendar();
    startPresence();
    bookingStage?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  /** renderFormStep(): void */
  const renderFormStep = () => {
    form.hidden = false;
    if (bookingStage) bookingStage.hidden = true;

    steps.forEach((step, index) => step.classList.toggle('is-active', index === currentStep));
    setProgress(currentStep + 1);
    window.synTrack?.('formulaire_etape', { etape: currentStep + 1 });

    if (prevButton) prevButton.disabled = currentStep === 0;
    const isLastFormStep = currentStep === steps.length - 1;

    if (nextButton) {
      nextButton.hidden = isLastFormStep;
      nextButton.style.display = isLastFormStep ? 'none' : '';
      nextButton.setAttribute('aria-hidden', String(isLastFormStep));
    }
    if (submitButton) {
      submitButton.hidden = !isLastFormStep;
      submitButton.style.display = isLastFormStep ? '' : 'none';
      submitButton.setAttribute('aria-hidden', String(!isLastFormStep));
    }
    setError('');
  };

  // Si systeme.io redirige la réservation dans l'iframe vers notre URL,
  // la page redevient same-origin et peut revenir à l’accueil au niveau top.
  if (bookingConfirmed && window.self !== window.top) {
    try {
      window.top.location.href = confirmationUrl();
      return;
    } catch (_) { /* le rendu local prendra le relais */ }
  }

  if (bookingConfirmed) {
    try { sessionStorage.removeItem(STORAGE_KEY); } catch (_) { /* no-op */ }
    window.location.replace(confirmationUrl());
    return;
  }

  // Chaque chargement recommence le formulaire, même après une soumission.
  try { sessionStorage.removeItem(STORAGE_KEY); } catch (_) { /* stockage désactivé */ }
  form.reset();

  // Origine de la demande et besoin pré-coché pour une campagne. Les valeurs par défaut
  // (attribut value, defaultChecked) survivent aux form.reset() suivants.
  const sourceField = form.querySelector('[data-project-source]');
  if (sourceField) sourceField.setAttribute('value', sourceLabel());
  const campaignType = CAMPAIGNS[currentCampaign()]?.projectType;
  if (campaignType) {
    const radio = [...form.querySelectorAll('input[name="projectType"]')].find((input) => input.value === campaignType);
    if (radio) { radio.defaultChecked = true; radio.checked = true; }
  }

  nextButton?.addEventListener('click', () => {
    if (!validateStep(steps[currentStep])) return;
    rememberStep(currentStep);
    currentStep = Math.min(currentStep + 1, steps.length - 1);
    renderFormStep();
    focusStep();
  });

  const returnToStep = (index) => {
    currentStep = index;
    for (const completedIndex of answers.keys()) {
      if (completedIndex >= index) answers.delete(completedIndex);
    }
    renderFormStep();
    focusStep();
  };

  prevButton?.addEventListener('click', () => {
    returnToStep(Math.max(currentStep - 1, 0));
  });

  historyItems.forEach((item, index) => {
    item.querySelector('button').addEventListener('click', () => {
      if (submitted || !answers.has(index) || index >= currentStep) return;
      returnToStep(index);
    });
  });

  localBookingConfirm?.addEventListener('click', () => {
    try { sessionStorage.removeItem(STORAGE_KEY); } catch (_) { /* no-op */ }
    window.location.assign(confirmationUrl());
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending) return;
    if (currentStep !== steps.length - 1) { nextButton?.click(); return; }
    for (let index = 0; index < steps.length; index++) {
      if (!validateStep(steps[index])) {
        returnToStep(index);
        validateStep(steps[index]);
        return;
      }
    }

    const endpoint = String(window.SYNUMANUS_CONFIG?.projectEndpoint || '').trim();
    if (!endpoint) {
      setError('Le formulaire est prêt, mais projectEndpoint doit être configuré dans config.js.', 'server');
      return;
    }

    const formData = new FormData(form);
    const payload = { submissionToken, tabId };
    for (const [key, value] of formData.entries()) {
      if (payload[key]) {
        payload[key] = Array.isArray(payload[key]) ? [...payload[key], value] : [payload[key], value];
      } else {
        payload[key] = value;
      }
    }

    sending = true;
    const initialLabel = submitButton?.innerHTML || 'C’est partie';
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = 'Envoi…';
    }
    setError('');

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await response.json().catch(() => ({}));
      // Champ refusé par le serveur : retour à l'étape du champ, message sous le champ.
      const badField = data.field && FIELD_MESSAGES[data.field] ? form.elements[data.field] : null;
      const badControl = badField && (badField instanceof RadioNodeList ? badField[0] : badField);
      const badStep = badControl ? steps.findIndex((step) => step.contains(badControl)) : -1;
      if (!response.ok && badStep >= 0) {
        returnToStep(badStep);
        markField(badControl, true);
        badControl.focus({ preventScroll: true });
        badControl.closest('fieldset, .field-group')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      if (!response.ok || !data.ok || !/^[a-f0-9]{64}$/.test(data.trackingToken || '')) {
        throw new Error(data.message || 'La demande n’a pas pu être envoyée. Réessayez ou contactez Synumanus par email/WhatsApp.');
      }
      trackingToken = data.trackingToken;
      submittedEmail = String(payload.email || '').trim();
      try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ token: trackingToken })); } catch (_) { /* no-op */ }
      steps.forEach((_, index) => rememberStep(index));
      form.reset();
      window.synTrack?.('demande_envoyee', { campagne: currentCampaign() || 'aucune' });
      showBookingStage();
    } catch (error) {
      console.error('Project form submission failed:', error);
      setError(error.message || 'La demande n’a pas pu être envoyée. Réessayez ou contactez Synumanus par email/WhatsApp.', 'server');
    } finally {
      sending = false;
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.innerHTML = initialLabel;
      }
    }
  });

  // Compteur de caractères du besoin (B3 : 1 800 caractères maximum).
  const problem = form.querySelector('#businessProblem');
  const counter = form.querySelector('[data-char-count]');
  const fmt = new Intl.NumberFormat('fr-FR');
  const updateCount = () => { if (problem && counter) counter.textContent = `${fmt.format(problem.value.length)} / ${fmt.format(Number(problem.maxLength))} caractères`; };
  problem?.addEventListener('input', updateCount);
  form.addEventListener('reset', () => setTimeout(updateCount));
  updateCount();

  renderFormStep();
};

setupProjectForm();
