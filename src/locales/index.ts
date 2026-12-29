import { computed } from 'vue'
import { createI18n } from 'vue-i18n'
import en from './en'
import fa from './fa'
import vi from './vi'
import zhcn from './zhcn'
import zhtw from './zhtw'
import ru from './ru'

export const i18n = createI18n({
  legacy: false,
  locale: localStorage.getItem("locale") ?? 'en',
  fallbackLocale: 'en',
  messages: {
    en: en,
    fa: fa,
    vi: vi,
    zhHans: zhcn,
    zhHant: zhtw,
    ru: ru
  },
})

const docLangMap: Record<string, string> = { zhHans: 'zh-Hans', zhHant: 'zh-Hant' }

export const toDocumentLang = (l: string): string => docLangMap[l] ?? l

// Screen readers pick their voice from the page language, and index.html can
// only say "en".
document.documentElement.lang = toDocumentLang(i18n.global.locale.value)

export const intlLocale = computed(() => {
  const l = i18n.global.locale.value
  switch (l) {
    case "zhHans":
      return "zh-cn"
    case "zhHant":
      return "zh-tw"
    default:
      return l
  }
})

export const locale = intlLocale.value

export const languages = [
  { title: 'English', value: 'en' },
  { title: 'فارسی', value: 'fa' },
  { title: 'Tiếng Việt', value: 'vi' },
  { title: '简体中文', value: 'zhHans' },
  { title: '繁體中文', value: 'zhHant' },
  { title: 'Русский', value: 'ru' },
]
