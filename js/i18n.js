// Traduções. O texto em português é a chave; EN tem a tradução.
// Mudar de idioma recarrega a app (mais simples e fiável).

const EN = {
  // Ecrã e Definições (HTML)
  'Afinador': 'Tuner',
  'Modo palco': 'Stage mode',
  'Definições': 'Settings',
  'Atualizar': 'Update',
  'Fechar': 'Close',
  'Afinação': 'Tuning',
  'Capotraste': 'Capo',
  'Cordas': 'Strings',
  'Nível de entrada': 'Input level',
  'Visualização': 'Display',
  'Ponteiro': 'Needle',
  'Strobe': 'Strobe',
  'Entoação': 'Intonation',
  'Modo entoação': 'Intonation mode',
  'Recomeçar': 'Start over',
  'Começar': 'Start',
  'Parar': 'Stop',
  'A ouvir': 'Listening',
  'A ligar…': 'Starting…',
  'Em pausa · toca para retomar': 'Paused · tap to resume',
  'Toca para pausar': 'Tap to pause',
  'Toca em qualquer sítio para afinar': 'Tap anywhere to start tuning',
  'Lá =': 'A4 =',
  'Notas de referência': 'Reference notes',
  'Oitava abaixo': 'Octave down',
  'Oitava acima': 'Octave up',
  'Drone': 'Drone',
  'Metrónomo': 'Metronome',
  'Menos 1 BPM': '1 BPM less',
  'Mais 1 BPM': '1 BPM more',
  'Andamento (BPM)': 'Tempo (BPM)',
  'Tap': 'Tap',
  'Compasso': 'Time signature',
  'Subdivisão': 'Subdivision',
  '♩ Semínimas': '♩ Quarter notes',
  '♫ Colcheias': '♫ Eighth notes',
  'Tercinas': 'Triplets',
  '♬ Semicolcheias': '♬ Sixteenth notes',
  'Som': 'Sound',
  'Clique': 'Click',
  'Madeira': 'Woodblock',
  'Chimbal': 'Hi-hat',
  'Acentuar 1.º tempo': 'Accent beat 1',
  'Flash no 1.º tempo': 'Flash on beat 1',
  'Treino de tempo': 'Tempo training',
  'Subir o BPM': 'Increase BPM',
  'BPM a cada': 'BPM every',
  'compassos, até': 'bars, up to',
  'Compassos em silêncio ao acaso': 'Random silent bars',
  '% dos compassos ficam em silêncio': '% of bars are silent',
  'Lá de referência': 'Reference A4',
  'Diminuir': 'Decrease',
  'Aumentar': 'Increase',
  'Repor 440 Hz': 'Reset to 440 Hz',
  'Tema': 'Theme',
  'Automático (do sistema)': 'Automatic (system)',
  'Escuro': 'Dark',
  'Claro (alto contraste)': 'Light (high contrast)',
  'Idioma': 'Language',
  'Automático': 'Automatic',
  'Nomes das notas': 'Note names',
  'Alterações': 'Accidentals',
  'Sustenidos (♯)': 'Sharps (♯)',
  'Bemóis (♭)': 'Flats (♭)',
  'Entrada áudio': 'Audio input',
  'Canal de entrada': 'Input channel',
  'Ambos (misturar)': 'Both (mix)',
  'Entrada 1 (esquerda)': 'Input 1 (left)',
  'Entrada 2 (direita)': 'Input 2 (right)',
  'Entradas 1+2': 'Inputs 1+2',
  'Entrada 1': 'Input 1',
  'Entrada 2': 'Input 2',
  'Ganho de entrada': 'Input gain',
  'Ganho automático': 'Auto gain',
  'Recomendado no microfone do iPhone/iPad': 'Recommended for the iPhone/iPad mic',
  'Para ver o nome do interface (ex.: UMC22), autoriza primeiro o microfone no afinador.': 'To see your interface name (e.g. UMC22), allow the microphone in the tuner first.',
  'Versão': 'Version',
  'Procurar atualizações': 'Check for updates',
  'Novidades': "What's new",

  // Afinações
  'Cromático': 'Chromatic',
  'Guitarra (padrão)': 'Guitar (standard)',
  'Guitarra Drop D': 'Guitar Drop D',
  'Baixo 4 cordas': 'Bass 4-string',
  'Baixo 4 cordas Drop D': 'Bass 4-string Drop D',
  'Baixo 5 cordas': 'Bass 5-string',

  // Textos dinâmicos
  'Por omissão do sistema': 'System default',
  'Sem capo': 'No capo',
  'Capo {n}': 'Capo {n}',
  'Corda fixada (toca para voltar ao automático)': 'String locked (tap to go back to auto)',
  'Toca para fixar esta corda': 'Tap to lock this string',
  'Entrada: {name}': 'Input: {name}',
  'Entrada {n}': 'Input {n}',
  'Compasso {n}': 'Bar {n}',
  ' · silêncio': ' · silent',
  'Nova versão {v} disponível.': 'New version {v} available.',
  'Sem ligação à internet. Tenta mais tarde.': 'No internet connection. Try again later.',
  'A procurar atualizações…': 'Checking for updates…',
  'Não foi possível contactar o GitHub ({e}).': 'Could not reach GitHub ({e}).',
  'Tens a versão mais recente ({v}).': 'You have the latest version ({v}).',
  'Nova versão {v} disponível. A atualizar…': 'New version {v} available. Updating…',
  'A versão {v} já saiu, mas o site ainda está a ser publicado. Tenta daqui a um ou dois minutos.': 'Version {v} is out, but the site is still being published. Try again in a minute or two.',
  'Este browser não permite acesso ao microfone.': 'This browser does not allow microphone access.',
  'O áudio não arrancou. Toca em "Começar" outra vez.': 'Audio did not start. Tap "Start" again.',
  'Sem permissão para usar o microfone. Autoriza o acesso nas definições do browser e tenta de novo.': 'No permission to use the microphone. Allow access in your browser settings and try again.',
  'Nenhuma entrada de áudio encontrada. Liga um microfone ou interface áudio.': 'No audio input found. Connect a microphone or audio interface.',
  'A entrada de áudio está ocupada por outra app.': 'The audio input is being used by another app.',
  'Não foi possível iniciar o áudio.': 'Could not start audio.',
  // Entoação
  '1/2 · Toca a corda solta e deixa soar.': '1/2 · Play the open string and let it ring.',
  '1/2 · A medir {n}…': '1/2 · Measuring {n}…',
  '2/2 · Agora toca {n} no 12.º traste da mesma corda.': '2/2 · Now play {n} at the 12th fret of the same string.',
  '2/2 · A medir {n}…': '2/2 · Measuring {n}…',
  'Resultado': 'Result',
  'O 12.º traste está alto: a corda está curta. Afasta a sela do braço (para trás) e repete.': 'The 12th fret is sharp: the string is too short. Move the saddle away from the neck (back) and repeat.',
  'O 12.º traste está baixo: a corda está comprida. Aproxima a sela do braço (para a frente) e repete.': 'The 12th fret is flat: the string is too long. Move the saddle towards the neck (forward) and repeat.',
  'Entoação certa nesta corda.': 'Intonation is right on this string.',
  'Solta': 'Open',
  '12.º traste': '12th fret',
  'Diferença': 'Difference',
  'Afina primeiro a corda solta para perto de 0 e confirma que tocas a nota pisada, não o harmónico.': 'Tune the open string close to 0 first, and make sure you play the fretted note, not the harmonic.',
};

