// Lista das fases (só textos; o código de cada fase carrega sob demanda).
export const ATOS = [
  { n: 1, nome: 'Ato I', titulo: 'A Vigília' },
  { n: 2, nome: 'Ato II', titulo: 'As Terras Baixas' },
  { n: 3, nome: 'Ato III', titulo: 'O Mar de Cinzas' },
  { n: 4, nome: 'Ato IV', titulo: 'A Coroa da Noite' },
];
const ato2 = id => () => import('./ato2.js').then(m => ({ default: m.fase(id) }));
const ato3 = id => () => import('./ato3.js').then(m => ({ default: m.fase(id) }));
const ato4 = id => () => import('./ato4.js').then(m => ({ default: m.fase(id) }));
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
  { id: 11, ato: 3, titulo: 'Fase 11', nome: 'O Porto Afundado', carregar: ato3(11), resumo: 'Navios no lodo, arpoadores e o Capitão Afogado.' },
  { id: 12, ato: 3, titulo: 'Fase 12', nome: 'O Deserto de Cinza', carregar: ato3(12), resumo: 'Tendas vazias, mortos na areia e o Peregrino de Areia.' },
  { id: 13, ato: 3, titulo: 'Fase 13', nome: 'O Jardim de Vidro', carregar: ato3(13), resumo: 'Cristais, estilhaços e a Jardineira de Vidro.' },
  { id: 14, ato: 3, titulo: 'Fase 14', nome: 'A Biblioteca Queimada', carregar: ato3(14), resumo: 'Estantes em chamas, copistas e o Escriba.' },
  { id: 15, ato: 3, titulo: 'Fase 15', nome: 'A Torre do Relógio', carregar: ato3(15), resumo: 'Autômatos de latão, engrenagens e o Relojoeiro.' },
  { id: 16, ato: 4, titulo: 'Fase 16', nome: 'O Labirinto de Espelhos', carregar: ato4(16), resumo: 'Sombras entre espelhos e o seu próprio Reflexo.' },
  { id: 17, ato: 4, titulo: 'Fase 17', nome: 'A Ponte das Estrelas', carregar: ato4(17), resumo: 'Uma ponte sobre o céu e a Sentinela Estelar.' },
  { id: 18, ato: 4, titulo: 'Fase 18', nome: 'O Salão dos Juramentos Quebrados', carregar: ato4(18), resumo: 'Juramentados caídos e o Primeiro, com sua guarda.' },
  { id: 19, ato: 4, titulo: 'Fase 19', nome: 'O Coração da Cinza', carregar: ato4(19), resumo: 'A fornalha do mundo e a Cinza Viva.' },
  { id: 20, ato: 4, titulo: 'Fase 20', nome: 'O Trono da Lua', carregar: ato4(20), resumo: 'O último portão e o Rei Colosso.' },
];
for (const f of FASES) f.ato = f.ato || 1;
export const faseDaURL = () => { const m = /fase-(\d+)/.exec(location.hash) || /[?&]fase=(\d+)/.exec(location.search); const n = m ? +m[1] : 1; return FASES.find(f => f.id === n) || FASES[0]; };
