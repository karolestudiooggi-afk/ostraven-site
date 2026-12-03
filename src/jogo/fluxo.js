// Fluxo do jogo: telas de início, pausa e fim, seleção de fase, modo assistido e painel de teclas.
import { G, $, pref } from './estado.js';
import { SFX, initAudio, music, resumeAudio, setSound, soundOn, suspendAudio } from './audio.js';
import { hooks, lockPointer } from './entrada.js';
import { showBanner } from './efeitos.js';
import { FASES } from './fases/lista.js';
import { HEROIS, ORDEM } from './herois.js';
import { trocarHeroi } from './jogadora.js';
import { refazerNPCs } from './fases/comum.js';

export const fmt = s => { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const bestKey = id => `f${id}-best`;
export function irPara(id) { history.replaceState(null, '', location.pathname + location.search.replace(/[?&]fase=\d/, '') + '#fase-' + id); location.reload(); }

function setAssist(v) {
  G.assist = v; pref.set('assistido', v);
  document.querySelectorAll('.assist-btn').forEach(b => { b.setAttribute('aria-pressed', String(v)); b.querySelector('b').textContent = v ? 'ligado' : 'desligado'; });
  const pl = G.pl; if (pl && G.heroi) { const m = G.heroi.flasks + (v ? 2 : 0); pl.flasks = Math.max(0, Math.min(m, pl.flasks + (m - pl.maxFlasks))); pl.maxFlasks = m; }
}
export function setBrilho(v) {
  v = Math.round(Math.min(1.8, Math.max(.7, v)) * 20) / 20; pref.set('brilho', v); if (G.setBrilho) G.setBrilho(v);
  document.querySelectorAll('.brilho-in').forEach(i => { i.value = v; }); document.querySelectorAll('.brilho-val').forEach(o => { o.textContent = Math.round(v * 100) + '%'; });
}
export function setHelp(v) { pref.set('ajuda', v); $('#ajuda').classList.toggle('on', v); }

// ---------- escolha do portador ----------
function renderFicha() {
  const h = G.heroi;
  $('#f-nome').textContent = h.nome; $('#f-tit').textContent = h.titulo; $('#f-dif').textContent = h.dificuldade;
  $('#f-frase').textContent = h.frase; $('#f-arma').textContent = h.arma; $('#f-estilo').textContent = h.estilo;
  const dl = $('#f-attr'); dl.replaceChildren();
  for (const [k, v] of h.atributos) {
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.setAttribute('aria-label', `${k}: ${v} de 5`);
    for (let i = 1; i <= 5; i++) { const b = document.createElement('i'); if (i <= v) b.className = 'on'; dd.append(b); }
    dl.append(dt, dd);
  }
  const ul = $('#f-golpes'); ul.replaceChildren();
  for (const [k, v] of h.golpes) { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = k + '.'; li.append(b, document.createTextNode(' ' + v)); ul.append(li); }
  document.querySelectorAll('.heroi').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === h.id)));
  $('#hero-tag').textContent = `${h.curto} · ${h.titulo}`;
}
export function escolherHeroi(id) {
  if (!HEROIS[id] || (G.heroi && G.heroi.id === id)) return;
  trocarHeroi(id); pref.set('heroi', id); refazerNPCs(); renderFicha(); SFX.tick();
}
function setupHerois() {
  const box = $('#herois'); box.replaceChildren();
  for (const id of ORDEM) {
    const h = HEROIS[id], b = document.createElement('button'); b.type = 'button'; b.className = 'heroi'; b.dataset.id = id;
    b.innerHTML = '<span class="n"></span><span class="t"></span>'; b.querySelector('.n').textContent = h.curto; b.querySelector('.t').textContent = h.titulo;
    b.addEventListener('click', () => escolherHeroi(id)); box.append(b);
  }
  addEventListener('keydown', e => {
    if (G.game !== 'menu' || $('#start').hidden) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const i = ORDEM.indexOf(G.heroi.id), n = ORDEM.length;
    escolherHeroi(ORDEM[(i + (e.key === 'ArrowRight' ? 1 : n - 1)) % n]); e.preventDefault();
  });
  renderFicha();
}

