import { VERSION } from './version.js';
import * as settings from './settings.js';
import { checkForUpdates } from './updater.js';

// --- Separadores ---
const tabs = document.querySelectorAll('.tab');
tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    tabs.forEach((t) => t.classList.toggle('active', t === tab));
    document.querySelectorAll('.view').forEach((v) => {
      v.classList.toggle('active', v.id === tab.dataset.view);
    });
  });
});

// --- Definições ---
const dialog = document.getElementById('settings');
const a4Input = document.getElementById('a4');
const statusEl = document.getElementById('update-status');
const updateBtn = document.getElementById('btn-update');

document.getElementById('version').textContent = VERSION;

document.getElementById('btn-settings').addEventListener('click', () => {
  statusEl.textContent = '';
  statusEl.className = 'status';
  dialog.showModal();
});

// Fecha ao tocar fora da folha.
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) dialog.close();
});

function renderA4() {
  const v = settings.get('a4');
  a4Input.value = v;
  document.querySelectorAll('.a4-label').forEach((el) => { el.textContent = v; });
}

function setA4(value) {
  settings.set('a4', settings.clampA4(value));
}

a4Input.addEventListener('change', () => setA4(a4Input.value));
document.querySelectorAll('.step').forEach((btn) => {
  btn.addEventListener('click', () => setA4(settings.get('a4') + Number(btn.dataset.step)));
});
document.getElementById('a4-reset').addEventListener('click', () => setA4(440));
settings.onChange((name) => { if (name === 'a4') renderA4(); });
renderA4();

updateBtn.addEventListener('click', async () => {
  updateBtn.disabled = true;
  await checkForUpdates((msg, kind) => {
    statusEl.textContent = msg;
    statusEl.className = `status ${kind || ''}`;
  });
  updateBtn.disabled = false;
});

// --- Service worker (funcionar offline e atualizações) ---
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch((err) => {
      console.warn('Service worker não registado:', err);
    });
  });
}
