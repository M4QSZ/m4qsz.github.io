import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve, extname, sep } from 'node:path';

const dist = resolve('dist');
if (!existsSync(dist)) {
  console.error('Falta dist/. Ejecuta npm run build primero.');
  process.exit(1);
}

function filesIn(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesIn(path) : [path];
  });
}

const files = filesIn(dist);
const sourceFiles = ['src', 'public', 'samples', 'scripts'].flatMap((dir) => filesIn(resolve(dir)));
sourceFiles.push(resolve('README.md'), resolve('package.json'), resolve('astro.config.mjs'));
const htmlFiles = files.filter((file) => file.endsWith('.html'));
const errors = [];
if (htmlFiles.length === 0) errors.push('No se encontraron páginas HTML en dist/.');
const sensitive = [
  [/C:\\Users\\/i, 'ruta privada de Windows'],
  [/(?:sk_live_|sk_test_)[A-Za-z0-9]{8,}/, 'clave de pago'],
  [/re_[A-Za-z0-9]{24,}/, 'posible clave de correo'],
  [/(?:service_role|SUPABASE_SERVICE_ROLE_KEY)\s*[:=]/i, 'clave de servicio'],
];

function readJpegDimensions(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 4 < buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buf[offset + 1];
    offset += 2;
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    const length = buf.readUInt16BE(offset);
    if (
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf)
    ) {
      return { height: buf.readUInt16BE(offset + 3), width: buf.readUInt16BE(offset + 5) };
    }
    offset += length;
  }
  return null;
}

function metaContent(html, attr, key) {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = html.match(new RegExp(`<meta\\s+${attr}="${escaped}"\\s+content="([^"]*)"`, 'i'));
  return match ? match[1] : null;
}

const verifiedOgAssets = new Map();
const MAX_OG_BYTES = 300 * 1024;

for (const file of [...files, ...sourceFiles]) {
  if (!/\.(?:html|js|mjs|ts|astro|rs|toml|md|css|json|svg|txt|c|h|cpp|hpp|asm|swift|php)$/.test(file)) continue;
  const content = readFileSync(file, 'utf8');
  for (const [pattern, label] of sensitive) {
    if (pattern.test(content)) errors.push(`${file}: ${label}`);
  }
  if (!file.endsWith('.html') || !file.startsWith(dist)) continue;
  const langMatch = content.match(/<html\s+lang="(es|en)"/);
  if (!langMatch) errors.push(`${file}: falta idioma HTML`);
  if (!/<main\s+id="contenido"/.test(content)) errors.push(`${file}: falta destino del enlace de salto`);

  // Verify complete, localized, content-hashed Open Graph & Twitter preview metadata
  const ogImage = metaContent(content, 'property', 'og:image');
  const ogSecure = metaContent(content, 'property', 'og:image:secure_url');
  const ogType = metaContent(content, 'property', 'og:image:type');
  const ogWidth = metaContent(content, 'property', 'og:image:width');
  const ogHeight = metaContent(content, 'property', 'og:image:height');
  const ogAlt = metaContent(content, 'property', 'og:image:alt');
  const ogSiteName = metaContent(content, 'property', 'og:site_name');
  const ogLocaleAlt = metaContent(content, 'property', 'og:locale:alternate');
  const twImage = metaContent(content, 'name', 'twitter:image');
  const twAlt = metaContent(content, 'name', 'twitter:image:alt');
  const twCard = metaContent(content, 'name', 'twitter:card');

  if (!ogSiteName || !ogLocaleAlt || !ogAlt || !twAlt || twCard !== 'summary_large_image') {
    errors.push(`${file}: metadatos Open Graph / Twitter incompletos`);
  }
  if (!ogImage || !ogImage.startsWith('https://') || ogImage !== ogSecure || ogImage !== twImage) {
    errors.push(`${file}: og:image / og:image:secure_url / twitter:image inválidos o desincronizados`);
  } else {
    const ogPath = decodeURIComponent(new URL(ogImage).pathname);
    const expectedLang = langMatch ? langMatch[1] : null;
    if (expectedLang && !new RegExp(`^/_astro/og-cover-${expectedLang}\\.[A-Za-z0-9_-]+\\.jpg$`).test(ogPath)) {
      errors.push(`${file}: og:image debe apuntar a un asset con hash de idioma (${expectedLang}): ${ogPath}`);
    }
    if (ogType !== 'image/jpeg' || ogWidth !== '1200' || ogHeight !== '630') {
      errors.push(`${file}: og:image:type/width/height inesperados (${ogType}, ${ogWidth}x${ogHeight})`);
    }
    if (!verifiedOgAssets.has(ogPath)) {
      const assetFile = resolve(dist, `.${ogPath}`);
      if (!existsSync(assetFile)) {
        errors.push(`${file}: asset og:image inexistente en dist: ${ogPath}`);
        verifiedOgAssets.set(ogPath, false);
      } else {
        const buf = readFileSync(assetFile);
        const dims = readJpegDimensions(buf);
        if (!dims || dims.width !== 1200 || dims.height !== 630) {
          errors.push(`${file}: dimensiones reales de ${ogPath} inválidas (${dims ? `${dims.width}x${dims.height}` : 'no JPEG'})`);
        }
        if (buf.length > MAX_OG_BYTES) {
          errors.push(`${file}: ${ogPath} supera el límite seguro de WhatsApp (${buf.length} > ${MAX_OG_BYTES} bytes)`);
        }
        verifiedOgAssets.set(ogPath, true);
      }
    }
  }

  for (const match of content.matchAll(/(?:href|src)="(\/[^"#?]*)[^\"]*"/g)) {
    const pathname = decodeURIComponent(match[1]);
    if (pathname.startsWith('//')) continue;
    const destination = resolve(dist, `.${pathname}`);
    if (!destination.startsWith(`${dist}${sep}`) && destination !== dist) {
      errors.push(`${file}: enlace fuera de dist: ${pathname}`);
      continue;
    }
    const target = extname(destination) ? destination : join(destination, 'index.html');
    if (!existsSync(target)) errors.push(`${file}: enlace inexistente: ${pathname}`);
  }
}

// Every report listed in the lab should be discoverable from the homepage.
for (const [home, lab] of [['/', '/laboratorio/'], ['/en/', '/en/lab/']]) {
  const readPage = (route) => readFileSync(join(dist, route, 'index.html'), 'utf8');
  const reportLinks = (html) => new Set(
    [...html.matchAll(/href="([^"]+)"/g)]
      .map((match) => match[1])
      .filter((url) => url.startsWith(lab) && /^[a-z0-9-]+\/$/.test(url.slice(lab.length)))
  );
  const page = readPage(home);
  const reports = reportLinks(page);
  const catalog = reportLinks(readPage(lab));
  if (!catalog.size || catalog.size !== reports.size || [...catalog].some(url => !reports.has(url))) {
    errors.push(home + ' El índice de investigación no coincide con el laboratorio.');
  }
  for (const [, id] of page.matchAll(/href="#([^"]+)"/g)) {
    if (!page.includes('id="' + id + '"')) errors.push(home + ' Sección inexistente: ' + id);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`Revisión local correcta: ${htmlFiles.length} páginas, enlaces internos y patrones sensibles en sitio y código público.`);
