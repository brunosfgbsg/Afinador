// Procura atualizações: compara a versão local com a última release no GitHub
// e, se houver uma mais recente, instala o novo service worker e recarrega.

import { VERSION, REPO } from './version.js';
import { t } from './i18n.js';

export function parseVersion(tag) {
  const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(String(tag).trim());
  return m ? m.slice(1).map(Number) : null;
}

export function isNewer(remote, local) {
  const a = parseVersion(remote);
  const b = parseVersion(local);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}

export async function latestRelease() {
  const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
    headers: { Accept: 'application/vnd.github+json' },
    cache: 'no-store',
  });
  if (res.status === 404) return null; // ainda não há releases
  if (!res.ok) throw new Error(`GitHub respondeu ${res.status}`);
  const data = await res.json();
  return data.tag_name;
}

// Espera que um service worker novo fique instalado ("waiting").
function waitForWaiting(reg, timeoutMs = 15000) {
  return new Promise((resolve) => {
    if (reg.waiting) return resolve(reg.waiting);
    const timer = setTimeout(() => resolve(null), timeoutMs);
    const track = (sw) => {
      if (!sw) return;
      sw.addEventListener('statechange', () => {
        if (sw.state === 'installed') { clearTimeout(timer); resolve(sw); }
        if (sw.state === 'redundant') { clearTimeout(timer); resolve(null); }
      });
    };
    track(reg.installing);
    reg.addEventListener('updatefound', () => track(reg.installing));
  });
}

function activateAndReload(sw) {
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloaded) return;
    reloaded = true;
    location.reload();
  });
  sw.postMessage({ type: 'SKIP_WAITING' });
  // Se não houver controller (primeira visita), recarrega na mesma.
  setTimeout(() => { if (!reloaded) location.reload(); }, 3000);
}

/**
 * @param {(msg: string, kind?: 'ok'|'warn') => void} report
 */
export async function checkForUpdates(report) {
  if (!navigator.onLine) {
    report(t('Sem ligação à internet. Tenta mais tarde.'), 'warn');
    return;
  }
  report(t('A procurar atualizações…'));

  let remote;
  try {
    remote = await latestRelease();
  } catch (err) {
    report(t('Não foi possível contactar o GitHub ({e}).', { e: err.message }), 'warn');
    return;
  }

  if (!remote || !isNewer(remote, VERSION)) {
    report(t('Tens a versão mais recente ({v}).', { v: VERSION }), 'ok');
    return;
  }

  await applyUpdate(remote, report);
}

/** Instala a versão nova (service worker) e recarrega a página. */
export async function applyUpdate(remote, report = () => {}) {
  report(t('Nova versão {v} disponível. A atualizar…', { v: remote }));

  const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
  if (!reg) {
    location.reload();
    return;
  }

  try { await reg.update(); } catch { /* continua para o waitForWaiting */ }
  const sw = await waitForWaiting(reg);
  if (sw) {
    activateAndReload(sw);
  } else {
    report(t('A versão {v} já saiu, mas o site ainda está a ser publicado. Tenta daqui a um ou dois minutos.', { v: remote }), 'warn');
  }
}

/**
 * Verificação silenciosa ao abrir a app. Devolve a tag nova, ou null.
 * Limita a uma verificação por hora (a API do GitHub tem limite de pedidos).
 */
export async function autoCheck() {
  if (!navigator.onLine) return null;
  const KEY = 'afinador.lastCheck';
  const last = Number(localStorage.getItem(KEY) || 0);
  const cached = localStorage.getItem('afinador.latest');
  if (Date.now() - last < 3600e3) return cached && isNewer(cached, VERSION) ? cached : null;
  try {
    const remote = await latestRelease();
    localStorage.setItem(KEY, String(Date.now()));
    if (remote) localStorage.setItem('afinador.latest', remote);
    return remote && isNewer(remote, VERSION) ? remote : null;
  } catch {
    return null;
  }
}
