export interface ThemeColors {
  mode: 'light' | 'dark';
  /** %60 Dominant Arka Plan */
  background: string;
  /** %30 İkincil Yüzeyler (Kartlar, Bulmaca Hücreleri) */
  surface: string;
  /** Kenarlıklar */
  border: string;
  /** %10 Ana Vurgu */
  primary: string;
  /** Ana vurgu üzerindeki metin */
  primaryText: string;
  /** İkincil Vurgu (Aktif Seçim / İpucu) */
  accent: string;
  /** Seçili bulmaca satırı vurgusu */
  activeRowHighlight: string;
  /** Aktif odaklanılmış tek hücre arka planı */
  activeCellBackground: string;
  /** Boş/Blok bulmaca hücresi */
  blockedCell: string;
  /** Ana metin */
  text: string;
  /** İkincil metin */
  textSecondary: string;
  /** Başarı / Doğru Kelime */
  success: string;
  successBg: string;
  /** Uyarı / İpucu Kullanıldı */
  warning: string;
  warningBg: string;
  /** Hata / Yanlış Harf */
  error: string;
  errorBg: string;
  /** Klavye arka planı ve tuş yüzeyi */
  keyboardBg: string;
  keySurface: string;
  keySpecialSurface: string;
  /** Tab bar */
  tabBarBg: string;
}

/**
 * Aydınlık Tema (Varsayılan — "Akademik Kağıt" Paleti)
 * WCAG AA (minimum 4.5:1) kontrast oranı gözetilerek tanımlanmıştır.
 */
export const LightColors: ThemeColors = {
  mode: 'light',
  background: '#F8F9FA',
  surface: '#FFFFFF',
  border: '#E2E8F0',
  primary: '#1E3A8A',
  primaryText: '#FFFFFF',
  accent: '#0D9488',
  activeRowHighlight: '#CCFBF1',
  activeCellBackground: '#99F6E4',
  blockedCell: '#0F172A',
  text: '#0F172A',
  textSecondary: '#475569',
  success: '#15803D',
  successBg: '#DCFCE7',
  warning: '#B45309',
  warningBg: '#FEF3C7',
  error: '#B91C1C',
  errorBg: '#FEE2E2',
  keyboardBg: '#E2E8F0',
  keySurface: '#FFFFFF',
  keySpecialSurface: '#CBD5E1',
  tabBarBg: '#FFFFFF',
};

/**
 * Karanlık Tema ("Gece Çalışması" Paleti — Otomatik / Manuel Geçiş)
 */
export const DarkColors: ThemeColors = {
  mode: 'dark',
  background: '#0F172A',
  surface: '#1E293B',
  border: '#334155',
  primary: '#38BDF8',
  primaryText: '#0F172A',
  accent: '#2DD4BF',
  activeRowHighlight: '#164E63',
  activeCellBackground: '#0E7490',
  blockedCell: '#020617',
  text: '#F1F5F9',
  textSecondary: '#94A3B8',
  success: '#4ADE80',
  successBg: '#14532D',
  warning: '#FBBF24',
  warningBg: '#451A03',
  error: '#F87171',
  errorBg: '#450A0A',
  keyboardBg: '#0B1120',
  keySurface: '#1E293B',
  keySpecialSurface: '#334155',
  tabBarBg: '#1E293B',
};

export const Typography = {
  bodySize: 15,
  bodyLineHeight: 22.5, // 1.5x
  gridLetterSize: 19,
  gridLetterSpacing: 1,
} as const;
