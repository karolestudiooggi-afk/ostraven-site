// API mínima do site Ostraven — lista de desejos e registro de conclusões das fases da demonstração.
// Usa as variáveis PGHOST, PGUSER, PGPASSWORD, PGDATABASE (lidas automaticamente pelo driver pg).
const http = require('node:http');
const { Pool } = require('pg');

const pool = new Pool({ max: 5 });
const PORT = Number(process.env.PORT || 3000);
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
const PLATAFORMAS = new Set(['PC', 'PlayStation 5', 'Xbox Series X|S']);
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;

// limite simples por IP: 8 envios a cada 10 minutos
const hits = new Map();
function limited(ip) {
  const now = Date.now(), win = 10 * 60 * 1000;
  const arr = (hits.get(ip) || []).filter(t => now - t < win);
  arr.push(now); hits.set(ip, arr);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some(t => now - t < win)) hits.delete(k);
  return arr.length > 8;
}

function send(res, code, body, type = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}
function readJson(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', c => { data += c; if (data.length > 4096) { reject(new Error('grande')); req.destroy(); } });
    req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch { reject(new Error('json')); } });
    req.on('error', reject);
  });
}
// Cria/atualiza as tabelas na subida (idempotente): volumes antigos ganham a tabela nova sem perder dados.
async function ensureSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS fase_conclusoes (
      id          bigserial PRIMARY KEY,
      fase        smallint    NOT NULL CHECK (fase BETWEEN 1 AND 99),
      tempo_seg   integer     NOT NULL CHECK (tempo_seg BETWEEN 10 AND 86400),
      mortes      integer     NOT NULL CHECK (mortes BETWEEN 0 AND 9999),
      assistido   boolean     NOT NULL DEFAULT false,
      criado_em   timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS fase_conclusoes_fase_tempo ON fase_conclusoes (fase, tempo_seg);`);
  // bancos antigos aceitavam só as fases 1 a 9: o limite agora vai até 99
  await pool.query(`ALTER TABLE fase_conclusoes DROP CONSTRAINT IF EXISTS fase_conclusoes_fase_check;
    ALTER TABLE fase_conclusoes ADD CONSTRAINT fase_conclusoes_fase_check CHECK (fase BETWEEN 1 AND 99);`);
  // traz as conclusões antigas da Fase 1 uma única vez
  const old = await pool.query(`SELECT to_regclass('public.fase1_conclusoes') IS NOT NULL AS tem`);
  if (old.rows[0].tem) {
    await pool.query(`INSERT INTO fase_conclusoes (fase, tempo_seg, mortes, criado_em)
      SELECT 1, tempo_seg, mortes, criado_em FROM fase1_conclusoes
      WHERE NOT EXISTS (SELECT 1 FROM fase_conclusoes WHERE fase = 1)`);
  }
}
async function registrarFase(res, fase, b) {
  const tempo = Math.round(Number(b.tempo_seg)), mortes = Math.round(Number(b.mortes)), assistido = b.assistido === true;
  if (!(Number.isInteger(fase) && fase >= 1 && fase <= 99 && tempo >= 10 && tempo <= 86400 && mortes >= 0 && mortes <= 9999)) return send(res, 400, { ok: false });
  await pool.query('INSERT INTO fase_conclusoes (fase, tempo_seg, mortes, assistido) VALUES ($1, $2, $3, $4)', [fase, tempo, mortes, assistido]);
  const r = await pool.query('SELECT count(*)::int AS total, count(*) FILTER (WHERE tempo_seg < $2)::int AS melhores FROM fase_conclusoes WHERE fase = $1', [fase, tempo]);
  return send(res, 200, { ok: true, total: r.rows[0].total, posicao: r.rows[0].melhores + 1 });
}
const csvCell = v => { let s = String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const ip = String(req.headers['x-real-ip'] || req.socket.remoteAddress || '');
  try {
    if (req.method === 'GET' && url.pathname === '/api/health') {
      await pool.query('SELECT 1'); return send(res, 200, { ok: true });
    }
    if (req.method === 'POST' && url.pathname === '/api/wishlist') {
      if (limited(ip)) return send(res, 429, { ok: false, erro: 'Muitas tentativas. Tente de novo em alguns minutos.' });
      const b = await readJson(req);
      const email = String(b.email || '').trim().toLowerCase();
      const plataforma = PLATAFORMAS.has(b.plataforma) ? b.plataforma : 'PC';
      if (!EMAIL_RE.test(email)) return send(res, 400, { ok: false, erro: 'E-mail inválido.' });
      const r = await pool.query(
        'INSERT INTO lista_desejos (email, plataforma) VALUES ($1, $2) ON CONFLICT (lower(email)) DO NOTHING RETURNING id',
        [email, plataforma]);
      return send(res, 200, { ok: true, novo: r.rowCount === 1 });
    }
    if (req.method === 'POST' && (url.pathname === '/api/fase' || url.pathname === '/api/fase1')) {
      if (limited(ip)) return send(res, 429, { ok: false });
      const b = await readJson(req);
      return registrarFase(res, url.pathname === '/api/fase1' ? 1 : Number(b.fase), b);
    }
    if (req.method === 'GET' && url.pathname === '/api/admin/lista.csv') {
      if (!ADMIN_TOKEN || url.searchParams.get('token') !== ADMIN_TOKEN) return send(res, 404, { ok: false });
      const r = await pool.query('SELECT email, plataforma, criado_em FROM lista_desejos ORDER BY criado_em');
      const csv = 'email,plataforma,criado_em\n' + r.rows.map(x => [x.email, x.plataforma, x.criado_em.toISOString()].map(csvCell).join(',')).join('\n');
      return send(res, 200, csv, 'text/csv; charset=utf-8');
    }
    send(res, 404, { ok: false });
  } catch (e) {
    if (e.message === 'json' || e.message === 'grande') return send(res, 400, { ok: false, erro: 'Requisição inválida.' });
    console.error(e); send(res, 500, { ok: false, erro: 'Erro no servidor.' });
  }
});
// o Postgres pode demorar alguns segundos para aceitar conexões na primeira subida
(async function iniciar(tentativa = 1) {
  try { await ensureSchema(); }
  catch (e) { if (tentativa < 20) { console.log('Aguardando o banco…', e.code || e.message); return setTimeout(() => iniciar(tentativa + 1), 3000); } console.error(e); }
  server.listen(PORT, () => console.log('API Ostraven na porta', PORT));
})();
process.on('SIGTERM', () => server.close(() => pool.end().then(() => process.exit(0))));
