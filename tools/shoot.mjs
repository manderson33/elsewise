// Takes review pictures. Usage: node tools/shoot.mjs <outDir> [name,w,h,query ...]
import { chromium } from '@playwright/test'
const [out, ...shots] = process.argv.slice(2)
const url = process.env.URL ?? 'http://localhost:4173/'
await Promise.all(shots.map(async (s) => {
  const [name, w, h, q] = s.split(',')
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const page = await browser.newPage({ viewport: { width: +w, height: +h } })
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(name, m.text().slice(0, 300)))
  page.on('pageerror', (e) => console.log(name, 'PAGEERROR', e.message))
  await page.goto(`${url}?${q ?? ''}`)
  await page.waitForTimeout(+(process.env.WAIT ?? 15000))
  await page.screenshot({ path: `${out}/${name}.png`, timeout: 120000 })
  await browser.close()
  console.log(name, 'done')
}))
