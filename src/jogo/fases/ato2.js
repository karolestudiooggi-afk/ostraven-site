// Ato II — As Terras Baixas (fases 6 a 10)
import { criarFase } from './fabrica.js';

const TX = (o) => Object.assign({ aceso: 'Braseiro aceso', ultimo: 'O último braseiro arde' }, o);

export const RECEITAS = {
  6: {
    id: 6, nome: 'O Pântano das Velas',
    desc: 'Descendo do pico, a estrada afunda num pântano onde os afogados acendem velas para chamar os vivos. As velas mostram o caminho, e quem mais confia nelas é quem mais afunda. No fim da trilha, a Matriarca do Lodo guarda a ilha onde a água nunca esfria.',
    dica: 'Não pise nas poças verdes: o veneno corrói devagar. Quando a Matriarca erguer o cajado, corra de lado, porque os orbes verdes perseguem você.',
    fim: ['O pântano se cala', 'Fase 6 concluída'], vitoria: ['A Matriarca afundou', 'As velas se apagam uma a uma'],
    visual: {
      fogColor: 0x1a2416, exposure: 1.38, hemi: 1.15, fill: 1.0, moon: 2.8, lightDir: [-.3, .85, -.4],
      paleta: { lo: [.08, .12, .06], hi: [.006, .012, .008], glow: [.3, .42, .14], cloudD: [.03, .04, .025], cloudL: [.22, .3, .14], moon: [.85, 1, .75] },
      luzes: { moon: 0xc8f0a8, hemi: [0x4c6a44, 0x141a10], fill: 0x7a9a6a },
    },
    nevoa: [.034, .016, .055],
    cenario: {
      mapa: { tipo: 'trilha', pontos: [[0, 18], [3.5, 11], [-2.5, 4], [3, -3], [-3, -10], [2, -17], [0, -24]], largura: 4.4, arena: 12 },
      bioma: { lado: 'agua', agua: -.22, corAgua: 0x1c2a18, chao: 'lodo', montanhas: [0x0b100a, 0x16201a, 0x0e140c], barreira: 'madeira', nevoaCards: 0x3a4a34, luzArena: 0xb8ffa0,
        props: [['arvore', 22], ['vela', 60], ['pedra', 8], ['osso', 6]] },
      braseiros: 3, nInimigos: 9,
    },
    pocas: { n: 6, cor: [.35, .9, .15], dano: 5 },
    inimigos: ['afogado', 'oco', '!afogado', 'lanceiro', 'afogado', 'incendiario', '!afogado', 'escudeiro', 'afogado'],
    npcs: [
      { id: 'maeve', lines: ['As velas não são para você. Os afogados acendem para quem ainda não caiu na água.', 'As poças verdes queimam devagar. Contorne, mesmo que leve mais tempo.'] },
      { id: 'oderic', lines: ['Três braseiros. Acesos, o portão de raízes apodrece e cai.', 'A Matriarca some e reaparece longe de você. Quando ela erguer o cajado, os orbes vêm atrás de você.'] },
    ],
    abertura: 'O pântano engole a estrada, {voc}. Siga as velas, mas não confie nelas.',
    textos: TX({ objetivo: 'Acenda os braseiros do pântano', eco: 'Uma vela se apaga no lodo', abre: ['O portão de raízes apodrece', 'A Matriarca sente o calor'], entrar: 'Entre na ilha da Matriarca', paz: 'O pântano está em silêncio' }),
    chefe: { id: 'matriarca', nome: 'A Matriarca do Lodo', curto: 'a Matriarca do Lodo', modelo: { tipo: 'bispo', olho: 0x9aff5a, casula: 0x24341a, escala: 1.55 },
      vida: 640, golpes: ['orbes', 'chuva', 'teleporte', 'varrida'], paleta: 'veneno', corOrbe: 0x8aff4a, nOrbes: 3, invoca: ['afogado', 'afogado', 'afogado'], fase2Txt: ['O lodo ferve', 'A Matriarca chama os afogados'] },
  },
  7: {
    id: 7, nome: 'A Floresta de Lanças',
    desc: 'Uma floresta onde cada árvore tem uma lança cravada, e cada lança foi de alguém que entrou para caçar. As folhas caem vermelhas o ano inteiro. Lá dentro vive o Caçador Sem Rosto, que nunca erra o primeiro golpe.',
    dica: 'O Caçador avança em linha reta: role para o lado no último instante. Quando ele sumir, olhe para trás.',
    fim: ['A floresta respira', 'Fase 7 concluída'], vitoria: ['O Caçador caiu', 'As lanças param de tremer'],
    visual: {
      fogColor: 0x2a1810, exposure: 1.34, hemi: 1.1, fill: 1.0, moon: 3.0, lightDir: [.45, .8, .3],
      paleta: { lo: [.2, .08, .03], hi: [.012, .006, .006], glow: [.6, .24, .08], cloudD: [.05, .025, .02], cloudL: [.45, .2, .1], moon: [1, .86, .7] },
      luzes: { moon: 0xffc89a, hemi: [0x7a4a30, 0x1a0e08], fill: 0xa86a4a },
    },
    nevoa: [.03, .014, .05],
    cenario: {
      mapa: { tipo: 'campo', larg: 12, comp: 48, arena: 11.5 },
      bioma: { chao: 'terra', relevo: 1.2, borda: 'paliçada', bordaArena: 'paliçada', barreira: 'madeira', montanhas: [0x140a06, 0x24140c, 0x180c08], nevoaCards: 0x4a2a1c, luzArena: 0xffb070, corvos: true,
        props: [['arvore', 26], ['lanca', 40], ['pedra', 8], ['fogueira', 3], ['osso', 6]] },
      braseiros: 3, nInimigos: 10,
    },
    inimigos: ['lanceiro', 'oco', 'sombra', 'lanceiro', 'escudeiro', 'incendiario', 'lanceiro', 'sombra', 'oco', 'elite'],
    npcs: [
      { id: 'hrolf', lines: ['Cada lança dessas foi de um caçador. Nenhum voltou para buscar.', 'As Sombras são rápidas, mas morrem fácil. Não deixe que cerquem você.'] },
      { id: 'maeve', lines: ['O Caçador avança em linha reta, como um javali. Role para o lado, nunca para trás.', 'Quando ele sumir, ele volta atrás de você. Vire antes do golpe.'] },
    ],
    abertura: 'Ouça, {voc}: nenhum pássaro canta aqui. Alguém está caçando.',
    textos: TX({ item: ['a fogueira', 'na fogueira'], objetivo: 'Acenda as fogueiras de vigia', aceso: 'Fogueira de vigia acesa', ultimo: 'A última fogueira arde', eco: 'Uma lança cai da árvore', abre: ['A paliçada se abre', 'O Caçador sente o cheiro da fumaça'], entrar: 'Entre na clareira do Caçador', paz: 'A floresta está em paz' }),
    chefe: { id: 'cacador', nome: 'O Caçador Sem Rosto', curto: 'o Caçador Sem Rosto', modelo: { armadura: 'leatherDark', cor: 0x5a3a2a, trim: null, capa: 'cloakDark', corCapa: 0x4a1a10, capaLen: 1.3, elmo: 'hood', capuz: 'cloakDark', arma: 'spear', escala: 1.45, olho: 0xffaa40 },
      vida: 600, ritmo: .85, golpes: ['estocada', 'investida', 'combo', 'sumico', 'investida'], corrida: 3.4, passo: 2, postura: 95, rastro: 'feathers', penas: true, invoca: ['sombra', 'sombra'], fase2Txt: ['A floresta escurece', 'O Caçador chama as sombras'] },
  },
  8: {
    id: 8, nome: 'As Minas de Ferro Negro',
    desc: 'Sob a montanha, as minas onde se forjavam as armas dos juramentos ainda funcionam. Ninguém lembra quem cava, mas o ferro continua saindo, preto e quente. No fundo da galeria, o Capataz bate o martelo no mesmo ritmo há cem anos.',
    dica: 'Quando o Capataz bater o martelo no chão com força, um anel de fogo se espalha: role através dele, ou pule para longe. Não encoste na lava.',
    fim: ['O martelo parou', 'Fase 8 concluída'], vitoria: ['O Capataz caiu', 'As forjas esfriam'],
    visual: {
      fogColor: 0x1e100a, exposure: 1.4, hemi: 1.2, fill: 1.1, moon: 2.4, lightDir: [.2, .95, .2],
      paleta: { lo: [.22, .07, .02], hi: [.01, .004, .003], glow: [.7, .22, .04], cloudD: [.06, .02, .01], cloudL: [.5, .16, .04], moon: [1, .7, .45] },
      luzes: { moon: 0xffb080, hemi: [0x7a4a34, 0x1a0c06], fill: 0xa86040 },
    },
    nevoa: [.032, .016, .05],
    cenario: {
      mapa: { tipo: 'salao', larg: 10, comp: 44, arena: 11 },
      bioma: { teto: true, chao: 'carvao', barreira: 'ferro', montanhas: [0x120806, 0x1e0e08, 0x160a06], nevoaCards: 0x4a2a1a, luzArena: 0xff9050, pedraMat: 'escura',
        props: [['lava', 6], ['pedra', 10], ['osso', 8], ['engrenagem', 2]] },
      braseiros: 3, nInimigos: 9,
    },
    inimigos: ['minerador', 'oco', 'minerador', 'incendiario', 'escudeiro', 'minerador', '!oco', 'elite', 'minerador'],
    npcs: [
      { id: 'oderic', lines: ['As poças de lava são rasas, mas queimam até o osso. Dê a volta.', 'Os Mineradores batem forte e devagar. Espere o machado passar e entre.'] },
      { id: 'hrolf', lines: ['Martelo eu entendo. O do Capataz é pesado demais para golpear rápido: puna depois de cada pancada.', 'O anel de fogo cresce do martelo. Role através dele quando chegar em você.'] },
    ],
    abertura: 'Está ouvindo o martelo, {voc}? Cada pancada é uma arma nova para o inimigo.',
    textos: TX({ item: ['a forja', 'junto à forja'], objetivo: 'Acenda as forjas da galeria', aceso: 'Forja acesa', ultimo: 'A última forja arde', eco: 'O martelo erra o ritmo', abre: ['A grade da fundição sobe', 'O Capataz larga a bigorna'], entrar: 'Desça até a fundição', paz: 'As minas estão em silêncio' }),
    chefe: { id: 'capataz', nome: 'O Capataz', curto: 'o Capataz', modelo: { armadura: 'rust', trim: 'steelDark', elmo: 'hollow', chifres: true, arma: 'execaxe', escala: 1.75, olho: 0xff7a20, espinhos: true, ombreira: 1.25 },
      vida: 760, ritmo: 1.1, dano: 1.1, golpes: ['golpe', 'anel', 'varrida', 'chuva', 'anel'], paleta: 'fogo', postura: 140, passo: 1.4, corrida: 2.4, invoca: ['minerador', 'minerador'], fase2Txt: ['A fornalha ruge', 'O Capataz chama os mineradores'] },
  },
  9: {
    id: 9, nome: 'O Mosteiro do Silêncio',
    desc: 'No mosteiro da neve, os monges cortaram a própria língua para guardar um segredo. Os sinos ainda balançam, mas não tocam. A Abadessa Cega vê pelo som, e cada passo seu é um grito.',
    dica: 'A Abadessa some e reaparece longe: fique perto dela. Os orbes de gelo perseguem você, e os pilares de gelo sobem dos círculos azuis.',
    fim: ['O mosteiro dorme', 'Fase 9 concluída'], vitoria: ['A Abadessa caiu', 'Os sinos tocam pela primeira vez em cem anos'],
    visual: {
      fogColor: 0x2a3240, exposure: 1.3, hemi: 1.15, fill: 1.0, moon: 3.2, lightDir: [-.4, .8, .35],
      paleta: { lo: [.16, .2, .28], hi: [.01, .014, .03], glow: [.4, .5, .7], cloudD: [.05, .06, .08], cloudL: [.45, .52, .66], moon: [.9, .95, 1], moonR: .07 },
      luzes: { moon: 0xd0e0ff, hemi: [0x7a8aa8, 0x1a1e28], fill: 0x8a9ac0 },
    },
    nevoa: [.03, .015, .048],
    cenario: {
      mapa: { tipo: 'campo', larg: 11, comp: 46, arena: 11.5 },
      bioma: { chao: 'neve', relevo: .8, borda: 'muro', barreira: 'madeira', montanhas: [0x1a2030, 0x2a3242, 0x202838], nevoaCards: 0x6a7488, luzArena: 0xc8dcff, castelo: { x: 0, y: 0, z: -110, s: .8 },
        props: [['sino', 3], ['estatua', 6], ['lapide', 12], ['arvore', 8], ['coluna', 4]] },
      braseiros: 3, nInimigos: 9,
    },
    inimigos: ['gelido', 'oco', 'lanceiro', 'gelido', '!oco', 'escudeiro', 'gelido', 'lanceiro', 'elite'],
    npcs: [
      { id: 'maeve', lines: ['Os Monges Gélidos atiram de longe. Corra até eles: de perto são frágeis.', 'Ninguém fala aqui dentro. Nem os mortos.'] },
      { id: 'oderic', lines: ['A Abadessa não enxerga, mas ouve tudo. Ela some e aparece longe: não deixe ela respirar.', 'Os orbes de gelo perseguem você. Corra de lado, e role quando estiverem perto.'] },
    ],
    abertura: 'Fale baixo, {voc}. Aqui o silêncio é a única oração que sobrou.',
    textos: TX({ item: ['a lamparina', 'junto à lamparina'], objetivo: 'Acenda as lamparinas do claustro', aceso: 'Lamparina acesa', ultimo: 'A última lamparina arde', eco: 'Um sino balança sem som', abre: ['As portas do claustro se abrem', 'A Abadessa ergue o rosto'], entrar: 'Entre no claustro', paz: 'O mosteiro está em silêncio' }),
    chefe: { id: 'abadessa', nome: 'A Abadessa Cega', curto: 'a Abadessa Cega', modelo: { armadura: 'robe', cor: 0xd8dce4, trim: 'brass', capa: 'robe', corCapa: 0xb8c0cc, capaLen: 1.4, elmo: 'veiled', veu: 'robe', arma: 'seerstaff', escala: 1.5, olho: 0x9ad8ff, aureola: 0xbfe4ff },
      vida: 620, golpes: ['orbes', 'teleporte', 'chuva', 'varrida'], paleta: 'frio', corOrbe: 0x9ad8ff, nOrbes: 4, invoca: ['gelido', 'oco'], fase2Txt: ['O sino maior toca', 'A Abadessa chama os monges'] },
  },
  10: {
    id: 10, nome: 'A Muralha Partida',
    desc: 'A muralha que separava as Terras Baixas do Mar de Cinzas caiu numa só noite, e ainda queima. Os cavaleiros que a defendiam continuam no posto, mesmo mortos. No alto da brecha, o Senhor da Muralha espera o próximo exército, e você é o exército.',
    dica: 'O Senhor da Muralha avança com o escudo e salta sobre você: o círculo no chão mostra onde ele cai. Os Cavaleiros bloqueiam golpes leves; use o golpe forte.',
    fim: ['A brecha está aberta', 'Fase 10 concluída · Fim do Ato II'], vitoria: ['O Senhor da Muralha caiu', 'O caminho para o Mar de Cinzas se abre'],
    visual: {
      fogColor: 0x2a1212, exposure: 1.34, hemi: 1.1, fill: 1.0, moon: 3.0, lightDir: [.3, .85, -.4],
      paleta: { lo: [.24, .06, .04], hi: [.014, .005, .006], glow: [.75, .2, .08], cloudD: [.06, .02, .02], cloudL: [.55, .18, .1], moon: [1, .7, .6] },
      luzes: { moon: 0xffa890, hemi: [0x7a3a30, 0x1c0a08], fill: 0xa85a4a },
    },
    nevoa: [.03, .014, .05],
    cenario: {
      mapa: { tipo: 'trilha', pontos: [[0, 18], [-3, 11], [2.5, 4], [-2, -3], [2.5, -10], [-1.5, -17], [0, -24]], largura: 4.6, arena: 12.5, subida: 4 },
      bioma: { lado: 'parede', chao: 'sangue', barreira: 'ferro', montanhas: [0x180808, 0x2a1010, 0x200c0c], nevoaCards: 0x4a2222, luzArena: 0xff9070, corvos: true, gigante: { x: -40, y: -2, z: -70, ry: .6, s: 1 },
        props: [['coluna', 8], ['pedra', 12], ['lanca', 24], ['fogueira', 6], ['osso', 8]] },
      braseiros: 3, nInimigos: 10,
    },
    inimigos: ['cavaleiro', 'oco', 'lanceiro', 'incendiario', 'cavaleiro', 'escudeiro', 'lanceiro', 'oco', 'cavaleiro', 'elite'],
    npcs: [
      { id: 'hrolf', lines: ['Os Cavaleiros da Muralha não largam o escudo. Golpe forte, ou pelas costas.', 'Lutei nesta muralha, há muito tempo. Do lado de dentro.'] },
      { id: 'oderic', lines: ['O Senhor da Muralha pula e cai como uma pedra de catapulta. Saia do círculo.', 'Depois da brecha começa o Mar de Cinzas. Respire fundo, {voc}.'] },
    ],
    abertura: 'A muralha ainda queima, {voc}. Quem a defendia não sabe que a guerra acabou.',
    textos: TX({ item: ['o farol', 'junto ao farol'], objetivo: 'Acenda os faróis da muralha', aceso: 'Farol aceso', ultimo: 'O último farol arde', eco: 'Uma trombeta responde ao longe', abre: ['A grade da brecha sobe', 'O Senhor da Muralha desembainha'], entrar: 'Suba até a brecha', paz: 'A muralha está em silêncio' }),
    chefe: { id: 'senhor', nome: 'O Senhor da Muralha', curto: 'o Senhor da Muralha', modelo: { armadura: 'steel', trim: 'brass', capa: 'cloak', corCapa: 0x7a1a14, capaLen: 1.45, tabardo: true, elmo: 'knight', coroa: true, arma: 'sword', escudo: true, escala: 1.65, olho: 0xff4a2a },
      vida: 780, ritmo: .95, golpes: ['combo', 'investida', 'golpe', 'salto', 'estocada'], postura: 150, passo: 1.6, corrida: 3, invoca: ['cavaleiro', 'lanceiro'], fase2Txt: ['A muralha treme', 'O Senhor chama a guarnição'] },
  },
};

export const fase = id => criarFase(RECEITAS[id]);
