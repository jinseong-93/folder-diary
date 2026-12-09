// 글 쓰기(문자·일기 공용): 천지인으로 입력하고 방향키로 커서를 옮긴다. 통화 키·OK로 문자는 도착일을 골라 보내고, 일기는 저장한다. 왼쪽 소프트키는 옵션 메뉴.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import { TextInput } from 'react-native';
import { HELP_SEEN_KEY } from '../data/flags';
import { setKeyboard, useKeyboard } from '../data/settings';
import { heavyFeedback, warnFeedback } from '../feedback';
import {
  cursorIndex,
  emptyInput,
  finalText,
  inputText,
  isCycling,
  isEmpty,
  moveCursorTo,
  press,
  type InputKey,
  insertText,
  type InputState,
  type Mode,
} from '../input/cheonjiin';
import { fitTyped } from '../input/modern';
import { EMOTICONS } from '../input/symbols';
import { BODY_LINES, LCD_COLS, LcdBox, LcdText, LINE_H, lineTop, MARGIN_X, RightText, SoftKeys, TEXT_WIDTH } from '../lcd/Lcd';
import NumberMenu from '../lcd/NumberMenu';
import { Confirm } from '../lcd/TextPage';
import type { KeyId } from '../phone/layout';
import { useKeys, useNav } from '../nav/Navigator';
import { ArrivalMenu, DateEntry } from './ArrivalPick';
import { setKeyLabelMode } from '../phone/keyLabels';
import { caretOnLine, charWidth, layoutText, MAX_BYTES, textBytes, textWidth } from '../text/measure';

