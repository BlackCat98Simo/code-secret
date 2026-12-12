/* Installation et cache uniquement : aucun état de partie n’est persisté. */
'use strict';
(() => {
  const button = document.getElementById('install-app');
  const status = document.getElementById('pwa-status');
  const notice = document.getElementById('update-notice');
  const updateButton = document.getElementById('apply-update');
  let installPrompt = null;
  let waitingWorker = null;
  let reloadRequested = false;
  const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (standalone()) status.textContent = 'Code secret est ouvert en mode application. La partie en cours n’est pas sauvegardée.';

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault(); installPrompt = event;
    if (!standalone()) button.hidden = false;
  });
  button.addEventListener('click', async () => {
    if (!installPrompt) return;
    const prompt = installPrompt; installPrompt = null; button.hidden = true;
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      status.textContent = choice.outcome === 'accepted' ? 'Installation demandée. Vous pourrez ouvrir le jeu depuis son icône.' : 'Vous pouvez continuer à jouer ici et installer le jeu plus tard depuis le menu du navigateur.';
    } catch {
      status.textContent = 'Utilisez le menu du navigateur pour installer le jeu, ou continuez à jouer ici.';
    }
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null; button.hidden = true;
    status.textContent = 'Code secret est installé. Retrouvez son icône sur votre appareil.';
  });

  if (!('serviceWorker' in navigator) || !window.isSecureContext || !/^https?:$/.test(location.protocol)) return;
  const showUpdate = worker => { waitingWorker = worker; notice.hidden = false; };
  updateButton.addEventListener('click', () => {
    if (!waitingWorker) return;
    reloadRequested = true; updateButton.disabled = true;
    waitingWorker.postMessage({ type: 'ACTIVATE_UPDATE' });
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloadRequested) window.location.reload();
  });
  navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' }).then(async registration => {
    if (registration.waiting) showUpdate(registration.waiting);
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      if (!worker) return;
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) showUpdate(registration.waiting || worker);
      });
    });
    await navigator.serviceWorker.ready;
    if (!standalone()) status.textContent = 'Le jeu est prêt pour une réouverture hors connexion. La partie en cours n’est pas sauvegardée.';
  }).catch(() => {
    status.textContent = 'La préparation hors ligne n’a pas abouti. Réessayez avec une connexion ; le jeu reste utilisable dans cette page.';
  });
})();
