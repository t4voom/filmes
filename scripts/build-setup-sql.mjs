// Junta todas as migrations em supabase/setup.sql (para colar no SQL Editor do Supabase).
// Rode: npm run build:sql
import { readdir, readFile, writeFile } from 'node:fs/promises'

const dir = new URL('../supabase/migrations/', import.meta.url)
const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort()
let out = `-- =====================================================================
-- Pipoca — SQL completo (gerado a partir de supabase/migrations)
-- Cole TUDO no SQL Editor do Supabase e clique em "Run".
-- Rode apenas UMA vez, num projeto novo.
-- =====================================================================\n\n`
for (const f of files) {
  out += `-- >>> ${f}\n${await readFile(new URL(f, dir), 'utf8')}\n\n`
}
await writeFile(new URL('../supabase/setup.sql', import.meta.url), out)
console.log(`supabase/setup.sql gerado com ${files.length} migrations`)
