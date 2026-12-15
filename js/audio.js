import { t } from './i18n.js';
// Entrada de áudio: microfone embutido ou interface áudio (ex.: Behringer UMC22).

let ctx = null;
let micCount = 0;
export const isMicActive = () => micCount > 0;

/**
 * Tipo de sessão de áudio no iPhone/iPad (Safari 16.4+).
 * 'playback' toca mesmo com o botão de silêncio, mas impede o microfone;
 * por isso, com o microfone ligado usa-se sempre 'play-and-record'.
 */
export function setAudioSession(kind) {
  if (!navigator.audioSession) return;
  let type = kind;
  if (kind === 'playback' && micCount > 0) type = 'play-and-record';
  if (kind === 'auto' && micCount > 0) type = 'play-and-record';
  try { if (navigator.audioSession.type !== type) navigator.audioSession.type = type; } catch { /* ignora */ }
}

export const dbToGain = (db) => 10 ** (db / 20);
export const GAIN_MIN_DB = 0;
export const GAIN_MAX_DB = 48;

export function getContext() {
  // 'interrupted' (iOS) ou fechado: o motor antigo já não volta, cria um novo.
  if (!ctx || ctx.state === 'closed' || ctx.state === 'interrupted') {
    try { ctx?.close(); } catch { /* ignora */ }
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC({ latencyHint: 'interactive' });
  }
  return ctx;
}

// No iPhone/iPad, depois de a app ir para segundo plano o AudioContext pode
// ficar "morto" (nem o piano nem o metrónomo tocam). Por isso, ao sair, fecha-se
// e ao voltar cria-se um novo. O setTimeout deixa o afinador/metrónomo pararem antes.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  setTimeout(() => {
    if (!document.hidden || !ctx) return;
    const old = ctx;
    ctx = null;
    try { old.close(); } catch { /* ignora */ }
  }, 0);
});

/**
 * Desbloqueia o áudio no iPhone/iPad. TEM de ser chamado diretamente no toque
 * do utilizador, antes de qualquer await: o Safari só deixa arrancar o
 * AudioContext dentro do gesto.
 */
export function unlockAudio() {
  const ac = getContext();
  if (ac.state !== 'running') ac.resume().catch(() => {});
  try {
    const src = ac.createBufferSource();
    src.buffer = ac.createBuffer(1, 1, ac.sampleRate);
    src.connect(ac.destination);
    src.start(0);
  } catch { /* ignora */ }
  return ac;
}

/** Lista as entradas de áudio. Os nomes só aparecem depois de dar permissão ao microfone. */
export async function listInputs() {
  if (!navigator.mediaDevices?.enumerateDevices) return [];
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices
    .filter((d) => d.kind === 'audioinput')
    .map((d, i) => ({ id: d.deviceId, label: d.label || t('Entrada {n}', { n: i + 1 }) }));
}

export class AudioInput {
  constructor() {
    this.stream = null;
    this.source = null;
    this.analyser = null;
    this.buffer = null;
  }

  get running() {
    return !!this.stream && !this.paused;
  }

  /**
   * Pausa sem largar o microfone: voltar a pedi-lo faria o browser
   * perguntar outra vez pela autorização (sobretudo no iPhone/iPad).
   */
  pause() {
    if (!this.stream) return;
    this.paused = true;
    this.stream.getAudioTracks().forEach((tr) => { tr.enabled = false; });
  }

  /** Retoma o mesmo microfone, se ainda estiver vivo e com a mesma configuração. */
  async tryResume(key) {
    const tracks = this.stream?.getAudioTracks() || [];
    if (!tracks.length || key !== this.key || tracks.some((tr) => tr.readyState !== 'live')) return false;
    const ac = getContext();
    if (ac.state !== 'running') {
      try { await ac.resume(); } catch { /* verificado abaixo */ }
    }
    if (ac.state !== 'running') {
      const e = new Error(t('O áudio não arrancou. Toca em "Começar" outra vez.'));
      e.name = 'AudioSuspended';
      throw e;
    }
    tracks.forEach((tr) => { tr.enabled = true; });
    this.paused = false;
    return true;
  }

  /**
   * @param {string} [deviceId]  vazio = entrada por omissão do sistema
   * @param {number} [fftSize]
   * @param {{agc?: boolean}} [opts]
   */
  async start(deviceId = '', fftSize = 4096, opts = {}) {
    const key = JSON.stringify([deviceId, fftSize, !!opts.agc, opts.channel || 'mix']);
    if (await this.tryResume(key)) {
      this.setGainDb(opts.gainDb ?? 24);
      return { sampleRate: getContext().sampleRate, label: this.stream.getAudioTracks()[0]?.label || '' };
    }
    this.stop();
    this.key = key;
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error(t('Este browser não permite acesso ao microfone.'));
    }
    const audio = {
      // Sem cancelamento de eco nem redução de ruído: abafam notas sustentadas.
      echoCancellation: false,
      noiseSuppression: false,
      // Ganho automático: sobe muito o nível do microfone embutido (iPad/iPhone).
      autoGainControl: !!opts.agc,
      // Pede estéreo para poder escolher a entrada 1 ou 2 de um interface.
      channelCount: { ideal: 2 },
    };
    if (deviceId) audio.deviceId = { exact: deviceId };

