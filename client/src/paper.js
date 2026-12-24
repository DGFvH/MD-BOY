// Which paper a place uses: Letter in the United States, Canada and a few countries more; A4 elsewhere.
export const usesLetter = (locale = '') => /-(US|CA|MX|PH|CL|CO|VE|PR)\b/i.test(locale);
