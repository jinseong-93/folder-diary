// 설정: 키보드, 도착 알림, 수신음, 액정 색. 고를 때마다 다음 값으로 바뀌고 바로 저장된다.
import { syncArrivalNotices } from '../arrival/notify';
import { setSetting, useSettings } from '../data/settings';
import { previewRingtone, RINGTONES } from '../feedback';
import { LCD_THEMES } from '../lcd/lcdThemes.generated';
import NumberMenu from '../lcd/NumberMenu';

const LCD_KEYS = Object.keys(LCD_THEMES);
/** 목록에서 다음 값 (끝이면 처음으로) */
const nextOf = <T,>(list: T[], v: T) => list[(list.indexOf(v) + 1) % list.length];

export default function Settings() {
  const s = useSettings();
  return (
    <NumberMenu
      title="설정"
      items={[
        {
          label: `키보드: ${s.keyboard === 'keypad' ? '키패드' : '요즘'}`,
          onSelect: () => setSetting('keyboard', s.keyboard === 'keypad' ? 'modern' : 'keypad'),
        },
        {
          label: `도착 알림: ${s.notify ? '켜짐' : '꺼짐'}`,
          onSelect: () => {
            setSetting('notify', !s.notify);
            syncArrivalNotices(!s.notify);
          },
        },
        {
          label: `수신음: ${RINGTONES[s.ringtone]?.name ?? RINGTONES[0].name}`,
          onSelect: () => {
            const next = (s.ringtone + 1) % RINGTONES.length;
            setSetting('ringtone', next);
            previewRingtone(next);
          },
        },
        {
          label: `액정 색: ${(LCD_THEMES[s.lcd] ?? LCD_THEMES.green).name}`,
          onSelect: () => setSetting('lcd', nextOf(LCD_KEYS, s.lcd)),
        },
      ]}
    />
  );
}
