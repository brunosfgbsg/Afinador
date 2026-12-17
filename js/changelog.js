// Novidades de cada versão (a mais recente primeiro). Mostradas depois de atualizar.
export const CHANGELOG = [
  {
    version: 'v0.2.3',
    en: ['The credits at the bottom of Settings always stay the same, whatever the language.'],
    items: ['Os créditos no fundo das Definições ficam sempre iguais, em qualquer idioma.'],
  },
  {
    version: 'v0.2.2',
    en: ['The audio input and input channel are now chosen right on the tuner screen, instead of in Settings.'],
    items: ['A entrada áudio e o canal de entrada escolhem-se agora diretamente no ecrã do afinador, em vez das Definições.'],
  },
  {
    version: 'v0.2.1',
    en: ['Credits at the bottom of Settings.'],
    items: ['Créditos no fundo das Definições.'],
  },
  {
    version: 'v0.2.0',
    en: ['Fix (iPhone/iPad): after leaving the app and coming back, the tuner, piano and metronome could all go silent. The audio engine is now closed when you leave and created fresh when you return; if iOS asks, one tap on the screen brings it back.', 'The metronome stops when you leave the app.'],
    items: [
      'Correção (iPhone/iPad): depois de sair da app e voltar, o afinador, o piano e o metrónomo podiam ficar todos sem som. Agora o motor de áudio é fechado ao sair e criado de novo ao voltar; se o iOS pedir, um toque no ecrã põe tudo a funcionar.',
      'O metrónomo pára quando sais da app.',
    ],
  },
  {
    version: 'v0.1.9',
    en: ['Fix: after leaving the app and coming back, the tuner could stop detecting sound. The microphone is now released when you leave and requested again when you return.', 'Protection: if the audio goes silent (no signal at all) for 2 seconds, the tuner restarts the microphone by itself.'],
    items: [
      'Correção: depois de sair da app e voltar, o afinador podia deixar de detetar som. Agora o microfone é largado ao sair e pedido de novo ao voltar.',
      'Proteção: se o áudio ficar completamente sem sinal durante 2 segundos, o afinador reinicia o microfone sozinho.',
    ],
  },
  {
    version: 'v0.1.8',
    en: ['The microphone is no longer released when you switch to the Metronome or pause, so the browser asks for permission less often.', 'Fix: changing the input channel while tuning could cause an error.'],
    items: [
      'O microfone já não é largado quando mudas para o Metrónomo ou pausas, para o browser pedir autorização menos vezes.',
      'Correção: mudar o canal de entrada com o afinador ligado podia dar erro.',
    ],
  },
  {
    version: 'v0.1.7',
    en: ['The tuner starts by itself: no more Start button. If the browser asks for it, one tap anywhere on the screen is enough.', 'It pauses on its own when you go to the Metronome or leave the app, and resumes when you come back.', 'A small indicator shows when the mic is listening; tap it to pause or resume.'],
    items: [
      'O afinador liga-se sozinho: já não há botão Começar. Se o browser pedir, basta um toque em qualquer sítio do ecrã.',
      'Pausa sozinho quando vais para o Metrónomo ou sais da app, e volta quando regressas.',
      'Um pequeno indicador mostra quando o microfone está a ouvir; toca nele para pausar ou retomar.',
    ],
  },
  {
    version: 'v0.1.6',
    en: ['Fix: after playing the piano or the metronome, the tuner could fail to start on iPhone/iPad ("AudioSession category is not compatible").', 'New layout: on a landscape iPad and on the Mac the screen is split in two columns; on a portrait iPad everything is bigger; the piano shows more octaves on wide screens.', 'Better use of height on iPhone.'],
    items: [
      'Correção: depois de usar o piano ou o metrónomo, o afinador podia não arrancar no iPhone/iPad ("AudioSession category is not compatible").',
      'Novo layout: no iPad deitado e no Mac o ecrã divide-se em duas colunas; no iPad ao alto fica tudo maior; o piano mostra mais oitavas em ecrãs largos.',
      'Melhor aproveitamento da altura no iPhone.',
    ],
  },
  {
    version: 'v0.1.5',
    en: ["The app is now available in English and Portuguese (Settings → Language). By default it follows the device language."],
    items: [
      'A app está agora em português e inglês (Definições → Idioma). Por omissão segue o idioma do aparelho.',
    ],
  },
  {
    version: 'v0.1.4',
    en: ["Stage mode (button next to Settings, or the P key): just the note, cents and needle, really big. On the metronome, just the BPM and beats.", "High-contrast light theme for sunlight (Settings → Theme), or automatic from the system."],
    items: [
      'Modo palco (botão ao lado das Definições, ou tecla P): só a nota, os cents e o ponteiro, em ponto grande. No metrónomo, só o BPM e os tempos.',
      'Tema claro de alto contraste para usar ao sol (Definições → Tema), ou automático conforme o sistema.',
    ],
  },
  {
    version: 'v0.1.3',
    en: ["Intonation mode: play the open string, then the 12th fret; the app measures the difference and tells you which way to move the bridge saddle."],
    items: [
      'Modo entoação: toca a corda solta e depois o 12.º traste; a app mede a diferença e diz para que lado mover a sela da ponte.',
    ],
  },
  {
    version: 'v0.1.2',
    en: ["Piano on the tuner screen: tap a key to hear the reference note and tune by ear.", "Drone: with the option on, the note keeps sounding until you tap the key again.", "Pick the octave with the arrows (C1 to C7)."],
    items: [
      'Piano no ecrã do afinador: toca numa tecla para ouvir a nota de referência e afinar de ouvido.',
      'Drone: com a opção ligada, a nota fica a soar até tocares de novo na tecla.',
      'Escolhe a oitava com as setas (do C1 ao C7).',
    ],
  },
  {
    version: 'v0.1.1',
    en: ["Metronome: subdivisions (eighths, triplets, sixteenths).", "Metronome: click, woodblock or hi-hat sounds.", "Metronome: screen flash on beat 1 (optional).", "Tempo training: raises the BPM every X bars and/or mutes random bars.", "On small screens the page now scrolls."],
    items: [
      'Metrónomo: subdivisões (colcheias, tercinas, semicolcheias).',
      'Metrónomo: sons de clique, madeira ou chimbal.',
      'Metrónomo: flash do ecrã no 1.º tempo (opcional).',
      'Treino de tempo: sobe o BPM sozinho a cada X compassos e/ou silencia compassos ao acaso.',
      'Em ecrãs pequenos, a página agora rola.',
    ],
  },
  {
    version: 'v0.1.0',
    en: ["Strobe mode in the tuner: bands slide right when sharp, left when flat, and stop when in tune. Shows deviations under 1 cent.", "Choose Needle or Strobe below the note."],
    items: [
      'Modo strobe no afinador: as faixas deslizam para a direita se a nota estiver alta, para a esquerda se estiver baixa, e param quando está afinada. Mostra desvios de menos de 1 cent.',
      'Escolhe entre Ponteiro e Strobe por baixo da nota.',
    ],
  },
  {
    version: 'v0.0.9',
    en: ["Note names in Do-Re-Mi (optional) and sharps or flats.", "Capo: pick the fret and the tuner adjusts the string notes.", "Input channel: use only input 1 or 2 of an interface (e.g. UMC22)."],
    items: [
      'Nomes das notas em Dó-Ré-Mi (opcional) e escolha entre sustenidos e bemóis.',
      'Capotraste: escolhe a casa e o afinador ajusta as notas das cordas.',
      'Canal de entrada: usar só a entrada 1 ou a 2 de um interface (ex.: UMC22).',
    ],
  },
  {
    version: 'v0.0.8',
    en: ["Automatic notice when a new version is available, when you open the app.", "What's new screen after updating (and in Settings).", "Keyboard shortcuts on Mac: space to start/stop, arrows for BPM, T for tap, 1 and 2 to switch tabs."],
    items: [
      'Aviso automático quando há uma versão nova, ao abrir a app.',
      'Ecrã de Novidades depois de atualizar (e nas Definições).',
      'Atalhos de teclado no Mac: espaço para começar/parar, setas para o BPM, T para tap, 1 e 2 para mudar de separador.',
    ],
  },
  { version: 'v0.0.7',
    en: ["The screen no longer turns off while the tuner or metronome is running."], items: ['O ecrã já não apaga com o afinador ou o metrónomo ligados.'] },
  { version: 'v0.0.6',
    en: ["Adjustable input gain up to +48 dB.", "More sensitive detection."], items: ['Ganho de entrada ajustável até +48 dB.', 'Deteção mais sensível.'] },
  { version: 'v0.0.5',
    en: ["Microphone auto gain and noise filters."], items: ['Ganho automático do microfone e filtros de ruído.'] },
  { version: 'v0.0.4',
    en: ["Tuner fix for iPhone and iPad.", "Input level bar."], items: ['Correção do afinador no iPhone e iPad.', 'Barra de nível de entrada.'] },
  { version: 'v0.0.3',
    en: ["Metronome: BPM, time signature, beat 1 accent and tap tempo."], items: ['Metrónomo: BPM, compasso, acento no 1.º tempo e tap tempo.'] },
  { version: 'v0.0.2',
    en: ["Tuner: guitar, 4/5-string bass, Drop D and chromatic."], items: ['Afinador: guitarra, baixo 4/5 cordas, Drop D e cromático.'] },
  { version: 'v0.0.1',
    en: ["First version."], items: ['Primeira versão.'] },
];
