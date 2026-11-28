export type Lang = 'ar' | 'en';

const LANG_KEY = 'mandob_lang';
const MSG_INTERVAL_KEY = 'mandob_msg_interval';

export function getLang(): Lang {
  const v = localStorage.getItem(LANG_KEY);
  return v === 'en' ? 'en' : 'ar';
}

export function applyLang(lang: Lang) {
  localStorage.setItem(LANG_KEY, lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}

export function t(lang: Lang, ar: string, en: string): string {
  return lang === 'ar' ? ar : en;
}

export function getMsgInterval(): number {
  const n = Number(localStorage.getItem(MSG_INTERVAL_KEY));
  return Number.isFinite(n) && n >= 2 ? n : 5;
}

export function setMsgInterval(seconds: number) {
  localStorage.setItem(MSG_INTERVAL_KEY, String(seconds));
}
