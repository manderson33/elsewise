// Checks the look study's controls work, including from the keyboard.
import { chromium } from '@playwright/test'
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 360, height: 640 }, reducedMotion: 'reduce' })
const errors = []
page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
const say = (n, ok) => { console.log(ok ? 'PASS' : 'FAIL', n); if (!ok) process.exitCode = 1 }
await page.goto(process.env.URL ?? 'http://localhost:4173/')
await page.waitForSelector('canvas'); await page.waitForTimeout(4000)
say('reduced motion starts paused', await page.getByRole('button', { name: 'Resume motion' }).count() === 1)
say('no sideways scroll at 360px', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
const slider = page.getByRole('slider', { name: 'Time of day' }), before = await slider.getAttribute('aria-valuetext')
await slider.focus(); for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowRight')
say('slider moves from the keyboard', before !== await slider.getAttribute('aria-valuetext'))
const pic = () => page.locator('canvas').screenshot({ timeout: 60000 }).then((b) => b.toString('base64'))
const a = await pic(); await page.getByRole('application').focus(); for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight')
await page.waitForTimeout(1500); say('arrow keys turn the view', a !== await pic())
say('no errors: ' + errors.join(' | '), errors.length === 0)
await browser.close()
