// input_spam_no_freeze: 통화 키와 왼쪽 소프트키를 빠르게 번갈아 눌러도 화면이 1초 넘게 그대로 멈춰 있지 않은지 본다.
// (2026-12-01 아이폰에서 "막 누르면 멈춘다"는 피드백: 전송 연출 중 키를 다 막고, 빈 문자 전송은 화면 변화가 없었다)
// 사용: npm run build:web && npm run check:spam
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const DIST = path.join(__dirname, '..', 'dist');
const LIMIT_MS = 1000;

(async () => {
  const server = http
    .createServer((req, res) => {
      let p = path.join(DIST, decodeURIComponent(req.url.split('?')[0]));
      if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(DIST, 'index.html');
      res.end(fs.readFileSync(p));
    })
    .listen(0);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 375, height: 728 }, deviceScaleFactor: 3 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // 앱이 뜨기 전에 처음 실행 안내(사용법 자동 표시, 개통 안내 문자)를 이미 본 것으로 해 둔다 (키가 그 화면에 먹히지 않게)
  await page.addInitScript(() => {
    localStorage.setItem('help.seen.v1', '1');
    localStorage.setItem('welcome.v1', '1');
  });
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.waitForSelector('[data-testid="phone"]');
  await page.waitForSelector('[data-testid="lcd"]'); // 켤 때 폴더가 다 열릴 때까지
  const tap = (id) =>
    page.evaluate((id) => {
      const el = document.querySelector(`[data-testid="key-${id}"]`);
      el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    }, id);
  const lcd = () => page.evaluate(() => document.querySelector('[data-testid="lcd"]').innerText);

  // 문자 쓰기에 들어가 "가"를 쓰고, 통화·왼쪽 소프트키를 30ms 간격으로 120번 번갈아 누른다
  await tap('softLeft'); // 대기화면 → 메뉴
  await page.waitForTimeout(100);
  await tap('1');
  await page.waitForTimeout(200);
  for (const k of ['4', '1', '2']) await tap(k);
  let last = await lcd();
  let lastChange = Date.now();
  let longest = 0;
  for (let i = 0; i < 120; i++) {
    await tap(i % 2 ? 'call' : 'softLeft');
    await page.waitForTimeout(30);
    const now = Date.now();
    const cur = await lcd();
    if (cur !== last) {
      last = cur;
      lastChange = now;
    }
    longest = Math.max(longest, now - lastChange);
  }
  // 끝난 뒤에도 키가 먹는지: 종료 키로 처음 화면(대기화면: 날짜의 요일과 소프트키 '문자함')
  await tap('end');
  await page.waitForTimeout(300);
  const home = await lcd().then((t) => t.includes('요일') && t.includes('문자함'));
  await browser.close();
  server.close();

  console.log(`input_spam_no_freeze: 화면이 그대로였던 가장 긴 시간 ${longest}ms (기준 ${LIMIT_MS}ms), 종료 키로 처음 화면 ${home ? '됨' : '안 됨'}`);
  if (errors.length) console.log('오류', errors);
  if (longest > LIMIT_MS || !home || errors.length) {
    console.log('실패');
    process.exit(1);
  }
  console.log('통과');
})();
