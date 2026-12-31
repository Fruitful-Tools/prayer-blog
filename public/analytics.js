const controls = document.querySelector('[data-analytics]');

if (controls && controls.dataset.analyticsOrigin === location.origin) {
  const measurement = controls.dataset.analytics;
  const allow = controls.querySelector('[data-analytics-allow]');
  const deny = controls.querySelector('[data-analytics-deny]');
  const settings = controls.querySelector('[data-analytics-settings]');
  const notice = controls.querySelector('[data-analytics-notice]');
  const storageKey = 'prayer-analytics-consent';
  const disableKey = `ga-disable-${measurement}`;
  let choice;
  let started = false;
  let counted = false;

  const gtag = function () {
    (window.dataLayer ??= []).push(arguments);
  };

  try {
    choice = localStorage.getItem(storageKey);
  } catch {
    // Analytics stays off until the reader makes a choice.
  }

  function start() {
    window[disableKey] = false;
    const referrer = document.referrer ? new URL(document.referrer) : null;
    const page = {
      page_location: location.origin + location.pathname,
      page_referrer:
        referrer?.origin === location.origin
          ? referrer.origin + referrer.pathname
          : (referrer?.origin ?? ''),
      page_title: document.title,
    };
    if (!started) {
      started = true;
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurement)}`;
      gtag('js', new Date());
      // Give enhanced-measurement events the same URL defaults as the page view.
      gtag('config', measurement, { ...page, send_page_view: false });
      document.head.append(script);
    }
    if (!counted) {
      counted = true;
      gtag('event', 'page_view', page);
    }
  }

  function render() {
    const decided = choice === 'allow' || choice === 'deny';
    controls.hidden = false;
    allow.hidden = decided;
    deny.hidden = decided;
    notice.hidden = decided;
    settings.hidden = !decided;
  }

  function select(value) {
    choice = value;
    try {
      localStorage.setItem(storageKey, value);
    } catch {
      // Respect the choice for this page even if browser storage is disabled.
    }
    if (value === 'allow') start();
    else window[disableKey] = true;
    render();
  }

  allow.addEventListener('click', () => select('allow'));
  deny.addEventListener('click', () => select('deny'));
  settings.addEventListener('click', () => {
    allow.hidden = deny.hidden = notice.hidden = false;
    settings.hidden = true;
    allow.focus();
  });
  window.addEventListener('pageshow', ({ persisted }) => {
    if (!persisted) return;
    try {
      choice = localStorage.getItem(storageKey) ?? choice;
    } catch {
      // Keep the current in-memory consent.
    }
    counted = false;
    if (choice === 'allow') start();
    else window[disableKey] = true;
    render();
  });
  if (choice === 'allow') start();
  render();
}
