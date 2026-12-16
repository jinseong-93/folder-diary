// 숫자 키 옆 글자마다 잰 잉크 상자가 있는지 확인한다. 없으면 폰 화면이 통째로 멈춘다(기호 ] 빠짐, 2026-12-08).
import { KEY_LABELS, labelBand } from '../keyLabels';
import { LABEL_INK } from '../keyLabels.generated';

test('key_labels_measured 모든 키 글자를 잰 값이 있다 (없으면 python3 scripts/gen-key-labels.py)', () => {
  const missing = Object.entries(KEY_LABELS).flatMap(([mode, keys]) =>
    Object.values(keys).flatMap((lines) => (lines ?? []).filter((l) => l !== 'DOT' && !LABEL_INK[l]).map((l) => `${mode}:${l}`)),
  );
  expect(missing).toEqual([]);
});

// 키마다 잉크를 따로 가운데 맞췄더니 pqrs가 위로 뜨고 _와 -가 똑같아 보였다(2026-12-16). 모드마다 같은 띠에 앉힌다.
test('key_labels_baseline 한 모드의 글자는 같은 띠 안에서 제 높이에 앉는다', () => {
  for (const keys of Object.values(KEY_LABELS)) {
    const lines = Object.values(keys).filter((l): l is string[] => !!l);
    const [top, h] = labelBand(lines);
    for (const l of lines) {
      if (l.length !== 1 || l[0] === 'DOT') continue;
      const ink = LABEL_INK[l[0]];
      expect(ink[2]).toBeGreaterThanOrEqual(top);
      expect(ink[2] + ink[3]).toBeLessThanOrEqual(top + h);
    }
  }
  // 띠 안에서 _는 -보다 아래에 찍힌다
  expect(LABEL_INK['_'][2]).toBeGreaterThan(LABEL_INK['-'][2]);
});
