// Fluxo do jogo: telas de início, pausa e fim, seleção de fase, modo assistido e painel de teclas.
import { G, $, pref } from './estado.js';
import { SFX, initAudio, music, resumeAudio, setSound, soundOn, suspendAudio } from './audio.js';
import { hooks, lockPointer } from './entrada.js';
import { showBanner } from './efeitos.js';
import { FASES } from './fases/lista.js';

export const fmt = s => { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const bestKey = id => `f${id}-best`;
export function irPara(id) { history.replaceState(null, '', location.pathname + location.search.replace(/[?&]fase=\d/, '') + '#fase-' + id); location.reload(); }

function setAssist(v) {
  G.assist = v; pref.set('assistido', v);
  document.querySelectorAll('.assist-btn').forEach(b => { b.setAttribute('aria-pressed', String(v)); b.querySelector('b').textContent = v ? 'ligado' : 'desligado'; });
  const pl = G.pl; if (pl) { const m = v ? 5 : 3; pl.flasks = Math.max(0, Math.min(m, pl.flasks + (m - pl.maxFlasks))); pl.maxFlasks = m; }
}
export function setHelp(v) { pref.set('ajuda', v); $('#ajuda').classList.toggle('on', v); }

export function setupScreens(info) {
  const f = G.fase;
  document.title = `Ostraven — ${info.titulo}: ${info.nome}`;
  $('#st-fase').textContent = info.titulo; $('#st-nome').textContent = info.nome; $('#st-desc').textContent = f.desc;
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
  $('#go').addEventListener('click', startGame);
  $('#resume').addEventListener('click', resume);
  $('#pause-btn').addEventListener('click', pause);
  $('#snd').addEventListener('click', () => { setSound(!soundOn); $('#snd').textContent = 'Som: ' + (soundOn ? 'ligado' : 'desligado'); });
  $('#help-btn').addEventListener('click', () => setHelp(!$('#ajuda').classList.contains('on')));
  const restart = () => location.reload();
  $('#restart').addEventListener('click', restart); $('#again').addEventListener('click', restart);
  $('#next').addEventListener('click', () => irPara(info.id + 1));
  hooks.pause = pause; hooks.resume = resume; hooks.help = () => setHelp(!$('#ajuda').classList.contains('on'));
}

export function startGame() {
  if (G.game !== 'menu') return;
  initAudio();
  $('#start').hidden = true; $('#hud').classList.add('on'); document.documentElement.classList.add('playing');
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
  void info;
}
