// 화면 이름과 부품을 잇는 표. 새 화면은 여기에 더한다.
import type { ComponentType } from 'react';
import Arrival from './Arrival';
import Compose from './Compose';
import Diary from './Diary';
import DiaryEntryView from './DiaryEntryView';
import Help from './Help';
import Idle from './Idle';
import Inbox from './Inbox';
import LetterView from './LetterView';
import LockedView from './LockedView';
import MainMenu from './MainMenu';
import Outbox from './Outbox';
import Sending from './Sending';

export const SCREENS: Record<string, ComponentType> = {
  idle: Idle,
  menu: MainMenu,
  compose: Compose,
  sending: Sending,
  inbox: Inbox,
  letter: LetterView,
  outbox: Outbox,
  locked: LockedView,
  diary: Diary,
  diaryEntry: DiaryEntryView,
  arrival: Arrival,
  help: Help,
};

export const ROOT_SCREEN = 'idle';
