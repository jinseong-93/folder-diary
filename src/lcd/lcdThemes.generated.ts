// 자동 생성 파일. 직접 고치지 말고 scripts/make-lcd-themes.py를 실행한다.
// 액정 안쪽 칸(폰 그림 1도트 단위), 그늘 칸 [x, y, 길이, 그늘 번호], 테마별 색. LCD_BASE는 폰 그림 그대로인 테마.

export const LCD_BASE = "blue";
export const LCD_INNER = {"x": 14, "y": 19, "w": 100, "h": 76};
export const LCD_SHADE_RUNS: [number, number, number, number][] = [];
export type LcdTheme = { name: string; screen: string; ink: string; inverse: string; shades: string[] };
export const LCD_THEMES: Record<string, LcdTheme> = {"blue": {"name": "파랑", "screen": "#8fd3f5", "ink": "#0b2a4f", "inverse": "#e3f6ff", "shades": []}, "green": {"name": "연두", "screen": "#c8c55e", "ink": "#34420e", "inverse": "#e8ee8c", "shades": []}, "amber": {"name": "주황", "screen": "#e0a24a", "ink": "#472407", "inverse": "#fde7bd", "shades": []}, "mono": {"name": "흑백", "screen": "#c3c8bc", "ink": "#25272b", "inverse": "#eef1ea", "shades": []}};
