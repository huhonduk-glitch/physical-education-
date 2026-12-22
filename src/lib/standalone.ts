/**
 * 자세 분석만 따로 여는 페이지(/motion/, 2026-12-22 교사 요청 '체대입시 상담 앱 · 학생 앱에도').
 * 이용 안내 · PIN · 학생 명렬(저장소) 없이 열리므로, 이 페이지에서는 기기 저장소(db)를 건드리지 않는다.
 */
export const STANDALONE = typeof location !== 'undefined' && location.pathname.includes('/motion/')