const MODE_LABEL = { ko: '한', en: 'abc', num: '123', sym: '★' } as const;
const MODE_NAME = { ko: '한글', en: '영문', num: '숫자', sym: '기호' } as const;
/** 렌더 밖(키·메뉴 선택)에서만 부르는 지금 시각 */
const clockNow = () => Date.now();
const NEXT_MODE: Record<Mode, Mode> = { ko: 'en', en: 'num', num: 'sym', sym: 'ko' };
const INPUT_KEYS = new Set(['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '*', '#', 'left', 'right']);

export default function Compose() {
  const nav = useNav();
  const modern = useKeyboard() === 'modern';
  // kind: 'letter'(미래 문자, 기본) | 'diary'(일기). 일기 고치기는 id와 원래 글(text)을 받는다
  const diary = nav.route.params?.kind === 'diary';
  const editId = nav.route.params?.id as string | undefined;
  const title = !diary ? '문자 쓰기' : editId ? '일기 고치기' : '일기 쓰기';
  const [input, setInput] = useState<InputState>(() => {
    const text = nav.route.params?.text;
    return typeof text === 'string' ? { ...emptyInput(), before: text } : emptyInput();
  });
  // edit: 글 쓰기, menu: 옵션, emo: 이모티콘 고르기, when: 도착일 고르기, date: 날짜 직접 지정
  const [stage, setStage] = useState<'edit' | 'menu' | 'emo' | 'when' | 'date'>('edit');
  // 쓰던 글이 있는데 종료 키를 누르면 물어본다. 물을 때 있던 단계로 돌아간다
  const [leaving, setLeaving] = useState(false);
  const setMenuOpen = (open: boolean) => setStage(open ? 'menu' : 'edit');
  const [warn, setWarn] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  // 키가 화면이 다시 그려지기 전에 연달아 들어와도 앞 입력을 잃지 않도록 최신 상태를 따로 둔다.
  const inputRef = useRef(input);

  const update = (next: InputState) => {
    inputRef.current = next;
    setInput(next);
  };

  // 처음 문자를 쓸 때 한 번만 사용법을 보여 준다.
  useEffect(() => {
    AsyncStorage.getItem(HELP_SEEN_KEY)
      .then((seen) => {
        if (!seen) nav.push('help', { firstRun: true });
      })
      .catch(() => {});
    // 처음 들어올 때만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 숫자 키 옆 글자를 지금 입력 모드에 맞춘다. 화면을 나가면 한글로 돌려 놓는다.
  // 날짜 직접 지정 중에는 숫자, 다른 화면이 위에 있으면 한글로.
  const labelMode = input.mode === 'sym' ? (`sym${input.symPage}` as const) : input.mode;
  useEffect(
    () => setKeyLabelMode(!nav.focused ? 'ko' : stage === 'date' ? 'num' : stage === 'edit' ? labelMode : 'ko'),
    [labelMode, stage, nav.focused],
  );
  useEffect(() => () => setKeyLabelMode('ko'), []);

  // 80바이트 경고: 바이트 표시가 세 번 깜빡인다.
  useEffect(() => {
    if (warn <= 0) return;
    const id = setTimeout(() => setWarn((w) => w - 1), 120);
    return () => clearTimeout(id);
  }, [warn]);

  // 잠깐 띄우는 안내 문구 (1.2초)
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 1200);
    return () => clearTimeout(id);
  }, [notice]);

  const apply = (key: InputKey) => {
    const r = press(inputRef.current, key, clockNow());
    update(r.state);
    if (r.blocked) {
      warnFeedback();
      setWarn(6);
    }
  };

  const send = () => {
    const text = finalText(inputRef.current).trim();
    if (!text) {
      // 경고음만 내면 눌러도 아무 일이 없는 것처럼 보인다. 메뉴를 닫고 이유를 보여 준다.
      warnFeedback();
      setMenuOpen(false);
      setNotice(diary ? '쓴 내용이 없습니다' : '보낼 내용이 없습니다');
      return;
    }
    if (diary) nav.replace('diarySaved', { text, id: editId });
    else setStage('when');
  };

  const sendAt = (at: Date) => {
    const text = finalText(inputRef.current).trim();
    nav.replace('sending', { text, arriveAt: at.toISOString() });
  };

  const clearAll = () => {
    if (isEmpty(inputRef.current)) return;
    heavyFeedback();
    apply('clear');
  };

  const insert = (text: string) => {
    const r = insertText(inputRef.current, text, clockNow());
    update(r.state);
    setStage('edit');
    if (r.blocked) {
      warnFeedback();
      setWarn(6);
    }
  };

  const setMode = (mode: Mode) => update({ ...moveCursorTo(inputRef.current, cursorIndex(inputRef.current)), mode });

  const header = (
    <Header
      title={title}
      text={inputText(input)}
      mode={modern ? '자판' : input.mode === 'sym' ? `★${input.symPage + 1}` : MODE_LABEL[input.mode]}
      flash={warn % 2 === 1}
    />
  );

  // 종료 키: 빈 글이면 그냥 대기화면으로, 쓰던 글이 있으면 확인을 받는다
  const askLeave = (key: KeyId) => {
    if (key !== 'end' || isEmpty(inputRef.current)) return false;
    setLeaving(true);
    return true;
  };
  if (leaving) {
    return (
      <>
        {header}
        <Confirm question="저장 없이 나갈까요?" onYes={nav.home} onNo={() => setLeaving(false)} />
      </>
    );
  }

  if (stage === 'when') return <ArrivalMenu onPick={sendAt} onCustom={() => setStage('date')} onBack={() => setStage('edit')} onKey={askLeave} />;
  if (stage === 'date') return <DateEntry onDone={sendAt} onBack={() => setStage('when')} onKey={askLeave} />;

  if (stage === 'emo') {
    return (
      <NumberMenu title="이모티콘" onBack={() => setStage('menu')} onKey={askLeave} items={EMOTICONS.map((e) => ({ label: e, onSelect: () => insert(e) }))} />
    );
  }

  if (stage === 'menu') {
    const nextMode = NEXT_MODE[input.mode];
    const close = () => setMenuOpen(false);
    return (
      <NumberMenu
        title="옵션"
        onBack={close}
        onKey={(key) => {
          if (askLeave(key)) return true;
          // 옵션 메뉴에서도 통화 키는 전송
          if (key !== 'call') return false;
          send();
          return true;
        }}
        items={[
          { label: diary ? '저장' : '전송', onSelect: send },
          { label: '이모티콘', onSelect: () => setStage('emo') },
          ...(modern
            ? []
            : [
                {
                  label: `${MODE_NAME[nextMode]}${nextMode === 'num' ? '로' : '으로'} 입력`,
                  onSelect: () => {
                    setMode(nextMode);
                    close();
                  },
                },
              ]),
          {
            label: modern ? '키패드로 입력' : '요즘 키보드로',
            onSelect: () => {
              setKeyboard(modern ? 'keypad' : 'modern');
              close();
            },
          },
          {
            label: '전체 지우기',
            onSelect: () => {
              clearAll();
              close();
            },
          },
          { label: '사용법', onSelect: () => nav.push('help') },
        ]}
      />
    );
  }

  return (
    <>
      <Editor input={input} header={header} notice={notice} apply={apply} update={update} inputRef={inputRef} onSend={send} onClearAll={clearAll} onMenu={() => setMenuOpen(true)} onKey={askLeave} />
      {modern && nav.focused ? <ModernInput text={inputText(input)} inputRef={inputRef} update={update} onSend={send} /> : null}
    </>
  );
}

function Header({ title, text, mode, flash }: { title: string; text: string; mode: string; flash: boolean }) {
  const bytes = textBytes(text) ?? MAX_BYTES;
  return (
    <>
      <LcdBox x={0} y={lineTop(0)} w={LCD_COLS} h={LINE_H - 1} />
      <LcdText x={MARGIN_X} y={lineTop(0)} inverse>
        {title}
      </LcdText>
      {flash ? null : <RightText y={lineTop(0)} text={`${mode} ${bytes}/${MAX_BYTES}`} inverse />}
    </>
  );
}

type EditorProps = {
  /** 편집기보다 먼저 키를 받는다 (종료 키 확인) */
  onKey: (key: KeyId) => boolean;
  input: InputState;
  header: React.ReactNode;
  notice: string | null;
  apply: (key: InputKey) => void;
  update: (s: InputState) => void;
  inputRef: React.RefObject<InputState>;
  onSend: () => void;
  onClearAll: () => void;
  onMenu: () => void;
};

/** 글자와 커서를 그리고 키를 받는 부분. 옵션 메뉴가 열리면 빠지고 메뉴가 키를 받는다. */
function Editor({ input, header, notice, apply, update, inputRef, onSend, onClearAll, onMenu, onKey }: EditorProps) {
  const [, setTick] = useState(0);

  // 커서 깜빡임과 자동 넘김(밑줄 지우기)을 위해 자주 다시 그린다.
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 100);
    return () => clearInterval(id);
  }, []);

  const text = inputText(input);
  const { lines, caret } = layoutText(text, TEXT_WIDTH);
  const at = cursorIndex(input);
  const empty = isEmpty(input);

  /** ↑↓: 한 줄 위·아래의 가장 가까운 자리로 */
  const moveLine = (d: number) => {
    const cur = inputRef.current;
    const lay = layoutText(inputText(cur), TEXT_WIDTH);
    const target = caretOnLine(lay.caret, cursorIndex(cur), d);
    if (target >= 0) update(moveCursorTo(cur, target));
  };

  useKeys(({ key, type }) => {
    if (type === 'long') {
      if (key === 'softRight') onClearAll();
      return true;
    }
    if (type !== 'down') return false;
    if (onKey(key)) return true;
    if (INPUT_KEYS.has(key)) {
      apply(key as InputKey);
      return true;
    }
    if (key === 'up' || key === 'down') {
      moveLine(key === 'up' ? -1 : 1);
      return true;
    }
    if (key === 'softRight') {
      if (isEmpty(inputRef.current)) return false; // 빈 문자에서는 뒤로
      apply('delete');
      return true;
    }
    if (key === 'call' || key === 'ok') {
      onSend();
      return true;
    }
    if (key === 'softLeft') {
      onMenu();
      return true;
    }
    return false;
  });

  // 커서가 있는 줄이 보이도록 5줄을 고른다
  const caretAt = caret[at];
  const totalLines = Math.max(lines.length, caretAt.line + 1);
  const first = Math.max(0, Math.min(caretAt.line, totalLines - BODY_LINES));
  const rowY = (line: number) => lineTop(line - first + 1);

  // 자음을 순환 중이면 커서 앞 글자에 밑줄. 넘어가면 밑줄 대신 깜빡이는 커서.
  // 커서는 마지막으로 키를 누른 순간부터 0.5초마다 켜졌다 꺼진다 (누르면 켜진 채로 다시 시작).
  // eslint-disable-next-line react-hooks/purity -- 깜빡임과 자동 넘김은 지금 시각으로만 알 수 있다
  const now = Date.now();
  const cycling = isCycling(input, now) && at > 0;
  const cursorOn = Math.floor((now - input.lastAt) / 500) % 2 === 0;
  const chars = [...text];
  const prevChar = chars[at - 1];
  const nextChar = chars[at];
  const prevCaret = caret[at - 1];

  return (
    <>
      {header}
      {lines.slice(first, first + BODY_LINES).map((l, i) => (
        <LcdText key={i} x={MARGIN_X} y={lineTop(i + 1)}>
          {l}
        </LcdText>
      ))}
      {cycling && prevCaret ? (
        <LcdBox x={MARGIN_X + prevCaret.x} y={rowY(prevCaret.line) + 8} w={(charWidth(prevChar) ?? 8) - 1} h={1} />
      ) : cursorOn && nextChar !== undefined && nextChar !== ' ' ? (
        // 글자 사이에 커서가 있으면 다음 글자를 반전해 깜빡인다 (1픽셀 막대는 ㅏ를 ㅐ처럼 보이게 한다)
        <LcdBox x={MARGIN_X + caretAt.x} y={rowY(caretAt.line)} w={charWidth(nextChar) ?? 8} h={LINE_H - 1}>
          <LcdText x={0} y={0} inverse>
            {nextChar}
          </LcdText>
        </LcdBox>
      ) : cursorOn ? (
        <LcdBox x={MARGIN_X + caretAt.x} y={rowY(caretAt.line) + 1} w={nextChar === ' ' ? 3 : 1} h={7} />
      ) : null}
      {notice ? (
        // 안내 문구: 본문 가운데 줄을 반전해 잠깐 띄운다
        <LcdBox x={0} y={lineTop(Math.floor(BODY_LINES / 2))} w={LCD_COLS} h={LINE_H - 1}>
          <LcdText x={Math.round((LCD_COLS - textWidth(notice)) / 2)} y={0} inverse>
            {notice}
          </LcdText>
        </LcdBox>
      ) : null}
      <SoftKeys left="옵션" right={empty ? '뒤로' : '지우기'} />
    </>
  );
}

