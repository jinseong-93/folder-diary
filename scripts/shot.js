// 웹 빌드(dist/)를 띄워 아이폰 크기(390×844, 3배 밀도)로 스크린샷을 찍는다.
// 사용: DPR=2 node scripts/shot.js <출력.png> [키 순서...]  (DPR 기본 3)  예) node scripts/shot.js out.png 4 1 2 call
//   SEED='{"키":"값"}'로 시작 전에 localStorage(앱 저장소)를 채울 수 있다.
//   TIME=2026-12-09T13:20:00로 시작 시각을 정할 수 있다 (시간대별 인사말 등).
//   ELEMENT=<testID>를 주면 그 요소만 맨 앞으로 꺼내 찍는다 (예: share-card, 폰 뒤에 그리는 공유 이미지).
//   키 이름은 src/phone/layout.ts의 KeyId. "wait:500"은 500ms 기다림, "long:softRight"는 길게 누름, "open"은 닫힌 폰을 눌러 엶,
//   "until:lamp-on"은 그 testID가 보일 때까지 기다림
//   (켤 때 새 문자가 와 있으면 폰이 닫힌 채 울리므로 open으로 연다).
// 결과로 폰 위치(JSON)를 출력한다.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const DIST = path.join(__dirname, '..', 'dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.ttf': 'font/ttf', '.wav': 'audio/wav', '.json': 'application/json', '.ico': 'image/x-icon' };

function serve() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let p = path.join(DIST, decodeURIComponent(req.url.split('?')[0]));
      if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(DIST, 'index.html');
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(res);
    });
    server.listen(0, () => resolve(server));
  });
}

(async () => {
  const [out, ...steps] = process.argv.slice(2);
  const server = await serve();
  const browser = await chromium.launch();
  // VW·VH로 화면 크기를 바꿀 수 있다 (기본 390×844, 아이폰 미니는 375×812)
  const page = await browser.newPage({ viewport: { width: Number(process.env.VW || 390), height: Number(process.env.VH || 844) }, deviceScaleFactor: Number(process.env.DPR || 3), hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // 웹 브라우저는 사람이 화면을 누르기 전 진동을 막는다(앱의 문제 아님)
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('navigator.vibrate') && errors.push(m.text()));
  if (process.env.SEED) {
    await page.addInitScript((seed) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      for (const [k, v] of Object.entries(JSON.parse(seed))) localStorage.setItem(k, v);
    }, process.env.SEED);
  }
  if (process.env.TIME) await page.clock.install({ time: new Date(process.env.TIME) });
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.waitForSelector('[data-testid="phone"]');
  // 켤 때 폴더가 다 열릴 때까지. 새 문자가 와 있으면 닫힌 채로 있으니 바깥 액정이 보이면 넘어간다
  await Promise.race([page.waitForSelector('[data-testid="lcd"]'), page.waitForSelector('[data-testid="outer-lcd"]')]);
  await page.waitForSelector('[data-testid="lcd"]', { timeout: 1500 }).catch(() => {});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  for (const step of steps) {
    if (step.startsWith('wait:')) { await page.waitForTimeout(Number(step.slice(5))); continue; }
    if (step.startsWith('until:')) {
      await page.waitForSelector(`[data-testid="${step.slice(6)}"]`);
      continue;
    }
    if (step === 'open') {
      const o = await page.locator('[data-testid="outer-lcd"]').boundingBox();
      await page.mouse.move(o.x + o.width / 2, o.y + o.height / 2);
      await page.mouse.down();
      await page.mouse.up();
      await page.waitForSelector('[data-testid="lcd"]');
      continue;
    }
    const long = step.startsWith('long:');
    const id = long ? step.slice(5) : step;
    const box = await page.locator(`[data-testid="key-${id}"]`).boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(long ? 800 : 40);
    await page.mouse.up();
    await page.waitForTimeout(60);
  }
  // until:로 끝나면 그 순간을 찍는다 (예: 0.3초만 켜지는 수신 램프)
  if (!steps.at(-1)?.startsWith('until:')) await page.waitForTimeout(200);
  if (process.env.ELEMENT) {
    const el = page.locator(`[data-testid="${process.env.ELEMENT}"]`);
    await el.evaluate((e) => (e.style.zIndex = '9999'));
    await el.screenshot({ path: out });
  } else await page.screenshot({ path: out });
  const phone = await page.locator('[data-testid="phone"]').boundingBox();
  const view = await page.locator('[data-testid="phone-view"]').boundingBox();
  console.log(JSON.stringify({ phone, view, dpr: Number(process.env.DPR || 3), errors }));
  await browser.close();
  server.close();
  if (errors.length) process.exit(1);
})();
