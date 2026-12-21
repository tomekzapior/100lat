const NBSP = '\u00a0'

/**
 * Polska typografia dla krótkich tekstów: jednoliterowe spójniki i przyimki
 * nie zostają na końcu wiersza, a ostatnie słowo nie zostaje samo w linii.
 */
export function tidyText(text: string) {
  const bound = text.replace(/(^|\s)([aiouwzAIOUWZ])\s+/g, `$1$2${NBSP}`)
  const lastSpace = bound.lastIndexOf(' ')
  if (bound.split(' ', 4).length < 4) return bound
  return bound.slice(0, lastSpace) + NBSP + bound.slice(lastSpace + 1)
}

function normalizeName(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLocaleLowerCase('pl-PL')
    .replaceAll('ł', 'l')
}

export function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => Array.from(part)[0]?.toLocaleUpperCase('pl-PL'))
    .join('')
}

export function hasDistinctNickname({ name, nickname }: { name: string; nickname: string }) {
  return normalizeName(nickname) !== normalizeName(name.split(/\s+/)[0])
}

export function fourDigits(value: string) {
  return value.replace(/\D/g, '').slice(0, 4)
}
