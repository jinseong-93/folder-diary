// 문자 쓰기: 천지인으로 입력하고, 바이트를 세고, 통화 키나 왼쪽 소프트키로 보낸다.
import { useEffect, useRef, useState } from 'react';
import { heavyFeedback, warnFeedback } from '../feedback';
import { AUTO_ADVANCE_MS, emptyInput, finalText, inputText, isCycling, press, type InputKey, type InputState } from '../input/cheonjiin';
import { setKeyLabelMode } from '../phone/keyLabels';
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
  const [, setAdvanced] = useState(0);
  // 키가 화면이 다시 그려지기 전에 연달아 들어와도 앞 입력을 잃지 않도록 최신 상태를 따로 둔다.
  const inputRef = useRef(input);

  // 커서 깜빡임. 키를 누르면 켜진 채로 다시 시작한다.
  useEffect(() => {
    const id = setInterval(() => setCursorOn((v) => !v), 500);
    return () => clearInterval(id);
  }, [input]);

  // 숫자 키 옆 글자를 지금 입력 모드에 맞춘다. 화면을 나가면 한글로 돌려 놓는다.
  useEffect(() => setKeyLabelMode(input.mode), [input.mode]);
  useEffect(() => () => setKeyLabelMode('ko'), []);

  // 자동 넘김 시각에 다시 그려 밑줄을 지운다.
  useEffect(() => {
    if (input.sealed) return;
    const id = setTimeout(() => setAdvanced((n) => n + 1), AUTO_ADVANCE_MS + 10);
    return () => clearTimeout(id);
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
    if (!text) {
      warnFeedback();
      return;
    }
    nav.replace('sending', { text });
  };

  const text = inputText(input);
  const empty = input.tokens.length === 0;

  useKeys(({ key, type }) => {
    if (type === 'long') {
      if (key === 'softRight' && inputRef.current.tokens.length > 0) {
        heavyFeedback();
        apply('clear');
      }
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
  // 자음을 순환 중이면 마지막 글자에 밑줄. 넘어가면 밑줄 대신 깜빡이는 커서.
  // eslint-disable-next-line react-hooks/purity -- 자동 넘김 여부는 지금 시각으로만 알 수 있다
  const cycling = isCycling(input, Date.now());
  const lastLine = lines[lines.length - 1];
  const lastChar = [...lastLine].pop() ?? '';
  const underline = cycling && lastChar ? { x: MARGIN_X + textWidth(lastLine) - textWidth(lastChar), w: textWidth(lastChar) - 1, line: lines.length - 1 } : null;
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
      {underline ? (
        <LcdBox x={underline.x} y={lineTop(underline.line - first + 1) + 8} w={underline.w} h={1} />
      ) : cursorOn ? (
        <LcdBox x={cursorX} y={lineTop(cursorLine - first + 1) + 1} w={1} h={7} />
      ) : null}
      <SoftKeys left={empty ? undefined : '전송'} right={empty ? '뒤로' : '지우기'} />
    </>
  );
}
