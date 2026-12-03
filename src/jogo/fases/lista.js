// Lista das fases (só textos; o código de cada fase carrega sob demanda).
export const FASES = [
  {
    id: 1, titulo: 'Fase 1', nome: 'O Campo dos Juramentos', carregar: () => import('./campo.js'),
    resumo: 'Acenda três braseiros e enfrente o Carcereiro do Arco.',
  },
  {
    id: 2, titulo: 'Fase 2', nome: 'A Ponte dos Enforcados', carregar: () => import('./ponte.js'),
    resumo: 'Escudeiros, incendiários e a Corva da Forca sobre o abismo.',
  },
  {
    id: 3, titulo: 'Fase 3', nome: 'A Cidadela Afogada', carregar: () => import('./cidadela.js'),
    resumo: 'A nave alagada e o trono de Valdrek, o Rei Velado.',
  },
  {
    id: 4, titulo: 'Fase 4', nome: 'O Cemitério dos Reis', carregar: () => import('./cemiterio.js'),
    resumo: 'Lanceiros, mortos que sobem da terra e o Bispo Ossário.',
  },
  {
    id: 5, titulo: 'Fase 5', nome: 'O Pico da Lua Rachada', carregar: () => import('./pico.js'),
    resumo: 'A trilha nevada, os três faróis e o Arauto da Lua.',
  },
];
export const faseDaURL = () => { const m = /fase-(\d+)/.exec(location.hash) || /[?&]fase=(\d)/.exec(location.search); const n = m ? +m[1] : 1; return FASES.find(f => f.id === n) || FASES[0]; };
