// The edition being built. english/translate.mjs turns the word below into 'en'.
export const inEnglish = '语言' === 'en'
// English needs more letters for the same content, so length limits are looser there.
export const atMost = n => inEnglish ? Math.round(n * 2.8) : n
// Replies are put together from sentences, and English needs a space between them.
export const spaced = s => inEnglish && s ? String(s).replace(/([a-z0-9)”’][.!?])(?=[A-Z“][a-z’ ])/g, '$1 ') : s