const KEY = 'afinador.settings';

function detect() {
  let pref = 'auto';
  try { pref = JSON.parse(localStorage.getItem(KEY) || '{}').lang || 'auto'; } catch { /* omissão */ }
  if (pref === 'pt' || pref === 'en') return pref;
  return (navigator.language || 'pt').toLowerCase().startsWith('pt') ? 'pt' : 'en';
}

export const LANG = detect();

/** Traduz um texto (chave em português), com {parâmetros}. */
export function t(pt, params = {}) {
  const s = LANG === 'en' ? (EN[pt] ?? pt) : pt;
  return s.replace(/\{(\w+)\}/g, (_, k) => (k in params ? params[k] : `{${k}}`));
}

/** Traduz o HTML estático (textos, aria-label e title). */
export function translateDom(root = document.body) {
  document.documentElement.lang = LANG === 'en' ? 'en' : 'pt-PT';
  if (LANG !== 'en') return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const key = n.nodeValue.replace(/\s+/g, ' ').trim();
    if (key && EN[key]) n.nodeValue = n.nodeValue.replace(n.nodeValue.trim(), EN[key]);
  }
  root.querySelectorAll('[aria-label], [title]').forEach((el) => {
    ['aria-label', 'title'].forEach((a) => {
      const v = el.getAttribute(a);
      if (v && EN[v]) el.setAttribute(a, EN[v]);
    });
  });
  document.title = 'Tuner';
}
