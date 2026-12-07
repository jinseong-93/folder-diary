// 웹 빌드 → 스크린샷 → 화면 검사(check-render.py)를 한 번에 돌린다. 사용: npm run check:render [-- 키 순서...]
const { execFileSync } = require('child_process');
const path = require('path');
const out = path.join(require('os').tmpdir(), 'render-check.png');
// 2배 밀도에서는 폰 크기가 브라우저 레이아웃 단위로 정확히 떨어져 픽셀 단위 비교가 가능하다.
const info = execFileSync('node', [path.join(__dirname, 'shot.js'), out, ...process.argv.slice(2)], {
  // 개통 안내 문자가 도착해 화면이 바뀌지 않게 이미 받은 것으로 해 둔다
  env: { SEED: JSON.stringify({ 'help.seen.v1': '1', 'welcome.v1': '1' }), ...process.env, DPR: '2' },
}).toString().trim();
execFileSync('python3', [path.join(__dirname, 'check-render.py'), out, info], { stdio: 'inherit' });
