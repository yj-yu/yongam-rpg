// 한국어 / 영어 (?lang=en)
const q = new URLSearchParams(location.search).get('lang');
export const LANG = q === 'en' ? 'en' : 'ko'; // 기본은 한국어, 영어 화면은 ?lang=en
export const L = (ko, en) => (LANG === 'en' ? en : ko);
document.documentElement.lang = LANG;
