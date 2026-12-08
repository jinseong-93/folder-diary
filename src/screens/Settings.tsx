// 설정: 글 쓰는 키보드를 폰 키패드(천지인)와 요즘 키보드 중에서 고른다. 고르면 바로 저장된다.
import { setKeyboard, useKeyboard } from '../data/settings';
import NumberMenu from '../lcd/NumberMenu';

export default function Settings() {
  const keyboard = useKeyboard();
  return (
    <NumberMenu
      title="설정"
      items={[
        {
          label: keyboard === 'keypad' ? '키보드: 키패드' : '키보드: 요즘',
          onSelect: () => setKeyboard(keyboard === 'keypad' ? 'modern' : 'keypad'),
        },
      ]}
    />
  );
}
