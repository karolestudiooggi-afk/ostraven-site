// Lista das fases (só textos; o código de cada fase carrega sob demanda).
export const ATOS = [
  { n: 1, nome: 'Ato I', titulo: 'A Vigília' },
  { n: 2, nome: 'Ato II', titulo: 'As Terras Baixas' },
];
const ato2 = id => () => import('./ato2.js').then(m => ({ default: m.fase(id) }));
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
  { id: 6, ato: 2, titulo: 'Fase 6', nome: 'O Pântano das Velas', carregar: ato2(6), resumo: 'Velas sobre o lodo, poças de veneno e a Matriarca do Lodo.' },
  { id: 7, ato: 2, titulo: 'Fase 7', nome: 'A Floresta de Lanças', carregar: ato2(7), resumo: 'Sombras entre as árvores e o Caçador Sem Rosto.' },
  { id: 8, ato: 2, titulo: 'Fase 8', nome: 'As Minas de Ferro Negro', carregar: ato2(8), resumo: 'Mineradores, lava e o martelo do Capataz.' },
  { id: 9, ato: 2, titulo: 'Fase 9', nome: 'O Mosteiro do Silêncio', carregar: ato2(9), resumo: 'Monges de gelo, sinos mudos e a Abadessa Cega.' },
  { id: 10, ato: 2, titulo: 'Fase 10', nome: 'A Muralha Partida', carregar: ato2(10), resumo: 'A brecha em chamas e o Senhor da Muralha.' },
];
for (const f of FASES) f.ato = f.ato || 1;
export const faseDaURL = () => { const m = /fase-(\d+)/.exec(location.hash) || /[?&]fase=(\d+)/.exec(location.search); const n = m ? +m[1] : 1; return FASES.find(f => f.id === n) || FASES[0]; };
