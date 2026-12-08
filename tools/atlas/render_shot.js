const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 1600 } });
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('C', m.text()));
  for (const q of process.argv.slice(2)) {
    await p.goto('file:///tmp/rend/index.html?' + q); await p.waitForFunction('window.done', null, { timeout: 60000 }).catch(() => console.log('timeout'));
    const name = q.replace(/-/g, 'm').replace(/[^a-z0-9]+/gi, '_');
    await p.locator('canvas').screenshot({ path: `/tmp/rend/${name}.png`, omitBackground: true });
    console.log(q, JSON.stringify(await p.evaluate('[window.info, window.box]')));
    require('fs').writeFileSync(`/tmp/rend/${name}.json`, JSON.stringify(await p.evaluate('({bones: window.bones, marks: window.marks})') || {}));
  }
  await b.close();
})();
