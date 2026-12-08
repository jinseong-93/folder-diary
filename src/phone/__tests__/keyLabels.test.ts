// 숫자 키 옆 글자마다 잰 잉크 상자가 있는지 확인한다. 없으면 폰 화면이 통째로 멈춘다(기호 ] 빠짐, 2026-12-08).
import { KEY_LABELS } from '../keyLabels';
import { LABEL_INK } from '../keyLabels.generated';

test('key_labels_measured 모든 키 글자를 잰 값이 있다 (없으면 python3 scripts/gen-key-labels.py)', () => {
  const missing = Object.entries(KEY_LABELS).flatMap(([mode, keys]) =>
    Object.values(keys).flatMap((lines) => (lines ?? []).filter((l) => l !== 'DOT' && !LABEL_INK[l]).map((l) => `${mode}:${l}`)),
  );
  expect(missing).toEqual([]);
});
