// 화면 이름과 부품을 잇는 표. 새 화면은 여기에 더한다.
import type { ComponentType } from 'react';
import Compose from './Compose';
import Help from './Help';
import MainMenu from './MainMenu';
import MessageView from './MessageView';
import Outbox from './Outbox';
import Sending from './Sending';

export const SCREENS: Record<string, ComponentType> = {
  menu: MainMenu,
  compose: Compose,
  sending: Sending,
  outbox: Outbox,
  message: MessageView,
  help: Help,
};

export const ROOT_SCREEN = 'menu';
