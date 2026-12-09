// 앱스토어 스크린샷(6.9인치, 1320×2868)을 웹 빌드에서 찍어 design/store/에 둔다. 사용: npm run build:web && node scripts/make-store-shots.js
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'design', 'store');
fs.mkdirSync(OUT, { recursive: true });

// 오늘을 기준으로 지난 날짜를 만든다 (달력·목록이 이번 달에 차도록)
// 앱 화면(브라우저)과 같은 한국 시간으로 날짜를 만든다
process.env.TZ = 'Asia/Seoul';
const now = new Date();
const daysAgo = (d, h = 22, m = 10) => {
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() - d, h, m);
  return t.toISOString();
};
const diary = [
  ['오늘 첫눈이 왔다. 우산 없이 걸었는데 하나도 안 추웠다', 0],
  ['동생이랑 떡볶이 먹고 노래방. 목이 다 쉬었다 ♪', 1],
  ['야근. 그래도 내일은 금요일이다', 2],
  ['엄마한테 전화했다. 김장 언제 오냐고', 4],
  ['면접 끝! 결과는 몰라도 후련하다', 6],
  ['오랜만에 일찍 잤다', 8],
].map(([text, d], i) => ({ id: `d${i}`, text, createdAt: daysAgo(d) }));

const arrived = {
  id: 'l1',
  text: '1년 전의 나야. 그때 걱정하던 일은 잘 지나갔니? 오늘은 꼭 맛있는 거 먹어',
  createdAt: new Date(now.getFullYear() - 1, now.getMonth(), now.getDate(), 21, 40).toISOString(),
  arriveAt: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 9).toISOString(),
  read: false,
  announced: false,
};
const pending = {
  id: 'l2',
  text: '내년의 나에게',
  createdAt: daysAgo(3),
  arriveAt: new Date(now.getFullYear() + 1, now.getMonth(), now.getDate(), 9).toISOString(),
  read: false,
  announced: false,
};

const TYPED = '5 1 2 1 5 2 2 1 5 # 0 2 3 5 3 5 5 0 3 1 # 5 1 2 0 2 1 1 4 2 1 1 * 1 # * * * 9 1 4 3 0 0 6 2 3 # 0 1 5 5 4 1 # 8 8 8 3 5 1 * 1 1 1 * * *'.split(' ');
const base = { 'help.seen.v1': '1', 'welcome.v1': '1', 'diary.v1': JSON.stringify(diary) };
const shots = [
  // 1. 미래의 내가 보낸 문자 도착 (켤 때 와 있으면 닫힌 채 울리므로 눌러서 연다)
  ['1-arrival', ['wait:800', 'open', 'wait:1300'], { 'letters.v1': JSON.stringify([arrived, pending]) }],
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
