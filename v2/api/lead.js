// Captacao GM Marica V2 (organico): repassa o lead para o /api/lead do projeto links
// (ManyChat + planilha), marcando a origem como ORGÂNICO.
const DESTINO = 'https://links.institutosouto.com.br/api/lead';
// a coluna "Página" da planilha vem do Referer; /organico identifica o lead organico
const PAGINA = 'https://marica-captacao.institutosouto.com.br/organico';

function telefone(v) {
  let d = String(v || '').replace(/\D/g, '');
  if (d.length === 13 && d.startsWith('55')) d = d.slice(2);
  return /^[1-9]{2}9\d{8}$/.test(d) ? '+55' + d : null;
}
const limpa = (v, n) => String(v || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false, erro: 'metodo' });
  let b = req.body || {};
  if (typeof b === 'string') { try { b = JSON.parse(b || '{}'); } catch (e) { b = {}; } }
  if (b.site) return res.status(200).json({ ok: true }); // honeypot anti-robo
  const whatsapp = telefone(b.telefone), nome = limpa(b.nome, 60);
  if (!whatsapp || nome.replace(/[^A-Za-zÀ-ÿ]/g, '').length < 2) return res.status(400).json({ ok: false, erro: 'dados' });
  const src = limpa(b.utm_source, 40);
  const dados = { nome, telefone: whatsapp.slice(3), concurso: 'marica', site: '',
    utm_source: src && src.toLowerCase() !== 'organico' ? 'ORGÂNICO - ' + src : 'ORGÂNICO' };
  for (const k of ['utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) { const v = limpa(b[k], 80); if (v) dados[k] = v; }
  try {
    const r = await fetch(DESTINO, { method: 'POST', headers: { 'Content-Type': 'application/json', Referer: PAGINA }, body: JSON.stringify(dados), signal: AbortSignal.timeout(25000) });
    const t = (await r.text()).slice(0, 200);
    console.log('lead repassado: http', r.status, t);
    return res.status(r.ok ? 200 : 502).json({ ok: r.ok });
  } catch (e) {
    console.error('lead nao gravado:', e.message);
    return res.status(502).json({ ok: false, erro: 'envio' });
  }
};
