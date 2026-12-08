// 자동 생성 파일. 직접 고치지 말고 scripts/make-lcd-themes.py를 실행한다.
// 액정 안쪽 칸(폰 그림 1도트 단위), 그늘 칸 [x, y, 길이, 그늘 번호], 테마별 색.

export const LCD_INNER = {"x": 13, "y": 22, "w": 60, "h": 40};
export const LCD_SHADE_RUNS: [number, number, number, number][] = [[13, 22, 1, 1], [14, 22, 59, 0], [13, 23, 1, 0], [72, 23, 1, 0], [13, 61, 1, 2], [72, 61, 1, 2]];
export type LcdTheme = { name: string; screen: string; ink: string; inverse: string; shades: string[] };
export const LCD_THEMES: Record<string, LcdTheme> = {"green": {"name": "연두", "screen": "#c8c55e", "ink": "#34420e", "inverse": "#e8ee8c", "shades": ["#989744", "#9f9d4a", "#a6a442"]}, "blue": {"name": "파랑", "screen": "#7fb4cc", "ink": "#0f2b42", "inverse": "#d9eff8", "shades": ["#5f8799", "#658fa2", "#648ea1"]}, "amber": {"name": "주황", "screen": "#e0a24a", "ink": "#472407", "inverse": "#fde7bd", "shades": ["#a87937", "#b2803b", "#b1803a"]}, "mono": {"name": "흑백", "screen": "#c3c8bc", "ink": "#25272b", "inverse": "#eef1ea", "shades": ["#92968d", "#9b9f95", "#9a9e94"]}};
