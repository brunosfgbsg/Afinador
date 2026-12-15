// Afinador estroboscópico: faixas que deslizam para a direita (nota alta) ou
// para a esquerda (nota baixa) e param quando a corda está afinada.
// Velocidade proporcional ao desvio em cents, por isso mostra diferenças
// de menos de 1 cent, ótimo para regular a entoação.

export class Strobe {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.phase = 0;
    this.cents = null;
    this.last = 0;
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    const { width, height } = this.canvas.getBoundingClientRect();
    if (!width) return;
    const w = Math.round(width * dpr);
    const h = Math.round(height * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  /** @param {number|null} cents  null = sem nota */
  update(cents, inTune) {
    const now = performance.now();
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0;
    this.last = now;
    this.cents = cents;
    // 1 cent ≈ 6 px/s na faixa de cima; zona morta abaixo de 0,2 cents.
    if (cents != null && Math.abs(cents) > 0.2) this.phase += Math.max(-60, Math.min(60, cents)) * 6 * dt;
    this.draw(inTune);
  }

  draw(inTune) {
    this.resize();
    const { ctx, canvas } = this;
    const W = canvas.width;
    const H = canvas.height;
    const dpr = window.devicePixelRatio || 1;
    const css = getComputedStyle(canvas);
    const on = this.cents == null ? css.getPropertyValue('--line')
      : inTune ? css.getPropertyValue('--accent') : css.getPropertyValue('--warn');
    ctx.clearRect(0, 0, W, H);
    const rows = 3;
    const rh = H / rows;
    for (let r = 0; r < rows; r++) {
      // Cada faixa tem metade da largura e o dobro da velocidade da anterior.
      const period = (48 / 2 ** r) * dpr;
      const offset = ((this.phase * 2 ** r * dpr) % period + period) % period;
      ctx.fillStyle = on.trim() || '#888';
      ctx.globalAlpha = this.cents == null ? 0.5 : 1;
      for (let x = -period + offset; x < W; x += period) {
        ctx.fillRect(x, r * rh + 2 * dpr, period / 2, rh - 4 * dpr);
      }
    }
    ctx.globalAlpha = 1;
  }
}
