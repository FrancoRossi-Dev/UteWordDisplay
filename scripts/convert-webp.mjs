// Convierte las imágenes PNG/JPG de una carpeta a WebP (al lado, mismo nombre).
// Uso: node scripts/convert-webp.mjs [carpeta] [--quality N] [--max N]
// --max N: achica las que pasen de N px de lado (sin agrandar las más chicas).
// Sin argumentos hace lo de siempre: public/emotionsGabi con calidad 90.
// Para la sala final del Desafío: npm run convert:escape (src/assets/escape, calidad 82).
import sharp from 'sharp'
import { readdirSync } from 'fs'
import { join, extname, basename } from 'path'

const args = process.argv.slice(2)
const flag = args.indexOf('--quality')
const QUALITY = flag >= 0 ? Number(args[flag + 1]) : 90
const maxFlag = args.indexOf('--max')
const MAX = maxFlag >= 0 ? Number(args[maxFlag + 1]) : null
const valores = new Set([flag + 1, maxFlag + 1].filter((i) => i > 0))
const INPUT_DIR = args.find((a, i) => !a.startsWith('--') && !valores.has(i)) ?? 'public/emotionsGabi'

const files = readdirSync(INPUT_DIR).filter(f =>
  ['.png', '.jpg', '.jpeg'].includes(extname(f).toLowerCase())
)

for (const file of files) {
  const input = join(INPUT_DIR, file)
  const output = join(INPUT_DIR, basename(file, extname(file)) + '.webp')
  let imagen = sharp(input)
  if (MAX) imagen = imagen.resize({ width: MAX, height: MAX, fit: 'inside', withoutEnlargement: true })
  await imagen
    .webp({ quality: QUALITY, lossless: false })
    .toFile(output)
  console.log(`✓ ${file} → ${basename(output)}`)
}

console.log(`\nDone — ${files.length} images converted.`)