    // O piano ou o metrónomo podem ter posto a sessão em 'playback'.
    if (navigator.audioSession) {
      try { navigator.audioSession.type = 'play-and-record'; } catch { /* ignora */ }
    }

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio });
    } catch (err) {
      // Sessão de áudio incompatível: tenta de novo em modo automático.
      // Entrada guardada já não existe (interface desligado): usa a de omissão.
      if (/AudioSession/i.test(err?.message || '') && navigator.audioSession) {
        try { navigator.audioSession.type = 'auto'; } catch { /* ignora */ }
        stream = await navigator.mediaDevices.getUserMedia({ audio });
      } else if (deviceId && (err.name === 'OverconstrainedError' || err.name === 'NotFoundError')) {
        delete audio.deviceId;
        stream = await navigator.mediaDevices.getUserMedia({ audio });
      } else {
        throw err;
      }
    }

    const ac = getContext();
    if (ac.state !== 'running') {
      try { await ac.resume(); } catch { /* verificado abaixo */ }
    }
    if (ac.state !== 'running') {
      stream.getTracks().forEach((t) => t.stop());
      const e = new Error(t('O áudio não arrancou. Toca em "Começar" outra vez.'));
      e.name = 'AudioSuspended';
      throw e;
    }

    this.stream = stream;
    micCount++;
    stream.getAudioTracks().forEach((tr) => tr.addEventListener('ended', () => {
      if (this.stream === stream) document.dispatchEvent(new CustomEvent('mic-ended'));
    }));
    this.source = ac.createMediaStreamSource(stream);
    this.analyser = ac.createAnalyser();
    this.analyser.fftSize = fftSize;
    this.analyser.smoothingTimeConstant = 0;
    // Num interface estéreo (UMC22: entrada 1 à esquerda, 2 à direita) a mistura
    // para mono apanha as duas entradas.
    // Filtros: corta o que está fora da gama dos instrumentos (ruído agudo e
    // vibrações muito graves). Melhora muito a deteção com sinais fracos.
    this.highpass = ac.createBiquadFilter();
    this.highpass.type = 'highpass';
    this.highpass.frequency.value = 25;
    this.lowpass1 = ac.createBiquadFilter();
    this.lowpass1.type = 'lowpass';
    this.lowpass1.frequency.value = 1500;
    this.lowpass2 = ac.createBiquadFilter();
    this.lowpass2.type = 'lowpass';
    this.lowpass2.frequency.value = 1500;
    // Ganho de entrada ajustável (Definições), aplicado antes da análise.
    this.gain = ac.createGain();
    this.gain.gain.value = dbToGain(opts.gainDb ?? 24);
    // Canal: 'mix' junta as duas entradas; '1'/'2' usa só a esquerda/direita
    // (UMC22: entrada 1 = microfone/linha, entrada 2 = instrumento).
    let head = this.source;
    const chCount = stream.getAudioTracks()[0]?.getSettings?.().channelCount;
    if ((opts.channel === '1' || opts.channel === '2') && chCount !== 1) {
      this.splitter = ac.createChannelSplitter(2);
      this.source.connect(this.splitter);
      this.picked = ac.createGain();
      this.splitter.connect(this.picked, opts.channel === '1' ? 0 : 1);
      head = this.picked;
    }
    head.connect(this.gain).connect(this.highpass).connect(this.lowpass1).connect(this.lowpass2).connect(this.analyser);
    // O Safari só processa nós ligados à saída: liga a um ganho 0 (sem som).
    this.mute = ac.createGain();
    this.mute.gain.value = 0;
    this.analyser.connect(this.mute).connect(ac.destination);
    this.buffer = new Float32Array(this.analyser.fftSize);
    return { sampleRate: ac.sampleRate, label: stream.getAudioTracks()[0]?.label || '' };
  }

  setGainDb(db) {
    if (this.gain) this.gain.gain.value = dbToGain(db);
  }

  read() {
    this.analyser.getFloatTimeDomainData(this.buffer);
    return this.buffer;
  }

  stop() {
    const had = !!this.stream;
    if (had) micCount = Math.max(0, micCount - 1);
    if (had && micCount === 0 && navigator.audioSession) {
      try { navigator.audioSession.type = 'auto'; } catch { /* ignora */ }
    }
    this.stream?.getTracks().forEach((t) => t.stop());
    this.source?.disconnect();
    this.analyser?.disconnect();
    [this.splitter, this.picked, this.gain, this.highpass, this.lowpass1, this.lowpass2].forEach((n) => n?.disconnect());
    this.mute?.disconnect();
    this.mute = null;
    this.splitter = null;
    this.picked = null;
    this.stream = null;
    this.source = null;
    this.analyser = null;
    this.paused = false;
  }
}

export function describeError(err) {
  switch (err?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return t('Sem permissão para usar o microfone. Autoriza o acesso nas definições do browser e tenta de novo.');
    case 'NotFoundError':
      return t('Nenhuma entrada de áudio encontrada. Liga um microfone ou interface áudio.');
    case 'NotReadableError':
      return t('A entrada de áudio está ocupada por outra app.');
    default:
      return err?.message || t('Não foi possível iniciar o áudio.');
  }
}
