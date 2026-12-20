// Run against the same offline catalog as the radio regression suite.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

/** Wait for queued canvas painting before reading projected positions. */
async function frame(page) {
  await page.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
}

async function navigation(page) {
  const map = page.locator('#map');
  const state = async () => {
    await frame(page);
    return page.evaluate(() => ({
      ...camera, scale: chart.scale,
      proxima: chart.hits.find(hit => hit.star.name === 'Proxima Cen')?.x
    }));
  };
  const home = await state();
  assert.equal(home.view, 'sol');
  assert.ok(Number.isFinite(home.proxima));
  const box = await map.boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 50, y + 30, { steps: 5 });
  await page.mouse.up();
  const rotated = await state();
  assert.notEqual(rotated.yaw, home.yaw);
  assert.notEqual(rotated.pitch, home.pitch);
  assert.notEqual(rotated.proxima, home.proxima);
  await page.click('#recenter');
  assert.deepEqual(await state(), home);
  await page.click('[data-view="galaxy"]');
  const galaxy = await state();
  assert.equal(galaxy.view, 'galaxy');
  assert.ok(galaxy.scale < home.scale);
  await page.mouse.move(x, y);
  await page.mouse.wheel(0, -300);
  await page.waitForFunction(r => camera.radius < r, galaxy.radius);
  assert.ok((await state()).scale > galaxy.scale);
  await map.press('Home');
  assert.deepEqual(await state(), galaxy);
  await page.click('[data-view="sol"]');
  assert.deepEqual(await state(), home);
}

/** Capture actual canvas paths without changing the atlas drawing routines. */
async function constellations(page) {
  await page.evaluate(() => {
    let segments, start;
    for (const method of ['beginPath', 'moveTo', 'lineTo', 'stroke']) {
      const original = context[method];
      context[method] = function (...args) {
        if (method === 'beginPath') segments = [];
        if (method === 'moveTo') start = args;
        if (method === 'lineTo') segments?.push([start, args]);
        if (method === 'stroke' && this.strokeStyle.replaceAll(' ', '') === 'rgba(255,255,255,0.62)') {
          window.overlay = segments;
        }
        return original.apply(this, args);
      };
    }
  });
  await page.click('#choose-constellations');
  await page.click('#clear-constellations');
  await page.fill('#constellation-search', 'Orion');
  await page.check('#constellation-choices input[value="Ori"]');
  await page.keyboard.press('Escape');
  await page.click('[data-view="sky"]');
  async function belt() {
    await frame(page);
    const { lines, stars } = await page.evaluate(() => ({
      lines: window.overlay,
      // Mintaka, Alnilam and Alnitak in right ascension order.
      stars: [83.001675, 84.053385, 85.189695].map(ra => {
        const index = constellationData.stars.findIndex(s => Math.abs(s[0] - ra) < .001);
        return projectSky(constellationDirections[index]).slice(0, 2);
      })
    }));
    assert.equal(lines.length, 23, 'Only Orion should be drawn');
    for (let i = 0; i < 2; i++) {
      const segment = stars.slice(i, i + 2);
      assert.ok(lines.some(line => segment.every(([x,y]) =>
        line.some(([px,py]) => px === x && py === y))), 'Missing belt segment');
    }
    return stars;
  }
  const before = await belt();
  await page.evaluate(() => { window.overlay = null; });
  await page.locator('#map').press('ArrowRight');
  assert.notDeepEqual(await belt(), before);
  await page.click('#constellations');
  assert.equal(await page.locator('#constellations').getAttribute('aria-pressed'), 'false');
}

