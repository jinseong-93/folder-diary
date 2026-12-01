// 화면 이름과 부품을 잇는 표. 새 화면은 여기에 더한다.
import type { ComponentType } from 'react';
import { LcdInverseLine, SoftKeys } from '../lcd/Lcd';
import MainMenu from './MainMenu';

function Placeholder({ title }: { title: string }) {
  return (
    <>
      <LcdInverseLine line={0} text={title} />
      <SoftKeys right="뒤로" />
    </>
  );
}

export const SCREENS: Record<string, ComponentType> = {
  menu: MainMenu,
  compose: () => <Placeholder title="문자 쓰기" />,
  outbox: () => <Placeholder title="보낸문자함" />,
};

export const ROOT_SCREEN = 'menu';
