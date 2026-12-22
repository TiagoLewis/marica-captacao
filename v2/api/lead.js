// Captacao GM Marica V2 (organico): grava nome + WhatsApp na planilha
// "Leads Captação — Instituto Souto (ManyChat)", abas "Todos os leads" e "Maricá".
// O Apps Script escolhe a aba pelo texto exato de "utm", por isso a marca ORGÂNICO vai em "pagina".
const PLANILHA = process.env.PLANILHA_URL ||
  'https://script.google.com/macros/s/AKfycbw6hl659vEWmGqq7zeuP-DQ5uNbJPmBi0viyDAxnyEnPH5dRv-f5wqfjsdawnF5hvR52w/exec';
const UTM = 'MARICÁ CAPTAÇÃO';
const PAGINA = 'ORGÂNICO · https://marica-captacao-v2.vercel.app';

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
  const pagina = PAGINA + (src && src !== 'organico' ? ' (' + src + ')' : '');
  try {
    const r = await fetch(PLANILHA, { method: 'POST', body: new URLSearchParams({ nome, whatsapp, utm: UTM, pagina }), signal: AbortSignal.timeout(20000) });
    const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch (e) {}
    if (!r.ok || !j.ok) throw new Error('planilha http ' + r.status + ' ' + t.slice(0, 200));
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('lead nao gravado:', e.message);
    return res.status(502).json({ ok: false, erro: 'planilha' });
  }
};
