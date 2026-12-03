// Ato IV — A Coroa da Noite (fases 16 a 20)
import { criarFase } from './fabrica.js';

const TX = (o) => Object.assign({ aceso: 'Braseiro aceso', ultimo: 'O último braseiro arde' }, o);

export const RECEITAS = {
  16: {
    id: 16, nome: 'O Labirinto de Espelhos',
    desc: 'Depois da torre, o caminho entra num labirinto de espelhos que mostram quem você foi antes de jurar. Alguns reflexos não acompanham os seus movimentos. No centro, um deles decidiu sair do vidro.',
    dica: 'O Reflexo usa a mesma arma que você e some como sombra, voltando pelas costas. Ele erra quando ataca com pressa: defenda, espere e puna.',
    fim: ['O vidro ficou vazio', 'Fase 16 concluída'], vitoria: ['O Reflexo se partiu', 'Agora só existe um de você'],
    visual: {
      fogColor: 0x1c1626, exposure: 1.34, hemi: 1.15, fill: 1.0, moon: 3.0, lightDir: [-.35, .85, .3],
      paleta: { lo: [.12, .08, .18], hi: [.008, .006, .02], glow: [.42, .3, .6], cloudD: [.04, .03, .06], cloudL: [.34, .26, .48], moon: [.92, .88, 1] },
      luzes: { moon: 0xd0c0ff, hemi: [0x5a4a7a, 0x120e1a], fill: 0x8a7ab0 },
    },
    nevoa: [.03, .014, .05],
    cenario: {
      mapa: { tipo: 'campo', larg: 11, comp: 46, arena: 11 },
      bioma: { chao: 'vidro', borda: 'muralha', bordaArena: 'muralha', barreira: 'luz', corBarreira: 0xc8a8ff, montanhas: [0x100c16, 0x1c1626, 0x14101c], nevoaCards: 0x3a3050, luzArena: 0xd8c8ff,
        props: [['espelho', 22], ['coluna', 6], ['estatua', 3]] },
      braseiros: 3, nInimigos: 9,
    },
    inimigos: ['sombra', 'estilhaco', 'sombra', 'juramentado', 'sombra', 'escudeiro', '!sombra', 'estilhaco', 'juramentado'],
    npcs: [
      { id: 'maeve', lines: ['Não olhe muito tempo para os espelhos. Alguns olham de volta.', 'As Sombras são rápidas e morrem fácil. Não deixe que cerquem você.'] },
      { id: 'oderic', lines: ['O que espera no centro tem a sua arma e os seus hábitos. Os seus erros também.', 'Quando ele sumir, vire. Ele volta pelas costas, igual à Corva.'] },
    ],
    abertura: 'Está vendo, {voc}? Em cada espelho você ainda não jurou nada.',
    textos: TX({ item: ['a lâmpada', 'junto à lâmpada'], objetivo: 'Acenda as lâmpadas do labirinto', aceso: 'Lâmpada acesa', ultimo: 'A última lâmpada arde', eco: 'Um espelho racha sozinho', abre: ['O véu de luz se desfaz', 'Um reflexo sai do vidro'], entrar: 'Vá até o centro do labirinto', paz: 'O labirinto está em silêncio' }),
    chefe: { id: 'reflexo', nome: 'O Reflexo', curto: 'o seu Reflexo', modelo: { tipo: 'heroi', escala: 1 },
      vida: 560, ritmo: .85, golpes: ['combo', 'investida', 'sumico', 'combo', 'golpe'], passo: 1.9, corrida: 3.3, postura: 90, giro: 5.5, invoca: ['sombra', 'sombra'], fase2Txt: ['Os espelhos se quebram', 'O Reflexo chama as sombras'] },
  },
  17: {
    id: 17, nome: 'A Ponte das Estrelas',
    desc: 'Uma ponte de pedra atravessa o céu entre o labirinto e a cidade da Coroa. Abaixo dela não há chão, só estrelas. A Sentinela Estelar guarda a passagem desde antes de a lua rachar, e nunca deixou ninguém atravessar.',
    dica: 'A Sentinela salta e cai como uma estrela: saia do círculo. As colunas de luz azul sobem dos círculos no chão, e os orbes perseguem você.',
    fim: ['A ponte está livre', 'Fase 17 concluída'], vitoria: ['A Sentinela caiu', 'As estrelas abaixo da ponte se apagam'],
    visual: {
      fogColor: 0x10142a, exposure: 1.34, hemi: 1.15, fill: 1.0, moon: 3.2, lightDir: [.3, .85, -.35],
      paleta: { lo: [.06, .08, .2], hi: [.004, .006, .025], glow: [.3, .36, .8], cloudD: [.02, .025, .06], cloudL: [.24, .28, .6], moon: [.88, .92, 1], moonR: .1 },
      luzes: { moon: 0xb8c8ff, hemi: [0x4a5a8a, 0x0c0e1c], fill: 0x7a8ac0 },
    },
    nevoa: [.022, .01, .04],
    cenario: {
      mapa: { tipo: 'trilha', pontos: [[0, 18], [2, 11], [-2, 4], [2, -3], [-2, -10], [1.5, -17], [0, -24]], largura: 3.9, arena: 12, subida: 3 },
      bioma: { lado: 'penhasco', chao: 'estrela', barreira: 'luz', corBarreira: 0x9ab0ff, abismo: 0x06081a, brilhoAbismo: 0x4a60ff, montanhas: [0x080a18, 0x10142a, 0x0c0e20], nevoaCards: 0x2a3060, luzArena: 0xb8c8ff, corCristal: 0x9ab0ff,
        props: [['coluna', 10], ['cristal', 10], ['estatua', 4]] },
      braseiros: 3, nInimigos: 9,
    },
    inimigos: ['lanceiro', 'gelido', 'juramentado', 'sombra', 'escudeiro', 'gelido', 'lanceiro', 'sombra', 'elite'],
    npcs: [
      { id: 'hrolf', lines: ['Não olhe para baixo. Sério, não olhe.', 'Os Juramentados lutavam do nosso lado. Agora não lembram mais disso.'] },
      { id: 'maeve', lines: ['A Sentinela cai do céu como uma estrela. O círculo mostra onde. Saia de dentro.', 'Depois da ponte fica a Coroa. Falta pouco, {voc}.'] },
    ],
    abertura: 'Daqui dá para ver a Coroa da Noite, {voc}. E dá para ver o quanto falta.',
    textos: TX({ item: ['o farol estelar', 'junto ao farol'], objetivo: 'Acenda os faróis da ponte', aceso: 'Farol aceso', ultimo: 'O último farol arde', eco: 'Uma estrela cai abaixo da ponte', abre: ['O véu de estrelas se desfaz', 'A Sentinela abre as asas'], entrar: 'Atravesse até a Sentinela', paz: 'A ponte está em silêncio' }),
    chefe: { id: 'sentinela', nome: 'A Sentinela Estelar', curto: 'a Sentinela Estelar', modelo: { armadura: 'steel', cor: 0x8a9ad8, trim: 'brass', capa: 'seer', capaLen: 1.4, tabardo: true, elmo: 'knight', arma: 'spear', escala: 1.65, olho: 0xb8c8ff, asas: 0xb8c8ff, aureola: 0xd8e0ff },
      vida: 820, golpes: ['estocada', 'investida', 'salto', 'orbes', 'chuva'], paleta: 'estrela', corOrbe: 0xa8b8ff, nOrbes: 3, rastro: 'luz', postura: 140, passo: 1.7, corrida: 3, invoca: ['gelido', 'juramentado'], fase2Txt: ['As estrelas caem', 'A Sentinela chama a vigília'] },
  },
  18: {
    id: 18, nome: 'O Salão dos Juramentos Quebrados',
    desc: 'Na entrada da Coroa, o salão onde cada portador jurou guardar a última brasa. Os nomes estão gravados nas colunas, e quase todos foram riscados. O Primeiro Juramentado ainda preside a cerimônia, com sua guarda de honra.',
    dica: 'O Primeiro Juramentado não luta sozinho: dois Juramentados entram com ele. Derrube a guarda primeiro, ou mantenha os três na sua frente.',
    fim: ['O salão está vazio', 'Fase 18 concluída'], vitoria: ['O Primeiro Juramentado caiu', 'O seu nome continua na coluna'],
    visual: {
      fogColor: 0x1e1616, exposure: 1.38, hemi: 1.2, fill: 1.1, moon: 2.6, lightDir: [.2, .95, .2],
      paleta: { lo: [.16, .1, .1], hi: [.01, .006, .008], glow: [.55, .32, .22], cloudD: [.04, .03, .03], cloudL: [.4, .26, .22], moon: [1, .88, .78] },
      luzes: { moon: 0xffd0b8, hemi: [0x6a4a44, 0x18100e], fill: 0xa87a6a },
    },
    nevoa: [.03, .014, .048],
    cenario: {
      mapa: { tipo: 'salao', larg: 10, comp: 44, arena: 12 },
      bioma: { teto: true, chao: 'pedra', barreira: 'ferro', montanhas: [0x140c0c, 0x221616, 0x181010], nevoaCards: 0x4a3434, luzArena: 0xffc8a0,
        props: [['estatua', 10], ['lapide', 8], ['vela', 24], ['osso', 4]] },
      braseiros: 3, nInimigos: 9,
    },
    inimigos: ['juramentado', 'oco', 'escudeiro', 'lanceiro', 'juramentado', 'cavaleiro', 'incendiario', 'oco', 'juramentado'],
    npcs: [
      { id: 'oderic', lines: ['Olhe as colunas. Os nomes riscados são de quem quebrou o juramento.', 'Os Juramentados eram os melhores de nós. Lute como se eles ainda fossem.'] },
      { id: 'hrolf', lines: ['O Primeiro não vem sozinho. Dois da guarda entram com ele.', 'Derrube a guarda primeiro, se conseguir. Se não, mantenha os três na sua frente.'] },
    ],
    abertura: 'Foi aqui que eu jurei, {voc}. Você também. Não lembra?',
    textos: TX({ item: ['o candelabro', 'junto ao candelabro'], objetivo: 'Acenda os candelabros do salão', aceso: 'Candelabro aceso', ultimo: 'O último candelabro arde', eco: 'Um nome se apaga na coluna', abre: ['A grade do altar sobe', 'O Primeiro Juramentado se levanta'], entrar: 'Vá até o altar dos juramentos', paz: 'O salão está em silêncio' }),
    chefe: { id: 'primeiro', nome: 'O Primeiro Juramentado', curto: 'o Primeiro Juramentado', modelo: { armadura: 'steel', trim: 'brass', capa: 'cloak', corCapa: 0x3a1a4a, capaLen: 1.45, tabardo: true, elmo: 'knight', coroa: true, arma: 'greatsword', escala: 1.6, olho: 0xc08aff, ombreira: 1.2 },
      vida: 760, golpes: ['combo', 'golpe', 'investida', 'anel', 'varrida'], paleta: 'violeta', postura: 140, passo: 1.6, corrida: 2.9, guardas: ['juramentado', 'juramentado'], guardasTxt: 'A guarda de honra entra no salão', invoca: ['escudeiro'], fase2Txt: ['Os nomes se apagam', 'O Primeiro chama mais um da guarda'] },
  },
  19: {
    id: 19, nome: 'O Coração da Cinza',
    desc: 'Debaixo da Coroa fica a fornalha de onde saiu a cinza que cobriu o mundo. Ela ainda bate, como um coração. O que vive ali dentro não tem nome, só fome, e começou a ganhar forma.',
    dica: 'A Cinza Viva faz tudo: varre, salta, lança orbes e faz chover fogo. Não fique parado e guarde fôlego para rolar. As poças de brasa queimam.',
    fim: ['O coração parou', 'Fase 19 concluída'], vitoria: ['A Cinza Viva se desfez', 'A fornalha esfria pela primeira vez'],
    visual: {
      fogColor: 0x220a06, exposure: 1.42, hemi: 1.2, fill: 1.1, moon: 2.4, lightDir: [.2, .95, .2],
      paleta: { lo: [.3, .06, .02], hi: [.014, .003, .002], glow: [.9, .25, .04], cloudD: [.07, .015, .01], cloudL: [.6, .14, .04], moon: [1, .6, .4], moonR: .08 },
      luzes: { moon: 0xff9a70, hemi: [0x7a3424, 0x1c0804], fill: 0xb05a3a },
    },
    nevoa: [.032, .016, .05],
    cenario: {
      mapa: { tipo: 'trilha', pontos: [[0, 18], [-3, 11], [3, 4], [-3, -3], [3, -10], [-1.5, -17], [0, -24]], largura: 4.4, arena: 13, subida: -3 },
      bioma: { lado: 'penhasco', chao: 'carvao', barreira: 'ferro', montanhas: [0x1a0604, 0x2a0c08, 0x200806], nevoaCards: 0x5a2014, luzArena: 0xff8050, pedraMat: 'escura',
        props: [['lava', 8], ['pedra', 10], ['osso', 10], ['coluna', 4]] },
      braseiros: 3, nInimigos: 10,
    },
    pocas: { n: 5, cor: [1, .35, .05], dano: 6 },
    inimigos: ['incendiario', 'minerador', 'oco', 'elite', 'incendiario', 'juramentado', '!oco', 'minerador', 'incendiario', 'elite'],
    npcs: [
      { id: 'hrolf', lines: ['Sinta o calor. É daqui que veio tudo.', 'As poças de brasa queimam devagar. Não fique parado em cima delas.'] },
      { id: 'maeve', lines: ['O que vive aqui ainda está aprendendo a ter forma. Ele copia o que já viu: todos os chefes que você venceu.', 'Guarde fôlego para rolar, {voc}. Vai precisar de cada gota.'] },
    ],
    abertura: 'Está ouvindo, {voc}? Isso não é um tambor. É o coração do mundo, batendo errado.',
    textos: TX({ item: ['a fornalha', 'junto à fornalha'], objetivo: 'Acenda as fornalhas da descida', aceso: 'Fornalha acesa', ultimo: 'A última fornalha arde', eco: 'O coração erra uma batida', abre: ['A grade do coração se abre', 'A Cinza Viva ganha forma'], entrar: 'Desça até o coração', paz: 'O coração está em silêncio' }),
    chefe: { id: 'cinzaviva', nome: 'A Cinza Viva', curto: 'a Cinza Viva', modelo: { armadura: 'steelDark', cor: 0x3a1a12, trim: 'rust', capa: 'cloakDark', corCapa: 0x2a0a06, capaLen: 1.5, elmo: 'hollow', chifres: true, espinhos: true, arma: 'greatsword', escala: 1.9, olho: 0xff6a20, asas: 0xff6a20, asasMat: 'steelDark', ombreira: 1.3 },
      vida: 950, ritmo: 1.05, dano: 1.1, golpes: ['varrida', 'golpe', 'anel', 'salto', 'orbes', 'chuva'], paleta: 'fogo', corOrbe: 0xff6a20, nOrbes: 3, postura: 170, passo: 1.6, corrida: 2.8, invoca: ['incendiario', 'elite'], fase2Txt: ['O coração dispara', 'A Cinza Viva chama o fogo'] },
  },
  20: {
    id: 20, nome: 'O Trono da Lua',
    desc: 'No topo da Coroa da Noite, o trono de onde se vê a lua rachada de perto. Quem senta nele é o primeiro rei de Ostraven, que jurou ficar acordado até o fim do mundo e cumpriu. Para a noite acabar, alguém precisa convencer o Rei Colosso a dormir.',
    dica: 'O Rei Colosso é lento e alcança longe. Fique perto das pernas dele, role para trás dele depois de cada golpe e saia dos círculos quando ele saltar ou bater no chão.',
    fim: ['A noite acabou', 'Fase 20 concluída · Fim de Ostraven'], vitoria: ['O Rei Colosso dorme', 'A lua se fecha, e a aurora começa'],
    visual: {
      fogColor: 0x1c1a24, exposure: 1.34, hemi: 1.15, fill: 1.0, moon: 3.6, lightDir: [.15, .9, -.4],
      paleta: { lo: [.14, .12, .2], hi: [.01, .01, .025], glow: [.6, .5, .7], cloudD: [.04, .035, .05], cloudL: [.42, .36, .5], moon: [1, .96, .9], moonR: .17 },
      luzes: { moon: 0xf0e8ff, hemi: [0x6a6080, 0x14121a], fill: 0x9a90b8 },
    },
    nevoa: [.022, .01, .04],
    cenario: {
      mapa: { tipo: 'campo', larg: 12, comp: 46, arena: 15 },
      bioma: { chao: 'pedra', borda: 'muralha', bordaArena: 'muralha', barreira: 'ferro', montanhas: [0x0e0c14, 0x1a1824, 0x14121c], nevoaCards: 0x3a3650, luzArena: 0xf0e0ff, castelo: { x: 0, y: -4, z: -120, s: 1.1 }, gigante: { x: 44, y: -6, z: -80, ry: -.7, s: 1 }, corvos: true,
        props: [['estatua', 10], ['coluna', 8], ['pedra', 6]] },
      braseiros: 3, nInimigos: 10,
    },
    inimigos: ['juramentado', 'cavaleiro', 'lanceiro', 'juramentado', 'incendiario', 'escudeiro', 'juramentado', 'automato', 'cavaleiro', 'elite'],
    npcs: [
      { id: 'oderic', lines: ['Três braseiros para o último portão. Depois disso, só o Rei.', 'Eu sempre quis ver como a noite acaba. Obrigado por me trazer, {voc}.'] },
      { id: 'maeve', lines: ['O Rei é enorme e lento. Fique perto das pernas dele, longe da espada.', 'Quando ele saltar, o círculo mostra onde cai. Quando bater no chão, role através do anel.'] },
    ],
    abertura: 'Chegamos, {voc}. Lá em cima está o primeiro de nós. O último também.',
    textos: TX({ objetivo: 'Acenda os braseiros do último portão', eco: 'A lua desce um pouco mais', abre: ['O último portão se abre', 'O Rei Colosso se levanta do trono'], entrar: 'Suba ao Trono da Lua', paz: 'A noite acabou' }),
    chefe: { id: 'colosso', nome: 'O Rei Colosso', curto: 'o Rei Colosso', modelo: { armadura: 'steel', trim: 'brass', capa: 'cloak', corCapa: 0x6a1410, capaLen: 1.5, tabardo: true, elmo: 'hollow', coroa: true, chifres: true, arma: 'greatsword', escala: 2.6, olho: 0xffe0a0, ombreira: 1.3, aureola: 0xffe2a0 },
      vida: 1300, ritmo: 1.2, dano: 1.15, golpes: ['varrida', 'golpe', 'anel', 'salto', 'chuva', 'varrida'], paleta: 'luz', postura: 220, passo: 1.4, corrida: 2.4, giro: 3.2, invoca: ['juramentado', 'juramentado'], fase2Txt: ['A lua desce', 'O Rei chama os juramentados'] },
  },
};

export const fase = id => criarFase(RECEITAS[id]);
