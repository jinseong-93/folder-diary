// 액정 안 화면 쌓기: 쌓인 화면은 모두 살려 두고(쓰던 글이 남게) 맨 위 화면만 보이며 키를 받는다.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { KeyId } from '../phone/layout';

export type KeyEventType = 'down' | 'up' | 'long';
export type KeyEvent = { key: KeyId; type: KeyEventType };
/** true를 돌려주면 처리한 것. 아니면 기본 동작(오른쪽 소프트키 = 뒤로, 종료 = 처음 화면)이 일어난다. */
export type KeyHandler = (e: KeyEvent) => boolean | void;

export type Route = { name: string; params?: Record<string, unknown> };

export type Nav = {
  push: (name: string, params?: Record<string, unknown>) => void;
  pop: () => void;
  /** 맨 위 화면을 바꾼다 (뒤로 가면 이전 화면이 아니라 그 아래로 간다) */
  replace: (name: string, params?: Record<string, unknown>) => void;
  home: () => void;
  /** 이 화면의 경로 */
  route: Route;
  /** 이 화면이 맨 위(보이는 화면)인지 */
  focused: boolean;
  /** 지금 맨 위 화면의 이름 */
  topName: string;
};

type Entry = Route & { id: number };

const NavContext = createContext<Nav | null>(null);
const HandlerContext = createContext<{ current: KeyHandler | null } | null>(null);

export function useNav() {
  const nav = useContext(NavContext);
  if (!nav) throw new Error('useNav는 Navigator 안에서만 쓴다');
  return nav;
}

/** 지금 화면의 키 처리기를 등록한다. 매 렌더의 최신 함수가 쓰인다. 화면이 맨 위일 때만 불린다. */
export function useKeys(handler: KeyHandler) {
  const ref = useContext(HandlerContext);
  if (!ref) throw new Error('useKeys는 Navigator 안에서만 쓴다');
  useEffect(() => {
    ref.current = handler;
  });
}

/** 화면이 맨 위로 올라올 때마다(처음 포함) 부른다. 아래 화면에서 바뀐 내용을 다시 읽을 때 쓴다. */
export function useFocus(effect: () => void) {
  const { focused } = useNav();
  const ref = useRef(effect);
  useEffect(() => {
    ref.current = effect;
  });
  useEffect(() => {
    if (focused) ref.current();
  }, [focused]);
}

type Props = {
  screens: Record<string, ComponentType>;
  root: string;
  /** 키 이벤트를 화면에 넘겨줄 함수를 받는다 */
  bindDispatch: (dispatch: (e: KeyEvent) => void) => void;
  /** 화면 쌓기를 지켜보는 부품(예: 도착 알림). 화면은 그리지 않는다 */
  children?: ReactNode;
};

let nextId = 1;

export default function Navigator({ screens, root, bindDispatch, children }: Props) {
  const [stack, setStack] = useState<Entry[]>(() => [{ name: root, id: nextId++ }]);
  const handlers = useRef(new Map<number, { current: KeyHandler | null }>());
  const top = stack[stack.length - 1];
  const topRef = useRef(top);
  useEffect(() => {
    topRef.current = top;
  });

  const push = useCallback((name: string, params?: Record<string, unknown>) => {
    setStack((s) => [...s, { name, params, id: nextId++ }]);
  }, []);
  const pop = useCallback(() => {
    setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));
  }, []);
  const replace = useCallback((name: string, params?: Record<string, unknown>) => {
    setStack((s) => [...s.slice(0, -1), { name, params, id: nextId++ }]);
  }, []);
  const home = useCallback(() => {
    setStack((s) => s.slice(0, 1));
  }, []);

  // 화면마다 자기 키 처리기를 맡긴다. 화면이 사라지면 지운다.
  const register = useCallback((id: number, ref: { current: KeyHandler | null }) => {
    handlers.current.set(id, ref);
    return () => {
      handlers.current.delete(id);
    };
  }, []);

  useEffect(() => {
    bindDispatch((e) => {
      const handled = handlers.current.get(topRef.current.id)?.current?.(e);
      if (handled || e.type !== 'down') return;
      if (e.key === 'softRight') pop();
      else if (e.key === 'end') home();
    });
  }, [bindDispatch, pop, home]);

  const watcherNav = useMemo(() => ({ push, pop, replace, home, route: top, focused: false, topName: top.name }), [push, pop, replace, home, top]);

  return (
    <>
      {stack.map((entry, i) => {
        const Screen = screens[entry.name];
        const focused = i === stack.length - 1;
        return (
          // 아래 화면은 숨기기만 하고 살려 둔다. key로 화면마다 따로 그려 상태가 섞이지 않게 한다.
          <View key={entry.id} style={[StyleSheet.absoluteFill, !focused && styles.hidden]} pointerEvents="none">
            <ScreenScope entry={entry} focused={focused} topName={top.name} nav={{ push, pop, replace, home }} register={register}>
              <Screen />
            </ScreenScope>
          </View>
        );
      })}
      <NavContext.Provider value={watcherNav}>{children}</NavContext.Provider>
    </>
  );
}

type ScopeProps = {
  entry: Entry;
  focused: boolean;
  topName: string;
  nav: Pick<Nav, 'push' | 'pop' | 'replace' | 'home'>;
  register: (id: number, ref: { current: KeyHandler | null }) => () => void;
  children: ReactNode;
};

function ScreenScope({ entry, focused, topName, nav, register, children }: ScopeProps) {
  const { push, pop, replace, home } = nav;
  const handler = useRef<KeyHandler | null>(null);
  useEffect(() => register(entry.id, handler), [register, entry.id]);
  const value = useMemo(() => ({ push, pop, replace, home, route: entry, focused, topName }), [push, pop, replace, home, entry, focused, topName]);
  return (
    <NavContext.Provider value={value}>
      <HandlerContext.Provider value={handler}>{children}</HandlerContext.Provider>
    </NavContext.Provider>
  );
}

const styles = StyleSheet.create({
  hidden: { display: 'none' },
});
