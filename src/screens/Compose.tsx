// 문자 쓰기: 천지인으로 입력하고, 바이트를 세고, 통화 키나 왼쪽 소프트키로 보낸다.
import { useEffect, useRef, useState } from 'react';
import { warnFeedback } from '../feedback';
import { emptyInput, finalText, inputText, press, type InputKey, type InputState } from '../input/cheonjiin';
import { LCD_COLS, LcdBox, LcdText, LINE_H, lineTop, MARGIN_X, RightText, SoftKeys, TEXT_WIDTH } from '../lcd/Lcd';
import { useKeys, useNav } from '../nav/Navigator';
import { MAX_BYTES, textBytes, textWidth, wrapText } from '../text/measure';

const BODY_LINES = 5;
const MODE_LABEL = { ko: '한', en: 'A', num: '1' } as const;
const INPUT_KEYS = new Set(['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '*', '#', 'right']);

export default function Compose() {
  const nav = useNav();
  const [input, setInput] = useState<InputState>(emptyInput);
  const [cursorOn, setCursorOn] = useState(true);
  const [warn, setWarn] = useState(0);
  // 키가 화면이 다시 그려지기 전에 연달아 들어와도 앞 입력을 잃지 않도록 최신 상태를 따로 둔다.
  const inputRef = useRef(input);

  // 커서 깜빡임. 키를 누르면 켜진 채로 다시 시작한다.
  useEffect(() => {
    const id = setInterval(() => setCursorOn((v) => !v), 500);
    return () => clearInterval(id);
  }, [input]);

  // 80바이트 경고: 바이트 표시가 세 번 깜빡인다.
  useEffect(() => {
    if (warn <= 0) return;
    const id = setTimeout(() => setWarn((w) => w - 1), 120);
    return () => clearTimeout(id);
  }, [warn]);

  const apply = (key: InputKey) => {
    const r = press(inputRef.current, key, Date.now());
    inputRef.current = r.state;
    setInput(r.state);
    setCursorOn(true);
    if (r.blocked) {
      warnFeedback();
      setWarn(6);
    }
  };

  const send = () => {
    const text = finalText(inputRef.current).trim();
    if (!text) return;
    nav.replace('sending', { text });
  };

  const text = inputText(input);
  const empty = input.tokens.length === 0;

  useKeys(({ key, type }) => {
    if (type === 'long') {
      if (key === 'softRight') apply('clear');
      return true;
    }
    if (type !== 'down') return false;
    if (INPUT_KEYS.has(key)) {
      apply(key as InputKey);
      return true;
    }
    if (key === 'softRight') {
      if (empty) return false; // 빈 문자에서는 뒤로
      apply('delete');
      return true;
    }
    if (key === 'call' || key === 'softLeft') {
      send();
      return true;
    }
    return false;
  });

  const bytes = textBytes(text) ?? MAX_BYTES;
  const lines = wrapText(text, TEXT_WIDTH);
  // 커서는 마지막 글자 바로 뒤. 줄이 꽉 찼으면 다음 줄 첫머리.
  let cursorLine = lines.length - 1;
  let cursorX = MARGIN_X + textWidth(lines[cursorLine]);
  if (cursorX + 1 > MARGIN_X + TEXT_WIDTH) {
    lines.push('');
    cursorLine += 1;
    cursorX = MARGIN_X;
  }
  const first = Math.max(0, lines.length - BODY_LINES);
  const counter = `${MODE_LABEL[input.mode]} ${bytes}/${MAX_BYTES}`;
  const counterFlash = warn % 2 === 1;

  return (
    <>
      <LcdBox x={0} y={lineTop(0)} w={LCD_COLS} h={LINE_H - 1} />
      <LcdText x={MARGIN_X} y={lineTop(0)} inverse>
        문자 쓰기
      </LcdText>
      {counterFlash ? null : <RightText y={lineTop(0)} text={counter} inverse />}
      {lines.slice(first, first + BODY_LINES).map((l, i) => (
        <LcdText key={i} x={MARGIN_X} y={lineTop(i + 1)}>
          {l}
        </LcdText>
      ))}
      {cursorOn ? <LcdBox x={cursorX} y={lineTop(cursorLine - first + 1) + 1} w={1} h={7} /> : null}
      <SoftKeys left={empty ? undefined : '전송'} right={empty ? '뒤로' : '지우기'} />
    </>
  );
}
