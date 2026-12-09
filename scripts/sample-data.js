// 스토어 스크린샷·목업용 예시 일기와 문자 (오늘 기준 날짜, 한국 시간). make-store-shots.js와 make-mockups.js가 함께 쓴다.
// 오늘을 기준으로 지난 날짜를 만든다 (달력·목록이 이번 달에 차도록)
// 앱 화면(브라우저, TZ=Asia/Seoul로 띄움)과 같은 한국 시간으로 날짜를 만든다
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

module.exports = { arrived, pending, TYPED, base };
