// Notas, afinações e conversão frequência <-> nota.

export const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

const NAMES = {
  letters: {
    sharp: ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'],
    flat: ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'],
  },
  solfege: {
    sharp: ['Dó', 'Dó♯', 'Ré', 'Ré♯', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Lá♯', 'Si'],
    flat: ['Dó', 'Ré♭', 'Ré', 'Mi♭', 'Mi', 'Fá', 'Sol♭', 'Sol', 'Lá♭', 'Lá', 'Si♭', 'Si'],
  },
};

/** Nome da nota de um número MIDI, conforme as preferências (letras/Dó-Ré-Mi, ♯/♭). */
export function noteLabel(midi, style = 'letters', accidental = 'sharp') {
  const table = (NAMES[style] || NAMES.letters)[accidental] || NAMES.letters.sharp;
  return table[((Math.round(midi) % 12) + 12) % 12];
}

const NOTE_INDEX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** 'E2' -> 40 ; 'B0' -> 23 ; aceita sustenido com '#'. */
export function noteToMidi(name) {
  const m = /^([A-G])(#?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`Nota inválida: ${name}`);
  return 12 * (Number(m[3]) + 1) + NOTE_INDEX[m[1]] + (m[2] ? 1 : 0);
}

export function midiToFreq(midi, a4 = 440) {
  return a4 * 2 ** ((midi - 69) / 12);
}

/** Número MIDI fracionário para uma frequência. */
export function freqToMidi(freq, a4 = 440) {
  return 69 + 12 * Math.log2(freq / a4);
}

export function midiName(midi) {
  return { name: NOTE_NAMES[((midi % 12) + 12) % 12], octave: Math.floor(midi / 12) - 1 };
}

export const TUNINGS = [
  { id: 'chromatic', label: 'Cromático', strings: [] },
  { id: 'guitar', label: 'Guitarra (padrão)', strings: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
  { id: 'guitar-dropd', label: 'Guitarra Drop D', strings: ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
  { id: 'bass4', label: 'Baixo 4 cordas', strings: ['E1', 'A1', 'D2', 'G2'] },
  { id: 'bass4-dropd', label: 'Baixo 4 cordas Drop D', strings: ['D1', 'A1', 'D2', 'G2'] },
  { id: 'bass5', label: 'Baixo 5 cordas', strings: ['B0', 'E1', 'A1', 'D2', 'G2'] },
];

export function getTuning(id, capo = 0) {
  const t = TUNINGS.find((x) => x.id === id) || TUNINGS[1];
  return { ...t, midis: t.strings.map((s) => noteToMidi(s) + capo) };
}

/**
 * Calcula a nota alvo e o desvio em cents.
 * @param {number} freq
 * @param {object} tuning
 * @param {number} a4
 * @param {number|null} lockedString  índice da corda fixada, ou null para automático
 */
export function analyse(freq, tuning, a4, lockedString = null) {
  const midi = freqToMidi(freq, a4);
  let target;
  let stringIndex = null;

  if (!tuning.strings.length) {
    target = Math.round(midi);
  } else {
    const mids = tuning.midis || tuning.strings.map(noteToMidi);
    if (lockedString != null && mids[lockedString] != null) {
      stringIndex = lockedString;
    } else {
      let best = Infinity;
      mids.forEach((m, i) => {
        const dist = Math.abs(midi - m);
        if (dist < best) { best = dist; stringIndex = i; }
      });
    }
    target = mids[stringIndex];
  }

  const cents = (midi - target) * 100;
  return { target, cents, stringIndex, ...midiName(target), targetFreq: midiToFreq(target, a4) };
}