/**
 * 요즘 키보드: 보이지 않는 입력칸에 아이폰 기본 키보드로 친다. 글자는 액정에만 보이고,
 * 쓸 수 없는 글자는 빠지고 80바이트에서 잘린다. 키보드의 보내기 키는 통화 키와 같다.
 */
type ModernProps = { text: string; inputRef: React.RefObject<InputState>; update: (s: InputState) => void; onSend: () => void };

function ModernInput({ text, inputRef, update, onSend }: ModernProps) {
  const ref = useRef<React.ComponentRef<typeof TextInput>>(null);
  // 글을 쓰는 동안은 키보드를 계속 띄워 둔다 (웹에서는 폰 키를 누르면 입력칸이 포커스를 잃는다)
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <TextInput
      ref={ref}
      testID="modern-input"
      onBlur={() => setTimeout(() => ref.current?.focus(), 0)}
      value={text}
      onChangeText={(raw) => {
        const next = fitTyped(raw);
        if (next.length < [...raw.replace(/\n/g, ' ')].length) warnFeedback();
        const cur = inputRef.current;
        update({ ...emptyInput(), mode: cur.mode, symPage: cur.symPage, before: next, lastAt: clockNow() });
      }}
      onSelectionChange={(e) => {
        // 키보드의 커서 자리를 액정 커서에 맞춘다 (자리는 UTF-16 단위로 온다)
        const cur = inputRef.current;
        const at = [...inputText(cur).slice(0, e.nativeEvent.selection.start)].length;
        if (at !== cursorIndex(cur)) update({ ...moveCursorTo(cur, at), lastAt: clockNow() });
      }}
      returnKeyType="send"
      submitBehavior="submit"
      onSubmitEditing={onSend}
      autoCorrect={false}
      spellCheck={false}
      caretHidden
      style={{ position: 'absolute', left: 0, top: 0, width: 1, height: 1, opacity: 0 }}
    />
  );
}
