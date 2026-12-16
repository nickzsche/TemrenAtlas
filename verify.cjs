const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('node:fs')
;(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true })
  try {
    const p = await browser.newPage({
      viewport: { width: 1380, height: 840 },
      acceptDownloads: true,
    })
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.message.slice(0, 150))
    })
    await p.goto(process.env.URL || 'http://127.0.0.1:5218/')
    p.setDefaultTimeout(4500)
    await p.waitForSelector('.card')
    await p.waitForTimeout(700)
    await p.screenshot({ path: 'view.png' })
    console.log(
      'nodes',
      await p.locator('.card').count(),
      'edges',
      await p.locator('.react-flow__edge').count(),
    )
    const title = (t) => p.getByTitle(t, { exact: true }).first()
    const btn = (t) => p.getByRole('button', { name: t, exact: true }).first()
    await p.locator('.libraryButton').click()
    const gallery = p.locator('.gallery')
    assert.equal(await gallery.locator('.art').count(), 105)
    const sprites = await gallery
      .locator('.art')
      .evaluateAll((els) =>
        els.map(
          (el) => el.style.backgroundImage + ' ' + el.style.backgroundPosition,
        ),
      )
    assert.equal(new Set(sprites).size, 105)
    const dimensions = await gallery.locator('.art').evaluateAll(async (els) =>
      Promise.all(
        Array.from(
          new Set(
            els.map((el) => getComputedStyle(el).backgroundImage.slice(5, -2)),
          ),
        ).map(async (src) => {
          const img = new window.Image()
          img.src = src
          await img.decode()
          return img.naturalWidth
        }),
      ),
    )
    assert.equal(dimensions.length, 7)
    assert(dimensions.every((n) => n > 1000))
    await gallery.getByText('Ağ ve altyapı', { exact: true }).first().click()
    assert.equal(await gallery.locator('.art').count(), 16)
    await p.screenshot({ path: 'gallery.png' })
    await gallery.locator('input').fill('BEDROCK')
    await gallery.getByText('Bulut modeli', { exact: true }).click()
    await p.locator('.card.kind49').waitFor()
    await title('Geri al').click()
    await p.locator('.catalog').waitFor()
    await p.getByPlaceholder('Parça ara').fill('firewall')
    assert.equal(
      await p.locator('.catalog .item').innerText(),
      'Güvenlik duvarı',
    )
    await title('Aramayı temizle').click()
    await title('Yeni diyagram').click()
    await title('Bilgisayar').click()
    const field = p.locator('.inspector input')
    await field.fill('Casper test')
    await field.blur()
    await title('Düzenlemeyi kapat').click()
    const canvas = await p.locator('.react-flow').boundingBox()
    await title('Sunucu').dragTo(p.locator('.react-flow__pane'), {
      targetPosition: { x: 220, y: 340 },
    })
    await p.waitForTimeout(250)
    assert.equal(await p.locator('.card').count(), 2)
    const a = await p
      .locator('.react-flow__node')
      .nth(1)
      .locator('.react-flow__handle-right')
      .boundingBox()
    const z = await p
      .locator('.react-flow__node')
      .first()
      .locator('.react-flow__handle-left')
      .boundingBox()
    await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
    await p.mouse.down()
    await p.mouse.move(z.x + z.width / 2, z.y + z.height / 2, { steps: 20 })
    await p.mouse.up()
    await p.locator('.inspector input').fill('Örnek')
    await title('Düzenlemeyi kapat').click()
    await p.getByText('Casper test', { exact: true }).click()
    await btn('Görseli değiştir').click()
    await gallery.locator('input').fill('karantina')
    await gallery.getByText('Karantina', { exact: true }).click()
    await p.locator('.card.kind46').waitFor()
    await title('Düzenlemeyi kapat').click()
    await p.waitForTimeout(320)
    await p.reload()
    await p.getByText('Casper test').waitFor()
    await p.locator('.card.kind46').waitFor()
    await p.locator('.react-flow__edge').waitFor()
    await p.waitForTimeout(480)
    for (const [label, ext] of [
      ['Düzenlenebilir JSON', 'json'],
      ['PNG görsel', 'png'],
    ]) {
      await title('Dışa aktar').click()
      const [d] = await Promise.all([
        p.waitForEvent('download'),
        btn(label).click(),
      ])
      const path = await d.path()
      const raw = fs.readFileSync(path)
      if (ext === 'json') {
        assert.equal(JSON.parse(raw).edges[0].label, 'Örnek')
        assert.equal(JSON.parse(raw).nodes[0].data.k, 46)
        await p
          .locator('input[accept=".json"]')
          .setInputFiles({
            name: 'test.json',
            mimeType: 'application/json',
            buffer: raw,
          })
      } else {
        assert(raw.length > 10000)
        fs.writeFileSync('export.png', raw)
      }
      console.log(ext, raw.length)
      await p.waitForTimeout(500)
    }
    await title('Not').click()
    await title('Geri al').click()
    assert.equal(await p.locator('.card').count(), 2)
    await title('Yinele').click()
    assert.equal(await p.locator('.card').count(), 3)
    await p.setViewportSize({ width: 390, height: 800 })
    await p.reload()
    await p.waitForSelector('.card')
    await title('Parça kitaplığı').click()
    await title('Hafıza').click()
    await field.fill('Mobil test')
    assert.equal(await p.locator('.card').count(), 4)
    await title('Düzenlemeyi kapat').click()
    await title('Parça kitaplığı').click()
    await p.locator('.libraryButton').click()
    await gallery.locator('input').fill('yapay zeka')
    await gallery.getByText('Ajan ekibi', { exact: true }).click()
    await p.locator('.card.kind51').waitFor()
    assert.deepEqual(errors, [])
    console.log('PASS')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e.message.slice(0, 600))
  process.exitCode = 1
})
