// perf_key_latency: 웹 빌드에서 키를 눌러 액정 글자가 바뀌어 화면에 그려질 때까지의 시간을 잰다.
// 키 누름(pointerdown) → React 처리 → 액정 DOM 변경 → 다음 화면 그리기까지. 아이폰 수치는 따로 재야 한다.
// 사용: npm run build:web && node scripts/perf-key-latency.js
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');

const DIST = path.join(__dirname, '..', 'dist');
const OUT = path.join(__dirname, '..', 'docs', 'qa', 'key-latency.md');

(async () => {
  const server = http
    .createServer((req, res) => {
      let p = path.join(DIST, decodeURIComponent(req.url.split('?')[0]));
      if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(DIST, 'index.html');
      res.end(fs.readFileSync(p));
    })
    .listen(0);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  // 앱이 뜨기 전에 처음 실행 안내(사용법 자동 표시, 개통 안내 문자)를 이미 본 것으로 해 둔다 (키가 그 화면에 먹히지 않게)
  await page.addInitScript(() => {
    localStorage.setItem('help.seen.v1', '1');
    localStorage.setItem('welcome.v1', '1');
  });
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.waitForSelector('[data-testid="phone"]');
  await page.waitForSelector('[data-testid="lcd"]'); // 켤 때 폴더가 다 열릴 때까지
  await page.evaluate(() => document.fonts.ready);
  const press = (id) =>
    page.evaluate((id) => {
      const el = document.querySelector(`[data-testid="key-${id}"]`);
      el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    }, id);
  await press('softLeft'); // 대기화면 → 메뉴
  await page.waitForTimeout(100);
  await press('1'); // 메뉴 1 → 문자 쓰기
  await page.waitForTimeout(300);

  // "오늘은 비가 왔다"를 치며 키마다 잰다
  const keys = '0 2 3 5 3 5 5 0 3 5 # 7 1 4 1 2 # 0 2 3 1 2 8 8 8 6 1 2'.split(' ');
  const samples = await page.evaluate(async (keys) => {
    const lcd = document.querySelector('[data-testid="lcd"]');
    const out = [];
    for (const id of keys) {
      const el = document.querySelector(`[data-testid="key-${id}"]`);
      const t0 = performance.now();
      const changed = new Promise((resolve) => {
        const mo = new MutationObserver(() => {
          mo.disconnect();
          resolve();
        });
        mo.observe(lcd, { subtree: true, childList: true, characterData: true, attributes: true });
        setTimeout(resolve, 500);
      });
      el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
      await changed;
      await new Promise((r) => requestAnimationFrame(() => r()));
      out.push(performance.now() - t0);
      await new Promise((r) => setTimeout(r, 150));
    }
    return out;
  }, keys);
  await browser.close();
  server.close();

  const sorted = [...samples].sort((a, b) => a - b);
  const avg = samples.reduce((a, b) => a + b, 0) / samples.length;
  const p95 = sorted[Math.floor(sorted.length * 0.95)];
  const max = sorted[sorted.length - 1];
  const date = new Date().toISOString().slice(0, 10);
  const row = `| ${date} | 웹 (Chromium, 3배 밀도) | ${samples.length} | ${avg.toFixed(1)} | ${p95.toFixed(1)} | ${max.toFixed(1)} |`;
  console.log(row);
  if (process.env.VERBOSE) console.log(keys.map((k, i) => `${k}:${samples[i].toFixed(1)}`).join(" "));
  if (!fs.existsSync(OUT)) {
    fs.writeFileSync(
      OUT,
      [
        '# 키 반응 시간 기록 (perf_key_latency)',
        '',
        '키를 누른 순간부터 액정 글자가 바뀌어 다음 화면이 그려질 때까지(ms). 손가락이 닿고 기기가 알아채기까지의 시간은 빠져 있다.',
        '같은 조건에서 재고 날짜와 함께 남긴다. 아이폰 수치는 실제 기기에서 따로 잰다.',
        '',
        '| 날짜 | 환경 | 횟수 | 평균 | 95% | 최대 |',
        '| --- | --- | --- | --- | --- | --- |',
        '',
      ].join('\n'),
    );
  }
  fs.appendFileSync(OUT, row + '\n');
})();
