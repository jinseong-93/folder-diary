// 앱스토어·홍보용 목업: 웹 빌드에서 화면을 찍고(make-mockups.py가 쓸 크기 그대로) 문구·테두리를 씌워 design/mockup/에 둔다.
// 사용: npm run build:web && node scripts/make-mockups.js
// 화면은 목업의 화면 칸과 같은 크기로 찍어 확대·축소하지 않는다 (폰 그림이 앱처럼 정수배로 남도록).
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { arrived, pending, TYPED, base } = require('./sample-data');

const RAW = fs.mkdtempSync(path.join(os.tmpdir(), 'mockup-'));
const letters = (list) => ({ 'letters.v1': JSON.stringify(list) });
const read = { ...arrived, read: true, announced: true };

// [이름, 키 순서, 저장소, 화면 크기(VW, VH, DPR)]. 세로 목업은 340×738×3 = 1020×2214 (make-mockups.py의 SCREEN)
const PORTRAIT = ['340', '738', '3'];
// 가로 배너의 폰 세 대: 600×1300 (폰 6배)
const SMALL = ['300', '650', '2'];
const shots = [
  ['arrival', ['wait:800', 'open', 'wait:500'], letters([arrived, pending]), PORTRAIT],
  ['compose', ['softLeft', 'ok', ...TYPED], letters([read]), PORTRAIT],
  ['ringing', ['until:lamp-on'], letters([arrived, pending]), PORTRAIT],
  ['letter', ['wait:800', 'open', 'wait:700', 'softLeft', 'wait:1500'], letters([arrived, pending]), PORTRAIT],
  ['calendar', ['softLeft', '4', '3'], letters([read]), PORTRAIT],
  ['trio-1', [], letters([read]), SMALL],
  ['trio-2', ['softLeft', '4', '2', 'ok'], { ...letters([read]), 'settings.v1': JSON.stringify({ body: 'pink', lcd: 'blue' }) }, SMALL],
  ['trio-3', [], { ...letters([read]), 'settings.v1': JSON.stringify({ body: 'mint', lcd: 'amber' }) }, SMALL],
];

// 수신 램프(#48a277)는 0.3초만 켜져 찍는 사이 꺼질 수 있다. 찍힌 그림에 램프 색이 있을 때까지 몇 번 다시 찍는다
const hasLamp = (file) =>
  execFileSync('python3', ['-c', 'import sys;from PIL import Image;print((72,162,119) in set(Image.open(sys.argv[1]).convert("RGB").getdata()))', file]).toString().trim() === 'True';

for (const [name, keys, seed, [VW, VH, DPR]] of shots) {
  const file = path.join(RAW, `${name}.png`);
  for (let tries = 0; tries < 10; tries++) {
    execFileSync('node', [path.join(__dirname, 'shot.js'), file, ...keys], {
      env: { ...process.env, TZ: 'Asia/Seoul', VW, VH, DPR, SEED: JSON.stringify({ ...base, ...seed }) },
      stdio: ['ignore', 'ignore', 'inherit'],
    });
    if (!keys.includes('until:lamp-on') || hasLamp(file)) break;
  }
}
execFileSync('python3', [path.join(__dirname, 'make-mockups.py'), RAW], { stdio: 'inherit' });
fs.rmSync(RAW, { recursive: true, force: true });
