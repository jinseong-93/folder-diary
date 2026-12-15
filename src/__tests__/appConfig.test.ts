// app.json 검사. 한글 name은 iOS 빌드의 Xcode 이름을 깨뜨린다(2026-12-15 EAS 빌드 실패).
import app from '../../app.json';

describe('app_config', () => {
  it('name은 영문·숫자로 시작하는 ASCII라서 Xcode 프로젝트 이름이 깨지지 않는다', () => {
    expect(app.expo.name).toMatch(/^[A-Za-z][A-Za-z0-9]*$/);
  });
  it('홈 화면 이름은 CFBundleDisplayName으로 따로 정한다', () => {
    expect(app.expo.ios.infoPlist.CFBundleDisplayName).toBe('80바이트 일기');
  });
});
