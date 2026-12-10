// Tira screenshots das telas com dados simulados.
// Uso: node e2e/shoot.mjs <baseURL> <pasta-de-saida> [rota1 rota2 ...]
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { chromium, devices } = require('playwright')
import { installMocks } from './mock.mjs'

const [base = 'http://localhost:5173/filmes/', out = 'shots', ...routes] = process.argv.slice(2)
const list = routes.length ? routes : ['/']
const viewport = process.env.DESKTOP ? { viewport: { width: 1440, height: 900 } } : devices['iPhone 13']
const browser = await chromium.launch()
const context = await browser.newContext({ ...viewport, ...(process.env.DESKTOP ? { deviceScaleFactor: 1 } : {}) })
await installMocks(context, { solo: !!process.env.SOLO, loggedOut: !!process.env.LOGGED_OUT })
if (!process.env.ONBOARD) await context.addInitScript(() => {
  localStorage.setItem('pipoca-onboarded-11111111-1111-1111-1111-111111111111', '1')
})
const page = await context.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => m.type() === 'error' && !/WebSocket|realtime|ERR_|Failed to load resource/i.test(m.text()) && errors.push(m.text()))
for (const r of list) {
  const [path, action] = r.split('@')
  await page.goto(`${base}#${path}`)
  await page.waitForTimeout(Number(process.env.WAIT ?? 1500))
  if (action) {
    for (const step of action.split(';')) {
      if (step.startsWith('click:')) await page.getByText(step.slice(6), { exact: false }).first().click()
      else if (step.startsWith('role:')) await page.getByRole('button', { name: step.slice(5) }).first().click()
      else if (step.startsWith('wait:')) await page.waitForTimeout(Number(step.slice(5)))
      else if (step.startsWith('scroll:')) await page.mouse.wheel(0, Number(step.slice(7)))
      else if (step.startsWith('type:')) await page.keyboard.type(step.slice(5))
      await page.waitForTimeout(500)
    }
  }
  const name = (path.replace(/[^a-z0-9]+/gi, '_') || 'home') + (action ? '_' + action.replace(/[^a-z0-9]+/gi, '_').slice(0, 30) : '')
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: !!process.env.FULL })
  console.log('ok', r)
}
if (errors.length) console.log('ERROS NO CONSOLE:\n' + [...new Set(errors)].join('\n'))
await browser.close()
