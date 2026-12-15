// Atalhos de teclado (Mac ou iPad com teclado).
//   Espaço  começar/parar o separador atual
//   ← / →   BPM −1 / +1     ↓ / ↑  BPM −5 / +5
//   T       tap tempo        1 / 2  Afinador / Metrónomo
//   P       modo palco
import * as settings from './settings.js';
import { clampBpm } from './metronome.js';

const activeView = () => document.querySelector('.view.active')?.id;

export function initShortcuts() {
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target;
    if (t instanceof HTMLElement && t.matches('input:not([type=range]):not([type=checkbox]), select, textarea')) return;
    if (document.querySelector('dialog[open]')) return;

    const metro = activeView() === 'view-metronome';
    const bpm = (d) => settings.set('bpm', clampBpm(settings.get('bpm') + d));

    switch (e.key) {
      case ' ':
        e.preventDefault();
        document.getElementById(metro ? 'btn-metro' : 'btn-start').click();
        break;
      case 'ArrowRight': if (metro) { e.preventDefault(); bpm(1); } break;
      case 'ArrowLeft': if (metro) { e.preventDefault(); bpm(-1); } break;
      case 'ArrowUp': if (metro) { e.preventDefault(); bpm(5); } break;
      case 'ArrowDown': if (metro) { e.preventDefault(); bpm(-5); } break;
      case 't': case 'T': if (metro) document.getElementById('btn-tap').click(); break;
      case 'p': case 'P': document.getElementById('btn-stage').click(); break;
      case '1': document.querySelector('.tab[data-view="view-tuner"]').click(); break;
      case '2': document.querySelector('.tab[data-view="view-metronome"]').click(); break;
      default:
    }
  });
}
