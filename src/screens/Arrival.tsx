// 미래 문자 도착: 하던 화면 위로 액정 전체가 세 번 반전되며 깜빡인 뒤 "새 메시지 N건"과 깜빡이는 편지봉투. 확인 = 바로 열기, 나중에 = 하던 화면으로.
import { useEffect, useRef, useState } from 'react';
import { LCD_COLS, LCD_ROWS, LcdBox, LcdSprite, LcdText, lineTop, SoftKeys } from '../lcd/Lcd';
import { ENVELOPE } from '../lcd/sprites.generated';
import { useKeys, useNav } from '../nav/Navigator';
import { useLcdVisible } from '../phone/visible';
import { textWidth } from '../text/measure';

const BLINK_MS = 400;
// 도착 순간(클라이맥스): 액정 전체 반전을 100ms씩 세 번 (당시 문자 수신 때 백라이트가 깜빡이던 것의 액정판). 0·2·4번째 칸이 반전
const FLASH_MS = 100;
const FLASH_STEPS = 5;
const SCALE = 2;
// 글을 쓰다 막 누른 키(지우기 = 오른쪽 소프트키)가 "나중에"로 먹혀 도착을 놓치지 않게, 뜬 뒤 잠깐은 확인·나중에를 받지 않는다
const GUARD_MS = 500;
// 닫힌 봉투는 위 7줄이 비어 있다. 보이는 부분이 제목 아래 가운데쯤 오게 올린다.
const ENV_Y = 2 - 7 * SCALE + 6;

export default function Arrival() {
  const ENV_X = Math.round((LCD_COLS - ENVELOPE.closed.w * SCALE) / 2);
  const nav = useNav();
  const ids = (nav.route.params?.ids as string[] | undefined) ?? [];
  const [on, setOn] = useState(true);
  const [flash, setFlash] = useState(0);
  const shownAt = useRef(0);
  // 폴더가 닫혀 있거나 잠겨 있으면 화면은 쌓여 있어도 안 보인다. 반전 깜빡임과 키 막기는 보이는 순간부터 센다
  const visible = useLcdVisible();
  const [seen, setSeen] = useState(false);
  if (visible && !seen) setSeen(true); // 한 번 보이면 그 뒤로는 보인 것으로 친다

  // 봉투 깜빡임은 반전 깜빡임이 끝난 뒤부터 (켜진 박자로 시작하도록)
  const flashDone = seen && flash >= FLASH_STEPS;
  useEffect(() => {
    if (!flashDone) return;
    const id = setInterval(() => setOn((v) => !v), BLINK_MS);
    return () => clearInterval(id);
  }, [flashDone]);

  useEffect(() => {
    if (seen) shownAt.current = Date.now();
  }, [seen]);

  useEffect(() => {
    if (!seen || flash >= FLASH_STEPS) return;
    const id = setTimeout(() => setFlash((f) => f + 1), FLASH_MS);
    return () => clearTimeout(id);
  }, [flash, seen]);

  useKeys(({ key, type }) => {
    if (type !== 'down') return true;
    if (Date.now() - shownAt.current < GUARD_MS) return key !== 'end';
    if (key === 'softLeft' || key === 'ok' || key === 'call') {
      if (ids.length === 1) nav.replace('letter', { id: ids[0] });
      else nav.replace('inbox');
      return true;
    }
    if (key === 'softRight') {
      nav.pop();
      return true;
    }
    return key !== 'end'; // 종료 키는 처음 화면으로. 그 밖의 키는 잘못 눌러도 넘어가지 않게 막는다
  });

  const title = `새 메시지 ${ids.length}건`;
  const flashing = flash < FLASH_STEPS;
  const inverse = flashing && flash % 2 === 0;
  return (
    <>
      {inverse ? <LcdBox x={0} y={0} w={LCD_COLS} h={LCD_ROWS} /> : null}
      {on || flashing ? <LcdSprite sprite={ENVELOPE.closed} x={ENV_X} y={ENV_Y} scale={SCALE} inverse={inverse} /> : null}
      <LcdText x={Math.round((LCD_COLS - textWidth(title)) / 2)} y={lineTop(3)} inverse={inverse}>
        {title}
      </LcdText>
      {flashing ? null : <SoftKeys left="확인" right="나중에" />}
    </>
  );
}
