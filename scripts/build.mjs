// Construye la web en la carpeta _site:
// - lee los anuncios de contenido/coches/*.json y los ajustes de contenido/ajustes.json
// - reduce y optimiza cada foto (versión grande y miniatura en WebP)
// - escribe datos/coches.json y datos/ajustes.json que lee la web
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, '_site');
const COPY = ['index.html', 'encargo.html', 'marca', 'CNAME', '404.html'];
const SIZES = { g: 1600, p: 720 };

const exists = p => fs.access(p).then(() => true, () => false);
const slug = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

await fs.rm(OUT, { recursive: true, force: true });
await fs.mkdir(path.join(OUT, 'datos'), { recursive: true });
for (const f of COPY) if (await exists(path.join(ROOT, f))) await fs.cp(path.join(ROOT, f), path.join(OUT, f), { recursive: true });

const done = new Map();
async function foto(ruta) {
  if (!ruta || /^https?:/.test(ruta)) return ruta ? { g: ruta, p: ruta } : null;
  const rel = decodeURI(ruta).replace(/^\/+/, '');
  if (done.has(rel)) return done.get(rel);
  const src = path.join(ROOT, rel);
  if (!(await exists(src))) { console.warn('  ! Falta la foto', ruta); return null; }
  const base = rel.replace(/^imagenes\//, '').replace(/\.[^.]+$/, '').split('/').map(slug).join('/');
  const r = {};
  for (const [k, w] of Object.entries(SIZES)) {
    const o = `img/${base}-${k}.webp`;
    await fs.mkdir(path.dirname(path.join(OUT, o)), { recursive: true });
    await sharp(src).rotate().resize({ width: w, height: w, fit: 'inside', withoutEnlargement: true }).webp({ quality: k === 'g' ? 80 : 74 }).toFile(path.join(OUT, o));
    r[k] = o;
  }
  done.set(rel, r);
  return r;
}

const dir = path.join(ROOT, 'contenido', 'coches');
const files = (await fs.readdir(dir)).filter(f => f.endsWith('.json')).sort();
const coches = [];
for (const f of files) {
  let c;
  try { c = JSON.parse(await fs.readFile(path.join(dir, f), 'utf8')); } catch (e) { console.warn('  ! No se puede leer', f, e.message); continue; }
  if (c.publicado === false || c.estado === 'Vendido') continue;
  const fotos = [];
  for (const p of (c.fotos || [])) { const r = await foto(typeof p === 'string' ? p : p?.foto); if (r) fotos.push(r); }
  coches.push({
    id: slug(f.replace(/\.json$/, '')),
    marca: c.marca || '', modelo: c.modelo || '', version: c.version || '',
    precio: +c.precio || 0, anio: +c.anio || null, km: +c.km || 0, potencia: +c.potencia || null,
    cambio: c.cambio || '', combustible: c.combustible || '', carroceria: c.carroceria || '',
    color: c.color || '', puertas: +c.puertas || null, plazas: +c.plazas || null, etiqueta_dgt: c.etiqueta_dgt || '',
    estado: c.estado || 'Disponible', aviso: c.aviso || '', destacado: !!c.destacado, fecha: c.fecha || f.slice(0, 10),
    fotos, equipamiento: (c.equipamiento || []).filter(Boolean), descripcion: c.descripcion || '', prueba: !!c.prueba
  });
}
coches.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
await fs.writeFile(path.join(OUT, 'datos', 'coches.json'), JSON.stringify(coches));

const ajustes = JSON.parse(await fs.readFile(path.join(ROOT, 'contenido', 'ajustes.json'), 'utf8'));
for (const k of ['hero', 'interior']) {
  const r = await foto(`/imagenes/demo/${k}.jpg`);
  if (r) ajustes['foto_' + k] = r;
}
if (ajustes.foto_portada) { const r = await foto(ajustes.foto_portada); if (r) ajustes.foto_hero = r; }
await fs.writeFile(path.join(OUT, 'datos', 'ajustes.json'), JSON.stringify(ajustes));

// Página legal: rellena los datos del titular con los ajustes del panel (los vacíos no se muestran)
{
  const esc = v => String(v ?? '').trim().replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const titular = [
    ['Nombre comercial', 'NEXU MOTORS'], ['Titular', ajustes.titular_legal], ['NIF', ajustes.nif],
    [ajustes.domicilio_legal ? 'Domicilio' : 'Ubicación', ajustes.domicilio_legal || ajustes.direccion], ['Registro Mercantil', ajustes.registro_mercantil],
    ['Correo', ajustes.email], ['Teléfono', ajustes.telefono]
  ].filter(([, v]) => String(v ?? '').trim()).map(([k, v]) => `<li>${k}: ${esc(v)}</li>`).join('\n');
  const datos = {
    TITULAR: titular, EMAIL: esc(ajustes.email), TELEFONO: esc(ajustes.telefono), GARANTIA: Math.max(12, +ajustes.garantia_meses || 12),
    RESPONSABLE: ajustes.titular_legal ? `${esc(ajustes.titular_legal)} (NEXU MOTORS)` : 'NEXU MOTORS'
  };
  const html = await fs.readFile(path.join(ROOT, 'legal.html'), 'utf8');
  await fs.writeFile(path.join(OUT, 'legal.html'), html.replace(/\{\{(\w+)\}\}/g, (_, k) => datos[k]));
}
await fs.writeFile(path.join(OUT, '.nojekyll'), '');
console.log(`Listo: ${coches.length} coches publicados, ${done.size} fotos optimizadas.`);
