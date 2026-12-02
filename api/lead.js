// Vercel Function: recibe las solicitudes del formulario y las manda por correo con Resend.
// Variables de entorno en Vercel:
//   RESEND_API_KEY  clave de Resend (sin ella, GET responde configured:false y la web usa WhatsApp)
//   LEAD_TO         destino (por defecto info@snsolutions.es)
//   LEAD_FROM       remitente verificado en Resend (por defecto "Web SN Solutions <web@snsolutions.es>")

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FIELDS = [
  ['servicio_texto', 'Servicio'], ['nombre', 'Nombre'], ['telefono', 'Teléfono'], ['email', 'Email'],
  ['zona', 'Zona'], ['renta', 'Renta mensual'], ['empresa', 'Empresa'], ['tipo_empresa', 'Tipo de inmueble'],
  ['tipo_reforma', 'Tipo de reforma'], ['metros', 'Metros'], ['mensaje', 'Mensaje'], ['pagina', 'Enviado desde'],
];

module.exports = async function handler(req, res) {
  const key = process.env.RESEND_API_KEY;
  if (req.method === 'GET') return res.status(200).json({ configured: Boolean(key) });
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  if (!key) return res.status(503).json({ ok: false, error: 'not_configured' });

  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  if (b.web) return res.status(200).json({ ok: true }); // trampa para bots
  const phoneDigits = String(b.telefono || '').replace(/\D/g, '');
  if (!b.nombre || phoneDigits.length < 9 || !b.privacidad) return res.status(400).json({ ok: false, error: 'invalid' });

  const rows = FIELDS.filter(([k]) => b[k]).map(([k, l]) =>
    `<tr><td style="padding:6px 12px 6px 0;color:#6E6D69;vertical-align:top">${l}</td><td style="padding:6px 0">${esc(b[k]).slice(0, 2000).replace(/\n/g, '<br>')}</td></tr>`).join('');
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#134F7B"><h2 style="font-weight:500">Nueva solicitud desde la web</h2><table>${rows}</table></div>`;

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.LEAD_FROM || 'Web SN Solutions <web@snsolutions.es>',
      to: [process.env.LEAD_TO || 'info@snsolutions.es'],
      reply_to: b.email && /^\S+@\S+\.\S+$/.test(b.email) ? b.email : undefined,
      subject: `Web · ${b.servicio_texto || 'Solicitud'} · ${String(b.nombre).slice(0, 60)}`,
      html,
    }),
  });
  if (!r.ok) return res.status(502).json({ ok: false });
  return res.status(200).json({ ok: true });
}
