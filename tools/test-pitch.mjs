import { YinDetector } from '../js/pitch.js';
import { noteToMidi, midiToFreq, analyse, getTuning } from '../js/notes.js';
const sr = 48000, N = 4096;
const det = new YinDetector(sr, N);
// sinal tipo corda: fundamental fraca + harmónicos fortes (pior caso para baixo)
function pluck(f, amps=[0.4,1,0.7,0.5,0.3,0.2], noise=0.02) {
  const b = new Float32Array(N);
  for (let i=0;i<N;i++){ let s=0; amps.forEach((a,k)=>{ s+=a*Math.sin(2*Math.PI*f*(k+1)*i/sr + k);}); b[i]=0.2*s + noise*(Math.random()-0.5);} return b;
}
let worst=0, fails=0;
const notes=['B0','D1','E1','A1','D2','E2','G2','A2','D3','G3','B3','E4','A4','E5','E6'];
for (const n of notes) for (const off of [-30,-7,0,4,25]) {
  const f = midiToFreq(noteToMidi(n)) * 2**(off/1200);
  const r = det.detect(pluck(f));
  const err = r ? 1200*Math.log2(r.freq/f) : NaN;
  if (!r || Math.abs(err)>1) { fails++; console.log('FALHA', n, off, r && r.freq.toFixed(2), f.toFixed(2), err.toFixed?.(2)); }
  else worst=Math.max(worst,Math.abs(err));
}
console.log('pior erro (cents):', worst.toFixed(3), 'falhas:', fails);
let t0=performance.now(); for(let i=0;i<50;i++) det.detect(pluck(41.2)); console.log('ms/frame', ((performance.now()-t0)/50).toFixed(2));
console.log(analyse(83.0, getTuning('guitar'), 440));
console.log(analyse(73.4, getTuning('guitar-dropd'), 440).name, analyse(31.0, getTuning('bass5'), 440).name);
console.log(det.detect(new Float32Array(N)));
