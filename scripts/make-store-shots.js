// 앱스토어 스크린샷(6.9인치, 1320×2868)을 웹 빌드에서 찍어 design/store/에 둔다. 사용: npm run build:web && node scripts/make-store-shots.js
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'design', 'store');
fs.mkdirSync(OUT, { recursive: true });

const { arrived, pending, TYPED, base } = require('./sample-data');
const shots = [
  // 1. 미래의 내가 보낸 문자 도착 (켤 때 와 있으면 닫힌 채 울리므로 눌러서 연다)
  ['1-arrival', ['wait:800', 'open', 'wait:500'], { 'letters.v1': JSON.stringify([arrived, pending]) }],
  // 2. 문자 열어 보기
  ['2-letter', ['wait:800', 'open', 'wait:700', 'softLeft', 'wait:1500'], { 'letters.v1': JSON.stringify([arrived, pending]) }],
  // 3. 천지인으로 문자 쓰기: "내년 오늘의 나에게. 지금도 일기 쓰니?" (입력 봇 planKeys가 만든 키 순서)
  ['3-compose', ['softLeft', 'ok', ...TYPED], { 'letters.v1': JSON.stringify([{ ...arrived, read: true, announced: true }]) }],
  // 4. 일기 달력
  ['4-calendar', ['softLeft', '4', '3'], {}],
  // 5. 일기 하나 보기 (분홍 본체, 파란 액정)
  ['5-diary', ['softLeft', '4', '2', 'ok'], { 'settings.v1': JSON.stringify({ body: 'pink', lcd: 'blue' }) }],
  // 6. 대기화면 (민트 본체, 호박색 액정)
  ['6-idle', [], { 'settings.v1': JSON.stringify({ body: 'mint', lcd: 'amber' }) }],
];

const only = process.argv.slice(2);
for (const [name, keys, seed] of shots) {
  if (only.length && !only.includes(name)) continue;
  const file = path.join(OUT, `${name}.png`);
  execFileSync('node', [path.join(__dirname, 'shot.js'), file, ...keys], {
    env: { ...process.env, TZ: 'Asia/Seoul', VW: '440', VH: '956', DPR: '3', SEED: JSON.stringify({ ...base, ...seed }) },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  console.log(file);
}
