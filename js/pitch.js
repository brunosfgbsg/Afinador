// Deteção de frequência fundamental com o algoritmo YIN
// (de Cheveigné & Kawahara, 2002). Preciso em notas graves (baixo de 5 cordas).

export class YinDetector {
  /**
   * @param {number} sampleRate
   * @param {number} bufferSize  tamanho da janela de análise (ex.: 4096)
   * @param {object} [opts]
   */
  constructor(sampleRate, bufferSize, opts = {}) {
    this.sampleRate = sampleRate;
    this.bufferSize = bufferSize;
    this.threshold = opts.threshold ?? 0.15;
    this.minFreq = opts.minFreq ?? 27;   // abaixo do Si0 (30,9 Hz)
    this.maxFreq = opts.maxFreq ?? 1400;
    this.minRms = opts.minRms ?? 0.0015;  // abaixo disto é silêncio
    this.half = bufferSize >> 1;
    this.tauMax = Math.min(this.half, Math.floor(sampleRate / this.minFreq));
    this.tauMin = Math.max(2, Math.floor(sampleRate / this.maxFreq));
    this.diff = new Float32Array(this.tauMax + 1);
  }

  /**
   * @param {Float32Array} buf  amostras no domínio do tempo
   * @returns {{freq: number, clarity: number, rms: number} | null}
   */
  detect(buf) {
    const W = this.half;
    let sum = 0;
    for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
    const rms = Math.sqrt(sum / buf.length);
    if (rms < this.minRms) return null;

    const d = this.diff;
    const tauMax = this.tauMax;

    // 1) Função diferença
    d[0] = 0;
    for (let tau = 1; tau <= tauMax; tau++) {
      let s = 0;
      for (let i = 0; i < W; i++) {
        const delta = buf[i] - buf[i + tau];
        s += delta * delta;
      }
      d[tau] = s;
    }

    // 2) Diferença normalizada pela média cumulativa
    d[0] = 1;
    let running = 0;
    for (let tau = 1; tau <= tauMax; tau++) {
      running += d[tau];
      d[tau] = running === 0 ? 1 : (d[tau] * tau) / running;
    }

    // 3) Primeiro mínimo abaixo do limiar
    let tau = -1;
    for (let t = this.tauMin; t <= tauMax; t++) {
      if (d[t] < this.threshold) {
        while (t + 1 <= tauMax && d[t + 1] < d[t]) t++;
        tau = t;
        break;
      }
    }
    // Sinal real com ruído: aceita o mínimo global se for razoável.
    if (tau === -1) {
      let min = Infinity;
      for (let t = this.tauMin; t <= tauMax; t++) {
        if (d[t] < min) { min = d[t]; tau = t; }
      }
      if (min > 0.3) return null;
    }

    // 4) Interpolação parabólica para precisão sub-amostra
    let better = tau;
    if (tau > 1 && tau < tauMax) {
      const s0 = d[tau - 1], s1 = d[tau], s2 = d[tau + 1];
      const denom = 2 * (2 * s1 - s2 - s0);
      if (denom !== 0) better = tau + (s2 - s0) / denom;
    }

    const freq = this.sampleRate / better;
    if (freq < this.minFreq || freq > this.maxFreq) return null;
    return { freq, clarity: 1 - d[tau], rms };
  }
}
