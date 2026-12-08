// 메뉴(대기화면에서 메뉴 키로): 문자 쓰기, 받은·보낸문자함, 일기장, 사용법, 설정. 안 읽은 문자가 있으면 받은문자함 옆에 표시.
import { useContext, useState } from 'react';
import { arrivedLetters, loadLetters } from '../data/store';
import { DevContext } from '../dev';
import NumberMenu from '../lcd/NumberMenu';
import { useFocus, useNav } from '../nav/Navigator';

export default function MainMenu() {
  const nav = useNav();
  const dev = useContext(DevContext);
  const [unread, setUnread] = useState(0);

  useFocus(() => {
    loadLetters().then((all) => setUnread(arrivedLetters(all, new Date()).filter((l) => !l.read).length));
  });

  return (
    <NumberMenu
      title="메뉴"
      items={[
        { label: '문자 쓰기', onSelect: () => nav.push('compose') },
        { label: unread ? `받은문자함 새${unread}` : '받은문자함', onSelect: () => nav.push('inbox') },
        { label: '보낸문자함', onSelect: () => nav.push('outbox') },
        { label: '일기장', onSelect: () => nav.push('diary') },
        { label: '사용법', onSelect: () => nav.push('help') },
        { label: '설정', onSelect: () => nav.push('settings') },
        { label: '기기 시험', onSelect: dev.openRiskTest },
      ]}
    />
  );
}