export function setupScreens(info) {
  setupHerois();
  const f = G.fase;
  document.title = `Ostraven — ${info.titulo}: ${info.nome}`;
  $('#st-fase').textContent = info.titulo; $('#st-nome').textContent = info.nome; $('#st-desc').textContent = `${info.nome}. ${f.desc}`;
  $('#st-dica').textContent = f.dica || '';
  // lista de fases (todas liberadas)
  const list = $('#fases'); list.replaceChildren();
  for (const x of FASES) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'fase' + (x.id === info.id ? ' cur' : '');
    const best = pref.get(bestKey(x.id), null);
    b.innerHTML = `<span class="n">${x.titulo}</span><span class="t"></span><span class="r"></span>`;
    b.querySelector('.t').textContent = x.nome; b.querySelector('.r').textContent = best ? `melhor tempo ${fmt(best)}` : x.resumo;
    if (x.id === info.id) b.setAttribute('aria-current', 'true');
    b.addEventListener('click', () => { if (x.id === info.id) startGame(); else irPara(x.id); });
    list.append(b);
  }
  // pausa: atalhos para as fases
  const pf = $('#p-fases'); pf.replaceChildren();
  for (const x of FASES) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ghost sm'; b.textContent = x.titulo; if (x.id === info.id) b.disabled = true; b.addEventListener('click', () => irPara(x.id)); pf.append(b); }
  document.querySelectorAll('.assist-btn').forEach(b => b.addEventListener('click', () => setAssist(!G.assist)));
  setAssist(!!pref.get('assistido', false));
  setHelp(!!pref.get('ajuda', true));
  document.querySelectorAll('.brilho-in').forEach(i => i.addEventListener('input', () => setBrilho(+i.value)));
  setBrilho(pref.get('brilho', 1));
  $('#go').addEventListener('click', startGame);
  $('#resume').addEventListener('click', resume);
  $('#pause-btn').addEventListener('click', pause);
  $('#snd').addEventListener('click', () => { setSound(!soundOn); $('#snd').textContent = 'Som: ' + (soundOn ? 'ligado' : 'desligado'); });
  $('#help-btn').addEventListener('click', () => setHelp(!$('#ajuda').classList.contains('on')));
  const restart = () => location.reload();
  $('#restart').addEventListener('click', restart); $('#again').addEventListener('click', restart);
  $('#next').addEventListener('click', () => irPara(info.id + 1));
  hooks.pause = pause; hooks.resume = resume; hooks.help = () => setHelp(!$('#ajuda').classList.contains('on'));
  // controle nas telas: A/Menu confirma, LB/RB ou direcional troca o portador, Y modo assistido, B volta
  hooks.menu = a => {
    if (G.game === 'menu' && !$('#start').hidden) {
      if (a === 'ok' || a === 'start') startGame();
      else if (a === 'left' || a === 'right') { const i = ORDEM.indexOf(G.heroi.id), n = ORDEM.length; escolherHeroi(ORDEM[(i + (a === 'right' ? 1 : n - 1)) % n]); }
      else if (a === 'assist') setAssist(!G.assist);
      else if (a === 'lt' || a === 'rt') setBrilho(pref.get('brilho', 1) + (a === 'rt' ? .1 : -.1));
    } else if (G.game === 'pause') {
      if (a === 'ok' || a === 'start' || a === 'back') resume();
      else if (a === 'left' || a === 'right' || a === 'lt' || a === 'rt') setBrilho(pref.get('brilho', 1) + (a === 'right' || a === 'rt' ? .1 : -.1));
      else if (a === 'assist') setAssist(!G.assist);
      else if (a === 'help') setHelp(!$('#ajuda').classList.contains('on'));
    } else if (G.game === 'end') {
      if (a === 'ok' || a === 'start') { const nx = $('#next'); if (!nx.hidden) nx.click(); else location.reload(); }
      else if (a === 'assist') location.reload();
    }
  };
}

export function startGame() {
  if (G.game !== 'menu') return;
  initAudio();
  $('#start').hidden = true; $('#hud').classList.add('on'); document.documentElement.classList.add('playing');
  if (G.onStart) G.onStart();
  G.game = 'play'; G.tStart = G.now; G.introCam = 2.6;
  lockPointer();
  if (G.fase.intro) G.fase.intro();
}
export function pause() {
  if (G.game !== 'play') return; G.game = 'pause'; $('#pause').hidden = false; suspendAudio();
  if (document.pointerLockElement) document.exitPointerLock(); $('#resume').focus();
}
export function resume() { if (G.game !== 'pause') return; $('#pause').hidden = true; G.game = 'play'; resumeAudio(); lockPointer(); }

export function vitoria() {
  const f = G.fase; G.tEnd = G.now; G.slowT = 2.6; SFX.win(); showBanner(f.vitoria[0], f.vitoria[1], false, 4);
  $('#boss').classList.remove('on'); music(false);
  setTimeout(showEnd, 5200);
}

async function showEnd() {
  const f = G.fase, pl = G.pl, info = FASES.find(x => x.id === f.id);
  G.game = 'end'; if (document.pointerLockElement) document.exitPointerLock();
  const secs = G.tEnd - G.tStart, ultima = f.id === FASES[FASES.length - 1].id;
  $('#e-h1').textContent = f.fim[0]; $('#e-h2').textContent = f.fim[1];
  $('#e-time').textContent = fmt(secs); $('#e-deaths').textContent = pl.deaths; $('#e-kills').textContent = pl.kills;
  $('#e-msg').textContent = ultima ? 'Você chegou ao fim da demonstração de Ostraven. A vigília continua no jogo completo — entre na lista para saber quando ele abrir.' : `A estrada segue: ${FASES.find(x => x.id === f.id + 1).nome}.`;
  const nx = $('#next'); nx.hidden = ultima; if (!ultima) nx.textContent = `Próxima fase`;
  const best = pref.get(bestKey(f.id), null);
  if (!best || secs < best) pref.set(bestKey(f.id), Math.round(secs));
  const rk = $('#e-rank'); rk.textContent = best && best < secs ? `Seu melhor tempo nesta fase: ${fmt(best)}.` : 'Seu melhor tempo nesta fase.';
  if (G.assist) rk.textContent += ' (modo assistido)';
  $('#end').hidden = false; $('#hud').classList.remove('on'); document.documentElement.classList.remove('playing');
  (ultima ? $('#wish-end') : nx).focus();
  try {
    const r = await fetch('/api/fase', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fase: f.id, tempo_seg: Math.round(secs), mortes: pl.deaths, assistido: G.assist }) });
    const j = await r.json(); if (r.ok && j.ok) rk.textContent += ` Entre ${j.total} vigílias concluídas nesta fase, a sua foi a ${j.posicao}ª mais rápida.`;
  } catch (e) { }
}
