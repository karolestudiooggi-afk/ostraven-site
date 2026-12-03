// Ato III — O Mar de Cinzas (fases 11 a 15)
import { criarFase } from './fabrica.js';

const TX = (o) => Object.assign({ aceso: 'Braseiro aceso', ultimo: 'O último braseiro arde' }, o);

export const RECEITAS = {
  11: {
    id: 11, nome: 'O Porto Afundado',
    desc: 'Depois da muralha, o mar virou cinza e o porto afundou pela metade. Os navios continuam atracados, inclinados no lodo, e as tripulações continuam a bordo. O Capitão Afogado ainda espera a maré que vai levá-lo para casa.',
    dica: 'Os Arpoadores alcançam longe, mas a lança demora a voltar. O anel do Capitão é de água fria: role através dele quando chegar em você.',
    fim: ['A maré baixou', 'Fase 11 concluída'], vitoria: ['O Capitão afundou', 'Os navios rangem e se calam'],
    visual: {
      fogColor: 0x1a2428, exposure: 1.36, hemi: 1.15, fill: 1.0, moon: 3.0, lightDir: [.35, .85, -.3],
      paleta: { lo: [.08, .13, .15], hi: [.006, .01, .014], glow: [.24, .4, .44], cloudD: [.03, .045, .05], cloudL: [.24, .34, .38], moon: [.85, .95, 1] },
      luzes: { moon: 0xb8dcf0, hemi: [0x4a6a74, 0x10181a], fill: 0x6a8a9a },
    },
    nevoa: [.034, .016, .055],
    cenario: {
      mapa: { tipo: 'trilha', pontos: [[0, 18], [-3.5, 11], [3, 4], [-2.5, -3], [3.5, -10], [-1.5, -17], [0, -24]], largura: 4.4, arena: 12 },
      bioma: { lado: 'agua', agua: -.22, corAgua: 0x16242a, chao: 'terra', montanhas: [0x0a1014, 0x162024, 0x0e161a], barreira: 'madeira', nevoaCards: 0x34444a, luzArena: 0xa8e0ff,
        props: [['barco', 5], ['vela', 24], ['pedra', 8], ['osso', 6], ['coluna', 3]] },
      braseiros: 3, nInimigos: 10,
    },
    inimigos: ['afogado', 'arpoador', '!afogado', 'incendiario', 'afogado', 'escudeiro', '!afogado', 'arpoador', 'oco', 'elite'],
    npcs: [
      { id: 'oderic', lines: ['Os afogados sobem da água rasa. Quando a água borbulhar perto de você, recue.', 'Três lanternas do cais. Acesas, a corrente do porto cai.'] },
      { id: 'hrolf', lines: ['O Capitão briga como marinheiro: combos rápidos e investidas. Espere a segunda espadada e entre.', 'Quando ele bater a espada no convés, vem um anel de água fria. Role através dele.'] },
    ],
    abertura: 'Sente o cheiro de sal, {voc}? O mar morreu, mas ninguém avisou os marinheiros.',
    textos: TX({ item: ['a lanterna do cais', 'junto à lanterna'], objetivo: 'Acenda as lanternas do cais', aceso: 'Lanterna acesa', ultimo: 'A última lanterna arde', eco: 'Um sino de navio responde', abre: ['A corrente do porto cai', 'O Capitão sobe ao convés'], entrar: 'Vá até o convés do Capitão', paz: 'O porto está em silêncio' }),
    chefe: { id: 'capitao', nome: 'O Capitão Afogado', curto: 'o Capitão Afogado', modelo: { armadura: 'leatherDark', cor: 0x2a4a4a, trim: 'brass', capa: 'cloakDark', corCapa: 0x1a3a3e, capaLen: 1.45, elmo: 'hollow', coroa: true, arma: 'sword', escala: 1.6, olho: 0x7affd8, ombreira: 1.2 },
      vida: 700, golpes: ['combo', 'estocada', 'investida', 'anel', 'combo'], paleta: 'frio', passo: 1.7, corrida: 3.1, postura: 120, invoca: ['afogado', 'afogado', 'arpoador'], fase2Txt: ['A maré sobe', 'O Capitão chama a tripulação'] },
  },
  12: {
    id: 12, nome: 'O Deserto de Cinza',
    desc: 'Onde antes ficava o mar, agora é um deserto de cinza fina que range sob os pés. Caravanas inteiras pararam no meio do caminho, e as tendas continuam armadas. O Peregrino de Areia caminha há tanto tempo que esqueceu de onde veio.',
    dica: 'O Peregrino some na areia e reaparece atrás de você: vire assim que ouvir o grito. As colunas de areia sobem dos círculos no chão.',
    fim: ['O vento parou', 'Fase 12 concluída'], vitoria: ['O Peregrino caiu', 'A areia volta a ser só areia'],
    visual: {
      fogColor: 0x3a2a1a, exposure: 1.3, hemi: 1.15, fill: 1.0, moon: 3.4, lightDir: [.55, .7, .3],
      paleta: { lo: [.3, .18, .08], hi: [.02, .014, .012], glow: [.7, .44, .18], cloudD: [.07, .05, .03], cloudL: [.55, .38, .2], moon: [1, .9, .7], moonR: .09 },
      luzes: { moon: 0xffd8a8, hemi: [0x8a6a4a, 0x201610], fill: 0xb08a5a },
    },
    nevoa: [.028, .012, .045],
    cenario: {
      mapa: { tipo: 'campo', larg: 13, comp: 50, arena: 12 },
      bioma: { chao: 'areia', relevo: 1.8, borda: 'rocha', barreira: 'madeira', montanhas: [0x2a1a10, 0x3a2818, 0x2a1c12], nevoaCards: 0x6a5038, luzArena: 0xffc890, corvos: true,
        props: [['tenda', 5], ['pedra', 14], ['osso', 16], ['coluna', 6], ['estatua', 3], ['fogueira', 3]] },
      braseiros: 3, nInimigos: 10,
    },
    inimigos: ['oco', 'sombra', '!oco', 'lanceiro', 'incendiario', 'sombra', '!oco', 'escudeiro', 'lanceiro', 'elite'],
    npcs: [
      { id: 'maeve', lines: ['A cinza esconde os mortos. Quando o chão tremer, recue.', 'As tendas estão vazias. Os donos estão logo ali, debaixo da areia.'] },
      { id: 'oderic', lines: ['O Peregrino some na areia e volta pelas costas. Vire quando ouvir o grito.', 'Ele também salta. O círculo no chão mostra onde ele vai cair.'] },
    ],
    abertura: 'Tudo isso era mar, {voc}. Agora só sobrou o que não sabia nadar.',
    textos: TX({ item: ['a fogueira da caravana', 'na fogueira'], objetivo: 'Acenda as fogueiras da caravana', aceso: 'Fogueira acesa', ultimo: 'A última fogueira arde', eco: 'Um camelo de osso se levanta e cai', abre: ['O portão da caravana se abre', 'O Peregrino para de andar'], entrar: 'Entre no círculo de pedras', paz: 'O deserto está em silêncio' }),
    chefe: { id: 'peregrino', nome: 'O Peregrino de Areia', curto: 'o Peregrino de Areia', modelo: { armadura: 'robe', cor: 0x5e5040, trim: null, capa: 'robe', corCapa: 0x40342a, capaLen: 1.5, elmo: 'hood', capuz: 'robe', arma: 'execaxe', escala: 1.7, olho: 0xffc060 },
      vida: 720, ritmo: 1.05, golpes: ['varrida', 'sumico', 'chuva', 'salto', 'golpe'], paleta: 'areia', passo: 1.5, corrida: 2.8, postura: 130, invoca: ['oco', 'oco', 'sombra'], fase2Txt: ['A tempestade de cinza chega', 'O Peregrino chama a caravana'] },
  },
  13: {
    id: 13, nome: 'O Jardim de Vidro',
    desc: 'Um jardim onde tudo virou vidro: as árvores, as flores, os jardineiros. A lua atravessa os cristais e acende o chão em azul. A Jardineira de Vidro poda quem entra, para que ninguém cresça torto.',
    dica: 'Os Estilhaços são rápidos, mas quebram fácil. A Jardineira some e reaparece longe: corra até ela e não deixe ela lançar os orbes em paz.',
    fim: ['O jardim parou de tilintar', 'Fase 13 concluída'], vitoria: ['A Jardineira se partiu', 'Os cristais ficam opacos'],
    visual: {
      fogColor: 0x14242c, exposure: 1.32, hemi: 1.15, fill: 1.0, moon: 3.2, lightDir: [-.3, .85, .35],
      paleta: { lo: [.06, .16, .2], hi: [.005, .012, .02], glow: [.2, .55, .65], cloudD: [.02, .05, .06], cloudL: [.2, .42, .5], moon: [.8, 1, 1], moonR: .07 },
      luzes: { moon: 0xb0f0ff, hemi: [0x4a7a8a, 0x0e181c], fill: 0x6aa0b0 },
    },
    nevoa: [.028, .012, .045],
    cenario: {
      mapa: { tipo: 'campo', larg: 11, comp: 46, arena: 11.5 },
      bioma: { chao: 'vidro', relevo: .6, borda: 'muro', barreira: 'luz', corBarreira: 0x9ae8ff, montanhas: [0x0a141a, 0x142228, 0x0e1a20], nevoaCards: 0x2a4a54, luzArena: 0xa8f0ff, corCristal: 0x8adcff,
        props: [['cristal', 20], ['arvore', 8], ['estatua', 5], ['pedra', 6], ['coluna', 3]] },
      braseiros: 3, nInimigos: 9,
    },
    inimigos: ['estilhaco', 'oco', 'estilhaco', 'gelido', 'escudeiro', 'estilhaco', 'lanceiro', 'gelido', 'elite'],
    npcs: [
      { id: 'hrolf', lines: ['Tudo aqui quebra. Inclusive eles. Golpe forte nos Estilhaços e acabou.', 'Não encoste nos cristais grandes. Eles cortam.'] },
      { id: 'maeve', lines: ['A Jardineira vê pela luz que passa nos cristais. Os orbes dela perseguem você: corra de lado.', 'Quando ela sumir, procure a marca no chão: ela volta longe de você.'] },
    ],
    abertura: 'Pise devagar, {voc}. Tudo aqui era vivo até a lua olhar demais.',
    textos: TX({ item: ['a lâmpada de vidro', 'junto à lâmpada'], objetivo: 'Acenda as lâmpadas do jardim', aceso: 'Lâmpada acesa', ultimo: 'A última lâmpada arde', eco: 'Um cristal racha ao longe', abre: ['O véu de luz se desfaz', 'A Jardineira larga a tesoura'], entrar: 'Entre na estufa', paz: 'O jardim está em silêncio' }),
    chefe: { id: 'jardineira', nome: 'A Jardineira de Vidro', curto: 'a Jardineira de Vidro', modelo: { armadura: 'porcelain', cor: 0x8ab8c0, trim: 'brass', capa: 'robe', corCapa: 0x3a5a62, capaLen: 1.4, elmo: 'veiled', veu: 'glass', arma: 'sword', escala: 1.55, olho: 0x8ae8ff, asas: 0x8ae8ff, asasMat: 'glass' },
      vida: 640, ritmo: .9, golpes: ['combo', 'orbes', 'teleporte', 'chuva', 'combo'], paleta: 'vidro', corOrbe: 0x8ae8ff, nOrbes: 4, postura: 100, passo: 1.8, corrida: 3, invoca: ['estilhaco', 'estilhaco'], fase2Txt: ['Os cristais cantam', 'A Jardineira chama os estilhaços'] },
  },
  14: {
    id: 14, nome: 'A Biblioteca Queimada',
    desc: 'Aqui guardavam o texto de todos os juramentos já feitos, até alguém atear fogo. As estantes continuam queimando sem virar cinza, e os copistas continuam copiando o que o fogo apaga. No fundo da sala, o Escriba reescreve o seu nome.',
    dica: 'Os Copistas atiram brasas de longe: corra até eles. O Escriba lança cinco orbes de uma vez; quando ele sumir, olhe para a borda da sala.',
    fim: ['As páginas pararam de virar', 'Fase 14 concluída'], vitoria: ['O Escriba caiu', 'O fogo das estantes enfim se apaga'],
    visual: {
      fogColor: 0x24140c, exposure: 1.4, hemi: 1.2, fill: 1.1, moon: 2.4, lightDir: [.2, .95, .2],
      paleta: { lo: [.2, .1, .04], hi: [.01, .006, .004], glow: [.6, .3, .08], cloudD: [.05, .03, .015], cloudL: [.45, .24, .08], moon: [1, .82, .55] },
      luzes: { moon: 0xffc890, hemi: [0x7a5034, 0x1a0e08], fill: 0xa87048 },
    },
    nevoa: [.032, .016, .05],
    cenario: {
      mapa: { tipo: 'salao', larg: 10, comp: 44, arena: 11 },
      bioma: { teto: true, chao: 'pedra', paredeMat: 'madeira', barreira: 'madeira', montanhas: [0x140a06, 0x22140c, 0x180e08], nevoaCards: 0x4a3020, luzArena: 0xffb070,
        props: [['estante', 12], ['vela', 30], ['fogueira', 3], ['osso', 4]] },
      braseiros: 3, nInimigos: 9,
    },
    inimigos: ['copista', 'oco', 'copista', 'escudeiro', '!oco', 'copista', 'sombra', 'copista', 'elite'],
    npcs: [
      { id: 'oderic', lines: ['Eu estudei aqui, quando ainda tinha teto. Os Copistas atiram de longe: corra até eles.', 'Três candelabros. Acesos, as portas do arquivo se abrem.'] },
      { id: 'maeve', lines: ['O Escriba escreve o seu nome e risca. Não deixe ele terminar a frase.', 'Ele some e volta na borda da sala. Os orbes vêm logo depois.'] },
    ],
    abertura: 'Cuidado com o que você lê aqui, {voc}. Algumas páginas leem de volta.',
    textos: TX({ item: ['o candelabro', 'junto ao candelabro'], objetivo: 'Acenda os candelabros da biblioteca', aceso: 'Candelabro aceso', ultimo: 'O último candelabro arde', eco: 'Uma página vira sozinha', abre: ['As portas do arquivo se abrem', 'O Escriba larga a pena'], entrar: 'Entre no arquivo', paz: 'A biblioteca está em silêncio' }),
    chefe: { id: 'escriba', nome: 'O Escriba', curto: 'o Escriba', modelo: { tipo: 'bispo', olho: 0xffb040, casula: 0x5a1a10, escala: 1.6, arma: 'seerstaff' },
      vida: 660, golpes: ['orbes', 'teleporte', 'chuva', 'varrida', 'orbes'], paleta: 'fogo', corOrbe: 0xffa040, nOrbes: 5, invoca: ['copista', 'copista'], fase2Txt: ['As estantes desabam', 'O Escriba chama os copistas'] },
  },
  15: {
    id: 15, nome: 'A Torre do Relógio',
    desc: 'No meio do Mar de Cinzas, uma torre ainda marca as horas, e é ela que decide quando a noite acaba. Os ponteiros pararam um minuto antes da aurora. No topo, o Relojoeiro mantém o tempo preso com as próprias mãos.',
    dica: 'O Relojoeiro salta e cai como um peso de relógio: saia do círculo dourado. Os Autômatos aguentam muito golpe; use o golpe forte para quebrar a postura.',
    fim: ['Os ponteiros voltaram a andar', 'Fase 15 concluída · Fim do Ato III'], vitoria: ['O Relojoeiro caiu', 'O tempo volta a correr'],
    visual: {
      fogColor: 0x221a2a, exposure: 1.34, hemi: 1.1, fill: 1.0, moon: 3.2, lightDir: [.3, .85, .45],
      paleta: { lo: [.16, .1, .16], hi: [.012, .008, .022], glow: [.6, .4, .3], cloudD: [.05, .035, .05], cloudL: [.45, .32, .4], moon: [1, .92, .78], moonR: .11 },
      luzes: { moon: 0xffe0c0, hemi: [0x6a5a74, 0x18121c], fill: 0x9a8aa8 },
    },
    nevoa: [.026, .012, .045],
    cenario: {
      mapa: { tipo: 'trilha', pontos: [[0, 18], [5, 12], [-4, 6], [5, 0], [-4, -6], [4, -12], [0, -20]], largura: 4.2, arena: 12, subida: 7 },
      bioma: { lado: 'penhasco', chao: 'pedra', barreira: 'luz', corBarreira: 0xffd890, montanhas: [0x120c16, 0x1e1824, 0x16101a], nevoaCards: 0x4a3a54, luzArena: 0xffe0b0, castelo: { x: 30, y: -10, z: -90, s: .7 },
        props: [['engrenagem', 10], ['coluna', 6], ['pedra', 6], ['sino', 2]] },
      braseiros: 3, nInimigos: 10,
    },
    inimigos: ['automato', 'oco', 'lanceiro', 'automato', 'incendiario', 'escudeiro', 'automato', 'lanceiro', 'oco', 'elite'],
    npcs: [
      { id: 'hrolf', lines: ['Os Autômatos não sentem dor. Golpe forte até a postura quebrar, depois ataque.', 'A trilha sobe em zigue-zague. Lute no meio do caminho: a queda é longa.'] },
      { id: 'oderic', lines: ['Se o Relojoeiro cair, a aurora chega. Nunca vi uma aurora, {voc}.', 'Ele salta como um peso de relógio. O círculo dourado mostra onde cai.'] },
    ],
    abertura: 'Escute, {voc}: a torre faz tique, mas nunca faz taque.',
    textos: TX({ item: ['o farol da torre', 'junto ao farol'], objetivo: 'Acenda os faróis da torre', aceso: 'Farol aceso', ultimo: 'O último farol arde', eco: 'Um ponteiro avança um segundo', abre: ['O véu do tempo se desfaz', 'O Relojoeiro solta os ponteiros'], entrar: 'Suba até o mostrador', paz: 'A torre está em silêncio' }),
    chefe: { id: 'relojoeiro', nome: 'O Relojoeiro', curto: 'o Relojoeiro', modelo: { armadura: 'brass', trim: 'steelDark', capa: 'cloakDark', corCapa: 0x2a1a34, capaLen: 1.4, tabardo: true, elmo: 'knight', arma: 'greatsword', escala: 1.7, olho: 0xffd070, asas: 0xffd070, asasMat: 'steelDark', aureola: 0xffe2a0 },
      vida: 800, golpes: ['varrida', 'combo', 'salto', 'anel', 'chuva'], paleta: 'luz', postura: 150, passo: 1.6, corrida: 2.8, invoca: ['automato', 'automato'], fase2Txt: ['Os sinos da torre tocam', 'O Relojoeiro chama os autômatos'] },
  },
};

export const fase = id => criarFase(RECEITAS[id]);
