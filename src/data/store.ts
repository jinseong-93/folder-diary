// 일기와 미래 문자 저장(기기 안). 0단계 보낸 문자는 처음 열 때 일기장으로 옮긴다.
import AsyncStorage from '@react-native-async-storage/async-storage';

/** createdAt: 쓴 시각(목록·달력의 날짜). updatedAt: 마지막으로 고친 시각 */
export type DiaryEntry = { id: string; text: string; createdAt: string; updatedAt?: string };

export type Letter = {
  id: string;
  text: string;
  /** 보낸 시각 */
  createdAt: string;
  /** 도착 시각. 이 시각 전에는 내용을 열 수 없다 */
  arriveAt: string;
  /** 받은문자함에서 열어 봤는지 */
  read: boolean;
  /** 도착을 "새 메시지" 화면으로 알렸는지 */
  announced: boolean;
  /** 'guide'면 앱이 보낸 개통 안내 문자 (보낸 사람이 과거의 내가 아님) */
  from?: 'guide';
};

const DIARY_KEY = 'diary.v1';
/** 개통 안내 문자를 넣었는지 */
export const WELCOME_KEY = 'welcome.v1';
const LETTERS_KEY = 'letters.v1';
/** 0단계(최소 저장)의 보낸 문자. 도착일 없이 쓴 글이라 일기로 옮긴다 */
const LEGACY_KEY = 'messages.v0';

async function readList<T>(key: string): Promise<T[]> {
  try {
    const raw = await AsyncStorage.getItem(key);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? (list as T[]) : [];
  } catch {
    return [];
  }
}

// 읽고-고치고-쓰기가 겹치면 앞의 변경을 잃으므로 쓰기는 한 줄로 세운다.
let queue: Promise<unknown> = Promise.resolve();
function serial<T>(job: () => Promise<T>): Promise<T> {
  const next = queue.then(job, job);
  queue = next.catch(() => {});
  return next;
}

let migrated: Promise<void> | null = null;
function migrate() {
  migrated ??= serial(async () => {
    const legacy = await readList<{ id: string; text: string; sentAt: string }>(LEGACY_KEY);
    if (legacy.length === 0) return;
    const diary = await readList<DiaryEntry>(DIARY_KEY);
    const known = new Set(diary.map((e) => e.id));
    const moved = legacy.filter((m) => !known.has(m.id)).map((m) => ({ id: m.id, text: m.text, createdAt: m.sentAt }));
    await AsyncStorage.setItem(DIARY_KEY, JSON.stringify(sortNewest([...moved, ...diary])));
    await AsyncStorage.removeItem(LEGACY_KEY);
  }).catch(() => {});
  return migrated;
}

/** 시험에서 저장소를 비운 뒤 옮기기를 다시 하게 한다 */
export function resetForTest() {
  migrated = null;
}

