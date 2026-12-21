// Filtr chroni kartki i profile przed znanymi wulgaryzmami i wyzwiskami.
// Rozpoznaje proste maskowanie tych słów, ale nie każdą obraźliwą treść.
const roots = [
  'kurew', 'chuj', 'huj', 'pizd', 'kutas', 'dziwk', 'sukinsyn', 'cwel', 'szmaciar',
  'debil', 'idiot', 'kretyn', 'imbecyl', 'frajer', 'palant', 'lajdak', 'bydlak', 'tepak',
  'glupek', 'glupk', 'glupc', 'gnoj', 'scierwo', 'smieciu', 'fiut',
  'fuck', 'motherfuck', 'shit', 'bullshit', 'bitch', 'bastard', 'cunt', 'whore', 'slut',
  'asshole', 'dumbass', 'jackass', 'dickhead', 'wanker', 'twat', 'moron', 'stupid', 'loser', 'retard',
].map(collapseLetters)

// Typowe przedrostki oraz konkretne końcówki tam, gdzie sam rdzeń jest zbyt szeroki.
// Dzięki temu przechodzą np. „sukienka”, „dupleks” i „Dickens”.
const wordPatterns = [
  /^(?:s|w|wy|za|roz)?kurw/,
  /^(?:do|na|od|po|prze|przy|roz|u|w|wy|z|za)?jeb/,
  /^(?:do|na|od|po|prze|przy|roz|s|u|w|wy|za)?pierd[ao]l/,
  /^gown(?:[oaeu]|om|ami|ach|i\w*)$/,
  /^suk(?:[aeio]|om|ami|ach)$/,
  /^dup(?:[aeyo]|ie|ek|k\w*|sk\w*|cz\w*)$/,
  /^cip(?:[aeyo]|ie|k\w*)$/,
  /^szmat(?:[aeyo]|om|ami|ach)$/,
  /^dicks?$/,
  /^cocks?$/,
  /^pus(?:y|ies)$/,
]

const substitutions: Record<string, string> = {
  '0': 'o', '1': 'i', '!': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't',
}

function decode(text: string) {
  return text.replace(/[013457!@$]/g, (char) => substitutions[char])
}

function collapseLetters(word: string) {
  return word.replace(/([a-z])\1+/g, '$1')
}

function isBlocked(word: string) {
  // Po skróceniu powtórzeń angielskie „ass” zlałoby się z polskim „as”.
  if (/^a+s{2,}$/.test(word)) return true
  const simplified = collapseLetters(word)
  return roots.some((root) => simplified.startsWith(root)) ||
    wordPatterns.some((pattern) => pattern.test(simplified))
}

function checkSpelling(words: string[]) {
  let letters = ''
  // Od końca, żeby „o” przed „k u r w a” nie zasłoniło początku słowa.
  for (let i = words.length - 1; i >= 0; i--) {
    const word = words[i]
    if (collapseLetters(word).length > 1) {
      letters = ''
      continue
    }

    letters = word + letters
    if (isBlocked(letters)) return true
    // Ostatnia litera może być osobnym słowem, np. „z” w „s.u.k.a z ciebie”.
    if (/[aiouwz]$/.test(letters) && isBlocked(letters.slice(0, -1))) return true
  }
  return false
}

function checkWords(text: string) {
  const words = text.match(/\p{L}+/gu) ?? []
  if (words.some(isBlocked) || checkSpelling(words)) return true
  // Separator może rozdzielać także całe sylaby.
  const joined = text.replace(/(?<=[a-z])[.*_-]+(?=[a-z])/g, '')
  return joined !== text && (joined.match(/\p{L}+/gu) ?? []).some(isBlocked)
}

export function containsProfanity(text: string): boolean {
  const plain = text.toLowerCase().normalize('NFD').replace(/[\p{M}\p{Cf}]/gu, '').replace(/ł/g, 'l')
  const decoded = decode(plain)
  if (checkWords(decoded)) return true
  if (plain === decoded) return false

  // Wykrzyknik może kończyć zdanie, np. w „5uk4!”.
  const withoutExclamations = plain.replace(/!+(?=$|[^a-z013457!@$])/g, ' ')
  if (withoutExclamations !== plain && checkWords(decode(withoutExclamations))) return true

  // Znaki na brzegach mogą oddzielać słowa. W środku nie rozcinamy np. „ass1stant”.
  const insideWords = plain.replace(/(?<=[a-z])[013457!@$]+(?=[a-z])/g, decode)
  if (insideWords !== decoded && checkWords(insideWords)) return true

  // Między pojedynczymi literami te same znaki bywają separatorami.
  return insideWords !== plain && checkSpelling(plain.match(/\p{L}+/gu) ?? [])
}
