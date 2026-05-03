export const STEM_DISPLAY = {
  en: ["Jia · Yang Wood", "Yi · Yin Wood", "Bing · Yang Fire", "Ding · Yin Fire", "Wu · Yang Earth", "Ji · Yin Earth", "Geng · Yang Metal", "Xin · Yin Metal", "Ren · Yang Water", "Gui · Yin Water"],
  zh: ["甲 · 阳木", "乙 · 阴木", "丙 · 阳火", "丁 · 阴火", "戊 · 阳土", "己 · 阴土", "庚 · 阳金", "辛 · 阴金", "壬 · 阳水", "癸 · 阴水"],
  es: ["Jia · madera yang", "Yi · madera yin", "Bing · fuego yang", "Ding · fuego yin", "Wu · tierra yang", "Ji · tierra yin", "Geng · metal yang", "Xin · metal yin", "Ren · agua yang", "Gui · agua yin"],
} as const;

export type ReportLanguage = keyof typeof STEM_DISPLAY;
