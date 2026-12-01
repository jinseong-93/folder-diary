// 액정 안 화면 쌓기: 맨 위 화면만 그리고, 키 입력은 맨 위 화면에 먼저 보낸다.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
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
  route: Route;
};

const NavContext = createContext<Nav | null>(null);
const HandlerContext = createContext<{ current: KeyHandler | null } | null>(null);

export function useNav() {
  const nav = useContext(NavContext);
  if (!nav) throw new Error('useNav는 Navigator 안에서만 쓴다');
  return nav;
}

/** 지금 화면의 키 처리기를 등록한다. 매 렌더의 최신 함수가 쓰인다. */
export function useKeys(handler: KeyHandler) {
  const ref = useContext(HandlerContext);
  if (!ref) throw new Error('useKeys는 Navigator 안에서만 쓴다');
  useEffect(() => {
    ref.current = handler;
  });
}

type Props = {
  screens: Record<string, ComponentType>;
  root: string;
  /** 키 이벤트를 화면에 넘겨줄 함수를 받는다 */
  bindDispatch: (dispatch: (e: KeyEvent) => void) => void;
};

export default function Navigator({ screens, root, bindDispatch }: Props) {
  const [stack, setStack] = useState<Route[]>([{ name: root }]);
  const handlerRef = useRef<KeyHandler | null>(null);
  const top = stack[stack.length - 1];

  const push = useCallback((name: string, params?: Record<string, unknown>) => {
    handlerRef.current = null;
    setStack((s) => [...s, { name, params }]);
  }, []);
  const pop = useCallback(() => {
    handlerRef.current = null;
    setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));
  }, []);
  const replace = useCallback((name: string, params?: Record<string, unknown>) => {
    handlerRef.current = null;
    setStack((s) => [...s.slice(0, -1), { name, params }]);
  }, []);
  const home = useCallback(() => {
    handlerRef.current = null;
    setStack((s) => s.slice(0, 1));
  }, []);

  const nav = useMemo(() => ({ push, pop, replace, home, route: top }), [push, pop, replace, home, top]);

  useEffect(() => {
    bindDispatch((e) => {
      const handled = handlerRef.current?.(e);
      if (handled || e.type !== 'down') return;
      if (e.key === 'softRight') pop();
      else if (e.key === 'end') home();
    });
  }, [bindDispatch, pop, home]);

  const Screen = screens[top.name];
  return (
    <NavContext.Provider value={nav}>
      <HandlerContext.Provider value={handlerRef}>
        {/* key로 화면마다 새로 그려 상태가 섞이지 않게 한다 */}
        <Screen key={`${stack.length}-${top.name}`} />
      </HandlerContext.Provider>
    </NavContext.Provider>
  );
}
