// 界面语言清单：与 readernew 的语言集对齐（11 种）。
// 语言名一律用该语言的「自称」，不进语言包、不翻译（任何界面语言下用户都认得）。
// value 直接使用 i18next 的语言码（历史值 zh-CN / en-US 通过 normalizeLanguage 兼容）。

export type LanguageOption = {
  value: string
  label: string
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { value: 'zh', label: '简体中文' },
  { value: 'zh-Hant', label: '繁體中文' },
  { value: 'en', label: 'English' },
  { value: 'ja', label: '日本語' },
  { value: 'ko', label: '한국어' },
  { value: 'ru', label: 'Русский' },
  { value: 'fr', label: 'Français' },
  { value: 'pt', label: 'Português' },
  { value: 'th', label: 'ไทย' },
  { value: 'bo', label: 'བོད་སྐད' },
  { value: 'ug', label: 'ئۇيغۇرچە' },
]

export const SUPPORTED_LANGUAGES: string[] = LANGUAGE_OPTIONS.map((o) => o.value)

export const DEFAULT_LANGUAGE = 'en'

/** 把任意语言码（zh-CN / zh-TW / en-US / pt_BR / ja …）归一到 11 种之一 */
export function normalizeLanguage(language?: string): string {
  if (!language) return DEFAULT_LANGUAGE
  const value = language.toLowerCase().replace(/_/g, '-')
  if (value.startsWith('zh')) {
    if (
      value.includes('hant') ||
      value.includes('tw') ||
      value.includes('hk') ||
      value.includes('mo')
    ) {
      return 'zh-Hant'
    }
    return 'zh'
  }
  if (value.startsWith('en')) return 'en'
  if (value.startsWith('ja')) return 'ja'
  if (value.startsWith('ko')) return 'ko'
  if (value.startsWith('ru')) return 'ru'
  if (value.startsWith('fr')) return 'fr'
  if (value.startsWith('pt')) return 'pt'
  if (value.startsWith('th')) return 'th'
  if (value.startsWith('bo') || value.startsWith('ti')) return 'bo'
  if (value.startsWith('ug')) return 'ug'
  return DEFAULT_LANGUAGE
}

/** <html lang> 属性值（影响读屏发音与 CJK 字体回退） */
export function htmlLang(language: string): string {
  switch (normalizeLanguage(language)) {
    case 'zh':
      return 'zh-CN'
    case 'zh-Hant':
      return 'zh-TW'
    case 'bo':
      return 'bo'
    case 'ug':
      return 'ug'
    default:
      return normalizeLanguage(language)
  }
}