async function planets(page) {
  await page.fill('#search', 'TRAPPIST-1');
  await page.check('[data-trait="hz"]');
  await page.locator('#results .result').filter({hasText:'TRAPPIST-1'}).first().click();
  // Ellipses are painted in layers. Sort by semi-major axis to recover b through h.
  async function checkOrbits(green) {
    const rings = await page.locator('#orbit-frame ellipse').evaluateAll(nodes =>
      nodes.sort((a,b) => a.rx.baseVal.value - b.rx.baseVal.value).map(n => n.getAttribute('stroke')));
    assert.deepEqual(rings, [...'bcdefgh'].map(letter => green.includes(letter) ? '#64df8e' : '#858b99'));
    const bodies = page.locator('#orbit-frame [role=button]');
    assert.equal(await bodies.count(), 7);
    for (const letter of 'bcdefgh') {
      const body = page.locator('#orbit-frame [aria-label="TRAPPIST-1 ' + letter + '"] .body');
      assert.equal(await body.getAttribute('fill') !== '#858b99', green.includes(letter));
    }
  }
  await checkOrbits('efg');
  await page.check('[data-trait="earth-like"]');
  await checkOrbits('efg');
  await page.selectOption('#trait-match', 'all');
  await checkOrbits('e');
  await page.uncheck('[data-trait="hz"]');
  await checkOrbits('e');
  await page.fill('#search', '');
  const expected = await page.evaluate(() => systems.filter(s => s.planets.some(p =>
    p.habitability != null && !p.pl_radelim && p.pl_rade >= .8 && p.pl_rade <= 1.25 &&
    p.flux >= .5 && p.flux <= 1.25)).map(s => [s.name, s.distance]));
  async function hosts() {
    const more = page.locator('#results .load-more');
    while (await more.isVisible()) {
      const previous = await page.locator('#results .result').count();
      await more.click();
      assert.ok(await page.locator('#results .result').count() > previous);
    }
    return page.locator('#results .result strong').allTextContents();
  }
  assert.deepEqual((await hosts()).sort(), expected.map(([name]) => name).sort());
  await page.click('#nearby');
  const nearby = expected.filter(([,d]) => d != null && d <= 100).map(([name]) => name);
  assert.ok(nearby.length && nearby.length < expected.length);
  assert.deepEqual((await hosts()).sort(), nearby.sort());
}

async function waterVapor(page) {
  await page.check('[data-trait="water"]');
  const hosts = await page.locator('#results .result strong').allTextContents();
  assert.equal(hosts.length, 15);
  assert.ok(!hosts.includes('GJ 486'));
  const papers = {
    'WASP-121 b': '10.1088/1538-3873/ad5c9f',
    'WASP-166 b': '10.3847/1538-3881/adda2e',
    'WASP-17 b': '10.3847/1538-3881/ad9688',
    'WASP-43 b': '10.3847/1538-3881/ad9b95',
    'WASP-52 b': '10.1093/mnras/staf489',
    'HD 149026 b': '10.3847/1538-3881/ad5be9',
    'WD 0806-661 b': '10.3847/2041-8213/adbd46',
  };
  for (const [planet, doi] of Object.entries(papers)) {
    await page.locator('#results .result strong').getByText(planet.slice(0, -2), {exact:true}).click();
    const row = page.locator('.planet-row').filter({hasText:planet});
    if (await row.getAttribute('aria-pressed') !== 'true') await row.click();
    const report = page.locator('.water-report');
    assert.match(await report.innerText(), /Water vapor · .{40}/i);
    assert.equal(await report.locator('a[href="https://doi.org/' + doi + '"]').count(), 1);
    assert.equal(await report.locator('a').count(), ['HD 149026 b', 'WASP-43 b'].includes(planet) ? 2 : 1);
  }
}

async function biosignatures(page) {
  await page.check('[data-trait="biosignature"]');
  assert.deepEqual(await page.locator('#results .result strong').allTextContents(), ['K2-18']);
  const detail = page.locator('#system-detail');
  const text = await detail.innerText();
  assert.match(text, /found methane/);
  assert.match(text, /Disputed atmospheric signal/i);
  for (const doi of ['acf577', 'ae019a', 'adc1c8', '202555580']) {
    assert.equal(await detail.locator('a[href^="https://doi.org/"][href$="' + doi + '"]').count(), 1);
  }
}

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    for (const test of [navigation, constellations, planets, biosignatures, waterVapor]) {
      const page = await browser.newPage({viewport:{width:1440,height:960}});
      page.setDefaultTimeout(8000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(pathToFileURL(path.resolve(__dirname, '../dist/index.html')).href);
      await test(page);
      assert.deepEqual(errors, []);
      await page.close();
      console.log(test.name + ' passed');
    }
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
