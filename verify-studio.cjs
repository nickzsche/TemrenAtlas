const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
;(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true })
  try {
    const p = await browser.newPage({ viewport: { width: 1380, height: 840 } })
    p.setDefaultTimeout(7500)
    const by = (t) => p.getByTitle(t, { exact: true }).first()
    const btn = (t) => p.getByRole('button', { name: t, exact: true }).first()
    const problems = []
    p.on('pageerror', (err) => problems.push(err.message))
    const secret = 'must-not-be-present'
    let requests = [],
      bad = false
    await p.route('**/api/atlas/plan', async (route) => {
      const req = route.request()
      if (req.method() === 'OPTIONS')
        return route.fulfill({
          status: 204,
          headers: {
            'access-control-allow-origin': '*',
            'access-control-allow-methods': 'POST',
            'access-control-allow-headers': '*',
          },
        })
      requests.push({
        key: req.headers()['authorization'],
        body: req.postDataJSON(),
      })
      const plan = {
        nodes: [
          {
            id: 'A1',
            title: 'Gözlemci',
            icon: 5,
            description: 'Sistemi izler',
          },
          {
            id: 'A2',
            title: 'Arşivci',
            icon: 4,
            description: 'Olayı kaydeder',
          },
        ],
        edges: [
          { from: 'N1', to: 'A1', label: 'Alarm' },
          { from: 'N1', to: bad ? 'BAD' : 'A2', label: 'Normal' },
        ],
      }
      await route.fulfill({
        headers: { 'access-control-allow-origin': '*' },
        json: {
          model: 'openai.gpt-6.2-sol',
          plan,
        },
      })
    })
    await p.addInitScript(() => {
      if (location.hostname === 'akis.zerosixlab.com')
        localStorage.setItem('atlas-gateway', 'test.mock.ts.net')
    })
    await p.goto(process.env.URL || 'http://127.0.0.1:5218/')
    await p.waitForSelector('.card')
    await by('Sistem notları').click()

    await p.locator('textarea.notes').fill('Sistem amacı: örnek testi')
    await p.locator('.card').first().click()
    await p.getByLabel('Ayrıntılı notlar').fill('Özel not')
    await by('Düzenlemeyi kapat').click()
    const r = await p.locator('.react-flow__edge-text').first().boundingBox()
    await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2)
    await p.getByLabel('Koşul ve veri akışı').fill('Yalnızca onayla')
    await by('Düzenlemeyi kapat').click()
    const download = async (trigger) => {
      const [d] = await Promise.all([
        p.waitForEvent('download'),
        trigger.click(),
      ])
      return fs.readFileSync(await d.path(), 'utf8')
    }
    const md = await download(btn('Markdown indir'))
    for (const word of [
      'örnek testi',
      'Özel not',
      'Yalnızca onayla',
      'flowchart LR',
      'N1 -->',
    ])
      assert(md.includes(word), word)
    await p.locator('header .magic').click()
    assert.equal(await p.locator('input[type=password]').count(), 0)
    await p.locator('.studio select').last().selectOption({ index: 1 })
    await p.getByLabel('Doğrudan tuvale ekle').uncheck()
    const prompt = p.getByLabel('Akış tarifi')
    await prompt.fill('Bağlantıyı ikiye ayır')
    assert.equal(requests.length, 0)
    await btn('Akış öner').click()
    await p.waitForSelector('.proposal')
    assert.equal(requests.length, 1)
    assert.equal(requests[0].key, undefined)
    const data = JSON.stringify(requests[0].body)
    assert(
      !data.includes(secret) &&
        !data.includes('data:image') &&
        data.includes('Özel not'),
    )
    assert.equal(await p.locator('.card').count(), 8)
    await p.waitForTimeout(300)
    await p.screenshot({ path: 'studio.png' })
    await btn('Tuvale ekle').click()
    assert.equal(await p.locator('.card').count(), 10)
    assert.equal(await p.locator('.react-flow__edge').count(), 9)
    await p.waitForTimeout(450)
    const boxes = await p
      .locator('.card')
      .evaluateAll((els) => els.map((x) => x.getBoundingClientRect().toJSON()))
    assert(
      boxes.slice(-2).every((n) => n.right < boxes[0].left),
      'branch in free margin',
    )
    await by('Geri al').click()
    assert.equal(await p.locator('.card').count(), 8)
    await by('Yinele').click()
    await by('Dışa aktar').click()
    const json = await download(btn('Düzenlenebilir JSON'))
    assert(!json.includes(secret))
    assert.equal(JSON.parse(json).notes, 'Sistem amacı: örnek testi')
    bad = true
    await p.locator('.cloudAuto input').check()
    await prompt.fill('Bağlantı ekle')
    await prompt.fill('Bir de yanlış bağlantı ekle')
    await p.waitForSelector('.feedback')
    assert.equal(requests.length, 2)
    assert.equal(await p.locator('.card').count(), 10)
    await p.locator('input[accept=".json"]').setInputFiles({
      name: 'flow.json',
      mimeType: 'application/json',
      buffer: Buffer.from(json),
    })
    await p.waitForTimeout(400)
    await p.reload()
    await p.waitForSelector('.card')
    await by('Sistem notları').click()
    const md2 = await download(btn('Markdown indir'))
    for (const word of ['Özel not', 'Yalnızca onayla', 'Gözlemci', 'Arşivci'])
      assert(md2.includes(word), word)
    await p.setViewportSize({ width: 390, height: 830 })
    await p.locator('header .magic').click()
    assert.equal(await p.locator('input[type=password]').count(), 0)
    assert(
      await p.evaluate(
        () => document.querySelector('header').scrollWidth <= innerWidth,
      ),
    )
    await p.setViewportSize({ width: 1380, height: 840 })
    await by('Yeni diyagram').click()
    if (!(await prompt.isVisible())) await p.locator('header .magic').click()
    await prompt.fill(
      'Bir ajanımız olacak ismi temren öncelikle oradan başlayalım.',
    )
    await p.locator('.card.kind5').waitFor()
    assert.equal(await p.locator('.card.kind5 strong').innerText(), 'Temren')
    assert.equal(await prompt.inputValue(), '')
    await prompt.fill('Hafıza ve sunucu ekle.')
    await p.locator('.card.kind2').waitFor()
    assert.equal(await p.locator('.react-flow__edge').count(), 2)
    await prompt.fill('Buna bir veritabanı bağla')
    await prompt.press('Enter')
    await p.locator('.card.kind106').waitFor()
    assert.equal(await p.locator('.react-flow__edge').count(), 3)
    await by('Geri al').click()
    assert.equal(await p.locator('.card').count(), 3)
    await by('Yinele').click()
    assert.equal(await p.locator('.card').count(), 4)
    await p.waitForTimeout(600)
    await p.screenshot({ path: 'write.png' })
    assert.equal(requests.length, 2)
    bad = false
    await p.locator('.studio select').last().selectOption({ index: 1 })
    await prompt.fill('Bağlantıyı ikiye ayır')
    await prompt.press('Enter')
    await p.getByText('Gözlemci', { exact: true }).first().waitFor()
    assert.equal(requests.length, 3)
    assert.equal(await p.locator('.card').count(), 6)
    assert.deepEqual(problems, [])
    console.log(
      'PASS notes, MD, JSON, mock GPT branch, preview, apply, undo, invalid result, debounce, mobile and key isolation',
    )
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e.message.slice(0, 460), e.stack?.split('\n').at(-1))
  process.exitCode = 1
})