const sortNewest = <T extends { createdAt: string }>(list: T[]) => [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

const newId = (now: Date) => `${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`;

export async function loadDiary(): Promise<DiaryEntry[]> {
  await migrate();
  return sortNewest(await readList<DiaryEntry>(DIARY_KEY));
}

function updateDiary(change: (list: DiaryEntry[]) => DiaryEntry[]) {
  return serial(async () => {
    const next = sortNewest(change(await readList<DiaryEntry>(DIARY_KEY)));
    await AsyncStorage.setItem(DIARY_KEY, JSON.stringify(next));
    return next;
  });
}

export async function addDiary(text: string, now = new Date()): Promise<DiaryEntry> {
  await migrate();
  const entry: DiaryEntry = { id: newId(now), text, createdAt: now.toISOString() };
  await updateDiary((list) => [entry, ...list]);
  return entry;
}

/** 고쳐도 쓴 날짜는 그대로 둔다 (달력에서 그날의 일기로 남게) */
export async function editDiary(id: string, text: string, now = new Date()) {
  await migrate();
  return updateDiary((list) => list.map((e) => (e.id === id ? { ...e, text, updatedAt: now.toISOString() } : e)));
}

export async function deleteDiary(id: string) {
  await migrate();
  return updateDiary((list) => list.filter((e) => e.id !== id));
}

/** 기기 시간대의 날짜 열쇠: 2026-12-07 */
export function dayKey(at: Date | string) {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 그날 쓴 일기 (최신순) */
export const diaryOn = (list: DiaryEntry[], day: string) => list.filter((e) => dayKey(e.createdAt) === day);

export async function loadLetters(): Promise<Letter[]> {
  await migrate();
  return readList<Letter>(LETTERS_KEY);
}

// 문자가 바뀌면(도착 알림, 읽음, 삭제 등) 바깥 액정·수신 램프가 다음 주기를 기다리지 않고 바로 다시 읽게 알린다
const letterListeners = new Set<() => void>();
export function onLettersChanged(fn: () => void) {
  letterListeners.add(fn);
  return () => {
    letterListeners.delete(fn);
  };
}

function updateLetters(change: (list: Letter[]) => Letter[]) {
  return serial(async () => {
    const next = change(await readList<Letter>(LETTERS_KEY));
    await AsyncStorage.setItem(LETTERS_KEY, JSON.stringify(next));
    letterListeners.forEach((l) => l());
    return next;
  });
}

export async function addLetter(text: string, arriveAt: Date, now = new Date()): Promise<Letter> {
  const letter: Letter = { id: newId(now), text, createdAt: now.toISOString(), arriveAt: arriveAt.toISOString(), read: false, announced: false };
  await updateLetters((list) => [letter, ...list]);
  return letter;
}

export function deleteLetter(id: string) {
  return updateLetters((list) => list.filter((l) => l.id !== id));
}

export function markRead(id: string) {
  return updateLetters((list) => list.map((l) => (l.id === id ? { ...l, read: true, announced: true } : l)));
}

export function markAnnounced(ids: string[]) {
  const set = new Set(ids);
  return updateLetters((list) => list.map((l) => (set.has(l.id) ? { ...l, announced: true } : l)));
}

export const isArrived = (l: Letter, now: Date) => new Date(l.arriveAt).getTime() <= now.getTime();

/** 내용을 여는 유일한 길. 도착 전이면 null (잠김). */
export function letterText(l: Letter, now: Date): string | null {
  return isArrived(l, now) ? l.text : null;
}

/** 보낸문자함: 아직 도착하지 않은 문자, 도착이 가까운 순 */
export function pendingLetters(list: Letter[], now: Date) {
  return list.filter((l) => !isArrived(l, now)).sort((a, b) => a.arriveAt.localeCompare(b.arriveAt));
}

/** 받은문자함: 도착한 문자, 최근 도착순 */
export function arrivedLetters(list: Letter[], now: Date) {
  return list.filter((l) => isArrived(l, now)).sort((a, b) => b.arriveAt.localeCompare(a.arriveAt));
}

/** 도착했지만 아직 "새 메시지"로 알리지 않은 문자 */
export function unannounced(list: Letter[], now: Date) {
  return arrivedLetters(list, now).filter((l) => !l.announced && !l.read);
}

/** 개통 안내 문자. 당시 개통 문자처럼 80바이트 문자 두 통 */
export const WELCOME_TEXTS = [
  '개통을 축하해요! 미래의 나에게 문자를 보내면, 정한 날 아침 9시에 도착해요^^',
  '오늘 하루를 한 통에 담아 1주 뒤의 나에게 보내 보세요. 메뉴 1번 문자 쓰기!',
];
/** 처음 켠 뒤 안내 문자가 도착하기까지 (대기화면을 잠깐 보여 준 뒤 "새 메시지"가 오게) */
export const WELCOME_DELAY_MS = 2000;

/** 처음 실행이면 개통 안내 문자를 넣는다. 한 번만. */
export async function ensureWelcome(now = new Date()) {
  await migrate();
  return serial(async () => {
    if (await AsyncStorage.getItem(WELCOME_KEY)) return false;
    const at = now.getTime() + WELCOME_DELAY_MS;
    // 첫 통이 목록 맨 위에 오도록 도착 시각을 1ms 늦춘다 (받은문자함은 최근 도착순)
    const letters: Letter[] = WELCOME_TEXTS.map((text, i) => ({
      id: `welcome-${i + 1}`,
      text,
      createdAt: now.toISOString(),
      arriveAt: new Date(at + WELCOME_TEXTS.length - 1 - i).toISOString(),
      read: false,
      announced: false,
      from: 'guide',
    }));
    const list = await readList<Letter>(LETTERS_KEY);
    await AsyncStorage.setItem(LETTERS_KEY, JSON.stringify([...letters, ...list]));
    await AsyncStorage.setItem(WELCOME_KEY, '1');
    return true;
  });
}
