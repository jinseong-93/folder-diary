// 웹 빌드 → 스크린샷 → 화면 검사(check-render.py)를 한 번에 돌린다. 사용: npm run check:render [-- 키 순서...]
const { execFileSync } = require('child_process');
const path = require('path');
const out = path.join(require('os').tmpdir(), 'render-check.png');
// 2배 밀도에서는 폰 크기가 브라우저 레이아웃 단위로 정확히 떨어져 픽셀 단위 비교가 가능하다.
const shot = (keys, seed = {}) =>
  execFileSync('node', [path.join(__dirname, 'shot.js'), out, ...keys], {
    // 개통 안내 문자가 도착해 화면이 바뀌지 않게 이미 받은 것으로 해 둔다
    env: { SEED: JSON.stringify({ 'help.seen.v1': '1', 'welcome.v1': '1', ...seed }), ...process.env, DPR: '2' },
  })
    .toString()
    .trim();
const check = (info, extra = []) => execFileSync('python3', [path.join(__dirname, 'check-render.py'), out, info, ...extra], { stdio: 'inherit' });
// 열린 폰 (키 순서를 주면 그만큼 누른 화면)
check(shot(process.argv.slice(2)));
// 닫힌 폰: 종료 키를 길게 눌러 닫은 뒤
if (process.argv.length <= 2) {
  console.log('-- 닫힌 폰');
  check(shot(['long:end', 'wait:600']), ['closed']);
  // 액정 색을 바꾼 화면 (메뉴를 열어 반전 줄도 함께 본다)
  console.log('-- 액정 색: 연두');
  check(shot(['softLeft'], { 'settings.v1': JSON.stringify({ lcd: 'green' }) }), ['theme:green']);
  // 글자 크게: 액정 격자가 87×57로 바뀐다. 문자 쓰기에 글자를 채워 넘침을 본다
  console.log('-- 글자 크게: 대기화면, 문자 쓰기');
  const large = { 'settings.v1': JSON.stringify({ textSize: 'large' }) };
  check(shot([], large));
  check(shot(['softLeft', 'ok', ...'4151415141514151415141514151415141'.split('')], large));
  console.log('-- 본체 색: 분홍, 민트(닫힌 폰)');
  check(shot(['softLeft'], { 'settings.v1': JSON.stringify({ body: 'pink' }) }), ['body:pink']);
  check(shot(['long:end', 'wait:600'], { 'settings.v1': JSON.stringify({ body: 'mint' }) }), ['closed', 'body:mint']);
}
