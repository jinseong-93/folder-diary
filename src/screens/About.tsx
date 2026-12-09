// 정보: 앱 버전, 저장 위치 안내, 갈무리 글꼴 라이선스 고지(SIL OFL 1.1). 설정 맨 아래에서 연다.
import appJson from '../../app.json';
import { TEXT_WIDTH } from '../lcd/Lcd';
import TextPage from '../lcd/TextPage';
import { wrapText } from '../text/measure';

/** 문단 묶음. 묶음 안 줄은 붙여 쓰고, 묶음 사이에 빈 줄 */
export const ABOUT_SECTIONS = [
  [`80바이트 일기 ${appJson.expo.version}`],
  ['일기와 문자는 이 아이폰에만 저장되고 어디로도 보내지 않습니다.'],
  // 줄 중간에서 끊기지 않게 짧게 나눴다 (큰 글자 폭 83에도 들어감. 전문과 주소는 글꼴 파일 안에 있다)
  ['글꼴: 갈무리 Galmuri', '(c) 2019-2025', 'Lee Minseo', 'SIL Open Font', 'License 1.1'],
  ['폰 그림, 아이콘, 버튼음은 이 앱을 위해 만들었습니다.'],
];

export default function About() {
  const lines = ABOUT_SECTIONS.flatMap((sec, i) => [...(i > 0 ? [''] : []), ...sec.flatMap((t) => wrapText(t, TEXT_WIDTH))]);
  return <TextPage title="정보" lines={lines} />;
}
