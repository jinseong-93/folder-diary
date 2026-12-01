// 처음 화면(0단계): 문자 쓰기와 보낸문자함으로 가는 번호 메뉴.
import { useContext } from 'react';
import { DevContext } from '../dev';
import NumberMenu from '../lcd/NumberMenu';
import { useNav } from '../nav/Navigator';

export default function MainMenu() {
  const nav = useNav();
  const dev = useContext(DevContext);
  return (
    <NumberMenu
      title="메뉴"
      back={false}
      items={[
        { label: '문자 쓰기', onSelect: () => nav.push('compose') },
        { label: '보낸문자함', onSelect: () => nav.push('outbox') },
        { label: '사용법', onSelect: () => nav.push('help') },
        { label: '기기 시험', onSelect: dev.openRiskTest },
      ]}
    />
  );
}
