// Interface do site: menu do celular, revelação dos cartões e formulário da lista de desejos.

const mb = document.querySelector('.menu-btn'), links = document.getElementById('links');
mb.addEventListener('click', () => { const o = links.classList.toggle('open'); mb.setAttribute('aria-expanded', o); });
links.addEventListener('click', e => { if (e.target.closest('a')) { links.classList.remove('open'); mb.setAttribute('aria-expanded', false); } });

const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); }), { threshold: .18 });
document.querySelectorAll('.card').forEach(c => io.observe(c));

const form = document.getElementById('wish'), msg = document.getElementById('wish-msg');
form.addEventListener('submit', async e => {
  e.preventDefault();
  const em = form.email.value.trim(), btn = form.querySelector('button');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { msg.textContent = 'Confira o e-mail — parece que falta alguma coisa.'; form.email.focus(); return; }
  btn.disabled = true; msg.textContent = 'Enviando…';
  try {
    const r = await fetch('/api/wishlist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: em, plataforma: form.plat.value }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.ok) { msg.textContent = j.novo ? 'Pronto: você está na vigília. Fique de olho no seu e-mail.' : 'Esse e-mail já estava na lista. Obrigado por voltar.'; form.reset(); }
    else if (r.status === 404 || r.status === 405) msg.textContent = 'Nesta prévia o formulário não está ligado ao servidor. No site publicado ele salva normalmente.';
    else msg.textContent = j.erro || 'Não deu para salvar agora. Tente de novo em instantes.';
  } catch (err) { msg.textContent = 'Sem conexão com o servidor. Tente de novo em instantes.'; }
  btn.disabled = false;
});
