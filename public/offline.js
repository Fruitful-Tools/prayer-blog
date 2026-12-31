const controls = document.querySelector('[data-offline-controls]');
const status = document.querySelector('[data-offline-status]');
const button = document.querySelector('[data-offline-action]');
const workers = navigator.serviceWorker;

if (workers && controls) {
  controls.hidden = false;
  status.textContent = '正在準備離線閱讀…';
  let action;
  let registration;
  let failed = false;
  let controller = workers.controller;

  function show(message, label, handler) {
    status.textContent = message;
    action = handler;
    button.hidden = !handler;
    button.textContent = label ?? '';
  }

  function askForStatus() {
    workers.controller?.postMessage({ type: 'PRAYER_STATUS' });
  }

  function offerUpdate() {
    show('已下載新版離線內容。', '套用更新', () => {
      registration.waiting?.postMessage({ type: 'PRAYER_ACTIVATE' });
    });
  }

  async function checkForUpdate() {
    failed = false;
    show('正在檢查新版離線內容…');
    try {
      await registration.update();
      if (registration.waiting) offerUpdate();
      else if (!registration.installing && !failed) askForStatus();
    } catch {
      show('無法檢查更新。請在連線後再試。', '重新檢查', checkForUpdate);
    }
  }

  function offerRetry(message) {
    show(
      message,
      '重新下載',
      registration ? checkForUpdate : () => location.reload(),
    );
  }

  function watchInstall() {
    const installation = registration.installing;
    if (!installation) return;
    installation.addEventListener('statechange', () => {
      if (installation.state === 'installed' && registration.waiting)
        offerUpdate();
      if (installation.state === 'redundant' && !failed)
        offerRetry('離線資料下載中斷。');
    });
  }

  workers.addEventListener('message', ({ data }) => {
    if (data?.type !== 'PRAYER_OFFLINE') return;
    if (data.phase === 'ready' && !failed) {
      if (registration?.waiting) offerUpdate();
      else show('可離線閱讀', '檢查更新', checkForUpdate);
    } else if (data.phase === 'syncing') {
      show('正在下載禱告和搜尋資料…');
    } else if (data.phase === 'failed') {
      failed = true;
      offerRetry(
        data.detail === 'quota'
          ? '儲存空間不足，無法完成離線下載。'
          : '離線資料下載中斷。',
      );
    } else if (data.phase === 'missing') {
      show('離線資料需要重新下載。', '下載離線資料', () => {
        workers.controller?.postMessage({ type: 'PRAYER_SYNC' });
      });
    } else if (data.phase === 'repair') {
      show('離線閱讀暫停。', '檢查更新', checkForUpdate);
    }
  });

  workers.addEventListener('controllerchange', () => {
    if (controller && workers.controller && workers.controller !== controller)
      location.reload();
    controller = workers.controller;
    askForStatus();
  });
  button.addEventListener('click', () => action?.());

  try {
    registration = await workers.register('/sw.js', {
      scope: '/',
      updateViaCache: 'none',
    });
    registration.addEventListener('updatefound', watchInstall);
    watchInstall();
    if (registration.waiting) offerUpdate();
    else askForStatus();
  } catch {
    offerRetry('無法準備離線閱讀。');
  }
}
