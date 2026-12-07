// Función de Vercel: trae las fallas del formulario "recorridos nocturnos" de KoboToolbox.
// Variables de entorno (Vercel → Settings → Environment Variables):
//   KOBO_TOKEN           Token de API de Kobo (Kobo → Configuración de la cuenta → Seguridad → API key)
//   KOBO_ASSET           UID del formulario (ajikd7XddUvZ6ukiWqyLdn)
//   FIREBASE_PROJECT_ID  ID del proyecto de Firebase (para validar que quien llama inició sesión en la app)
//   KOBO_SERVER          Opcional. Por defecto https://kf.kobotoolbox.org
import { createRemoteJWKSet, jwtVerify } from 'jose';

const JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
const limpio = s => String(s || '').replace(/\s+/g, ' ').trim();

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const { KOBO_TOKEN, KOBO_ASSET, FIREBASE_PROJECT_ID } = process.env;
  const SERVER = process.env.KOBO_SERVER || 'https://kf.kobotoolbox.org';
  if (!KOBO_TOKEN || !KOBO_ASSET || !FIREBASE_PROJECT_ID) return res.status(500).json({ error: 'Faltan variables de entorno en Vercel' });

  // 1) Solo usuarios con sesión iniciada en la app
  const idToken = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  try {
    await jwtVerify(idToken, JWKS, { issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`, audience: FIREBASE_PROJECT_ID });
  } catch (e) { return res.status(401).json({ error: 'Sesión no válida' }); }

  // 2) Consulta a Kobo
  const desde = /^\d{4}-\d{2}-\d{2}$/.test(req.query.desde || '') ? req.query.desde : new Date(Date.now() - 45 * 864e5).toISOString().slice(0, 10);
  let url = `${SERVER}/api/v2/assets/${KOBO_ASSET}/data/?format=json&limit=1000&query=${encodeURIComponent(JSON.stringify({ start: { $gte: desde } }))}`;
  const registros = [];
  try {
    for (let i = 0; url && i < 10; i++) {
      const r = await fetch(url, { headers: { Authorization: `Token ${KOBO_TOKEN}` } });
      if (!r.ok) return res.status(502).json({ error: `Kobo respondió ${r.status}` });
      const j = await r.json(); registros.push(...(j.results || [])); url = j.next;
    }
  } catch (e) { return res.status(502).json({ error: 'No se pudo conectar con Kobo' }); }

  // 3) Solo fallas (no los registros de "inicio de recorrido")
  const fallas = registros
    .filter(s => (s.TIPO_REGISTRO || 'falla') === 'falla' && (s.DIRECCION || s.CODIGO))
    .map(s => {
      const foto = (s._attachments || []).find(a => a.question_xpath === 'REGISTRO_FOTOGRAFICO' && !a.is_deleted);
      const dir = limpio(s.DIRECCION);
      const m = dir.match(/\bB\/\s*(.+)$/i);
      return {
        koboId: s._id,
        fecha: String(s.start || s._submission_time || '').slice(0, 10),
        direccion: dir,
        barrio: m ? limpio(m[1]).replace(/^\w/, c => c.toUpperCase()) : '',
        codigo: limpio(s.CODIGO),
        tecnologia: limpio(s.TECNOLOGIA),
        tipoFalla: limpio(s.TIPO_DE_FALLA),
        foto: foto ? foto.download_url : '',
        ...(Array.isArray(s._geolocation) && typeof s._geolocation[0] === 'number' ? { lat: +s._geolocation[0].toFixed(6), lng: +s._geolocation[1].toFixed(6) } : {})
      };
    })
    .sort((a, b) => a.koboId - b.koboId);
  return res.status(200).json({ desde, fallas });
}
