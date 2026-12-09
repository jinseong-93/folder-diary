// 화면 이름과 부품을 잇는 표. 새 화면은 여기에 더한다.
import type { ComponentType } from 'react';
import About from './About';
import Arrival from './Arrival';
import Calendar from './Calendar';
import Compose from './Compose';
import Diary from './Diary';
import DiaryEntryView from './DiaryEntryView';
import DiaryList from './DiaryList';
import DiarySaved from './DiarySaved';
import Done from './Done';
import Help from './Help';
import Idle from './Idle';
import Inbox from './Inbox';
import LetterView from './LetterView';
import LockedView from './LockedView';
import MainMenu from './MainMenu';
import Outbox from './Outbox';
import PinSetup from './PinSetup';
import Sending from './Sending';
import Settings from './Settings';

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
  diaryList: DiaryList,
  diaryEntry: DiaryEntryView,
  diarySaved: DiarySaved,
  calendar: Calendar,
  arrival: Arrival,
  help: Help,
  settings: Settings,
  pinSetup: PinSetup,
  about: About,
  done: Done,
};

export const ROOT_SCREEN = 'idle';
