// Gera os ícones PNG do PWA a partir de public/favicon.svg (rode: npm run icons)
import sharp from 'sharp'
import { readFile } from 'node:fs/promises'

const svg = await readFile(new URL('../public/favicon.svg', import.meta.url))
const out = (f) => new URL(`../public/${f}`, import.meta.url).pathname

await sharp(svg).resize(192, 192).png().toFile(out('pwa-192.png'))
await sharp(svg).resize(512, 512).png().toFile(out('pwa-512.png'))
await sharp(svg).resize(180, 180).flatten({ background: '#08080a' }).png().toFile(out('apple-touch-icon.png'))
// Maskable: ícone menor no centro com margem de segurança
const inner = await sharp(svg).resize(380, 380).png().toBuffer()
await sharp({ create: { width: 512, height: 512, channels: 4, background: '#08080a' } })
  .composite([{ input: inner, gravity: 'center' }])
  .png()
  .toFile(out('pwa-maskable-512.png'))
console.log('ícones gerados')
