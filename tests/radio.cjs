// Run with Node.js and Playwright. Uses the offline atlas, no network required.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs/promises');

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(path.resolve(__dirname, '../dist/index.html')).href);
    const filter = page.locator('#radio-filter');
    const hosts = page.locator('#results .result strong');
    const verified = ['AU Mic', 'GJ 687', 'Proxima Cen', 'YZ Cet', 'eps Eri'];
    for (const [level, expected] of Object.entries({
      verified, tentative:['tau Boo'], preprint:['bet Pic'],
      observed:[...verified, 'bet Pic'], reported:[...verified, 'bet Pic', 'tau Boo'],
    })) {
      await filter.selectOption(level);
      assert.deepEqual((await hosts.allTextContents()).sort(), [...expected].sort());
      assert.ok(await page.locator('#results .result[aria-current=true]').count());
      for (const name of expected) {
        await page.locator('#results .result').filter({hasText:name}).click();
        const summary = page.locator('.radio-summary');
        assert.match(await summary.innerText(), /Observation[\s\S]+Interpretation[\s\S]+References/i);
        assert.match(await summary.locator('a').first().getAttribute('href'), /^https:\/\/(doi.org|arxiv.org)\//);
      }
    }
    await filter.selectOption('verified');
    await page.fill('#search', 'Proxima');
    assert.deepEqual(await hosts.allTextContents(), ['Proxima Cen']);
    const link = await page.evaluate(() => viewLink());
    await page.goto('about:blank');
    await page.goto(link);
    assert.equal(await filter.inputValue(), 'verified');
    assert.deepEqual(await hosts.allTextContents(), ['Proxima Cen']);
    const download = page.waitForEvent('download');
    await page.click('#export-planets');
    const csv = await fs.readFile(await (await download).path(), 'utf8');
    assert.match(csv, /"verified","https:\/\/doi.org\/10.3847\/1538-4357\/abca90"/);
    await page.fill('#search', 'TRAPPIST');
    assert.equal(await hosts.count(), 0);
    await page.click('#clear');
    assert.equal(await filter.inputValue(), '');
    assert.ok(await hosts.count() > 7);
    assert.deepEqual(errors, []);
    console.log('Radio filters, inspector, shared view, CSV and reset passed.');
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
