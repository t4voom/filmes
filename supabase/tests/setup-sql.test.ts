import { readdir, readFile } from 'node:fs/promises'
import { expect, it } from 'vitest'

it('supabase/setup.sql está em dia com as migrations (rode npm run build:sql)', async () => {
  const dir = new URL('../migrations/', import.meta.url)
  const setup = await readFile(new URL('../setup.sql', import.meta.url), 'utf8')
  for (const f of (await readdir(dir)).filter((f) => f.endsWith('.sql'))) {
    expect(setup).toContain(await readFile(new URL(f, dir), 'utf8'))
  }
})
