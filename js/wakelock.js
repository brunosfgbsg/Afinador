// Mantém o ecrã ligado enquanto o afinador ou o metrónomo estão a funcionar.
// Usa a Screen Wake Lock API e, se falhar (iOS antigo, app no ecrã principal),
// um vídeo minúsculo em loop sem som, que também impede o ecrã de apagar.

const users = new Set();
let lock = null;
let video = null;

function getVideo() {
  if (!video) {
    video = document.createElement('video');
    video.src = 'media/keepawake.mp4';
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('muted', '');
    video.setAttribute('aria-hidden', 'true');
    Object.assign(video.style, {
      position: 'fixed', width: '1px', height: '1px', opacity: '0.01',
      pointerEvents: 'none', left: '0', bottom: '0',
    });
    document.body.appendChild(video);
  }
  return video;
}

async function acquire() {
  if (document.hidden || !users.size) return;
  let ok = false;
  if ('wakeLock' in navigator) {
    try {
      if (!lock || lock.released) {
        lock = await navigator.wakeLock.request('screen');
        lock.addEventListener('release', () => { lock = null; });
      }
      ok = true;
    } catch { /* tenta o vídeo */ }
  }
  // No iPhone a API pode "funcionar" e mesmo assim o ecrã apagar em apps do
  // ecrã principal; o vídeo é barato, por isso usa-o sempre lá.
  const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!ok || iOS) {
    try { await getVideo().play(); } catch { /* sem efeito */ }
  }
}

function release() {
  lock?.release().catch(() => {});
  lock = null;
  video?.pause();
}

/**
 * Pede para manter o ecrã ligado. Chamar dentro de um toque do utilizador.
 * @param {string} who  identificador de quem pede (ex.: 'tuner')
 */
export function keepAwake(who) {
  users.add(who);
  acquire();
}

export function allowSleep(who) {
  users.delete(who);
  if (!users.size) release();
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) acquire();
});
