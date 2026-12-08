// 비밀번호 화면 모양: 제목, 안내 한 줄, 네 칸(누른 만큼 채움), 소프트키. 잠금 화면과 비밀번호 설정이 같이 쓴다.
import { LCD_COLS, LcdBox, LcdInverseLine, LcdText, lineTop, SoftKeys } from '../lcd/Lcd';
import { textWidth } from '../text/measure';
import { PIN_LEN } from './pin';

const BOX = 7;
const GAP = 5;

export default function PinView({ title, message, count, left, right }: { title: string; message: string; count: number; left?: string; right?: string }) {
  const w = PIN_LEN * BOX + (PIN_LEN - 1) * GAP;
  const x0 = Math.round((LCD_COLS - w) / 2);
  const y = lineTop(2) + 2;
  return (
    <>
      <LcdInverseLine line={0} text={title} />
      <LcdText x={Math.round((LCD_COLS - textWidth(message)) / 2)} y={lineTop(1)}>
        {message}
      </LcdText>
      {Array.from({ length: PIN_LEN }, (_, i) => {
        const x = x0 + i * (BOX + GAP);
        // 누른 칸은 꽉 채우고, 남은 칸은 테두리만 (실제 숫자는 보여 주지 않는다)
        return i < count ? (
          <LcdBox key={i} x={x} y={y} w={BOX} h={BOX} />
        ) : (
          <LcdBox key={i} x={x} y={y} w={BOX} h={BOX} color="transparent">
            <LcdBox x={0} y={0} w={BOX} h={1} />
            <LcdBox x={0} y={BOX - 1} w={BOX} h={1} />
            <LcdBox x={0} y={0} w={1} h={BOX} />
            <LcdBox x={BOX - 1} y={0} w={1} h={BOX} />
          </LcdBox>
        );
      })}
      <SoftKeys left={left} right={right} />
    </>
  );
}
