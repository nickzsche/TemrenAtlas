import { labels } from './library.js'
import { checkPlan } from './brief.js'

// Only consume a command if every word fits. Complex text stays intact for GPT.
const fold = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('ı', 'i')
    .replace(/['’]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
const names = new Map(
  labels.flatMap((name, k) => (k < 9 || k >= 16 ? [[fold(name), k]] : [])),
)
for (const [label, variants] of Object.entries({
  Ajan: ['agent', 'yapay zeka ajani', 'ai agent', 'bot', 'temren ajani'],
  Hafıza: ['bellek', 'hafiza modulu', 'kalici hafiza', 'yerel hafiza'],
  Bilgisayar: ['pc', 'laptop', 'cihaz', 'uc cihaz'],
  Dosyalar: ['dosya', 'klasor', 'dosya izleme'],
  Sunucu: ['server', 'casper'],
  Veritabanı: ['veri tabani', 'database', 'db', 'sql'],
  'Yapay zekâ': ['gpt', 'gpt-6', 'llm', 'beyin', 'ai', 'karar merkezi'],
  'Bulut modeli': ['bedrock', 'aws bedrock'],
  Yönetici: ['admin', 'kullanici', 'insan'],
  'Güvenlik duvarı': ['firewall'],
  Bildirim: ['uyari bildirimi', 'notification'],
  'E-posta': ['eposta', 'mail', 'email'],
  Tarama: ['antivirus', 'virus tarama'],
  'Yerel model': ['yerel llm', 'qwen'],
  Bulut: ['cloud', 'aws'],
  Telefon: ['mobil cihaz', 'mobil'],
  Kod: ['api'],
  'Web sitesi': ['web', 'site'],
})) {
  const k = labels.indexOf(label)
  if (k >= 0) for (const alias of variants) names.set(alias, k)
}
// Keep the original spelling of names, even when matching accent-free Turkish.
function namedPart(input) {
  const words = input
    .replace(/[.,;:!?"“”«»]+/gu, ' ')
    .trim()
    .split(/\s+/)
  const text = fold(words.join(' '))
    .replace(
      /^(?:(?:simdi|lutfen|ilk olarak|once|oncelikle|baslangicta|bir de|buna|yeni|bir tane|bir) )+/,
      '',
    )
    .replace(
      / (?:oncelikle |once |ilk olarak )?(?:oradan |buradan |ondan |bununla |onunla |ordan |burdan )?baslayalim$/,
      '',
    )
    .replace(
      / (?:olsun|koyalim|ekle|olustur|olusturalim|koy|ekleyelim|yap|adlandir|diye adlandir|olacak)$/,
      '',
    )
  const after = text.match(
    /^(.+?)(?: olacak| var| olsun| olusturalim| koy| ekle)? (?:ve )?(?:ismi|adi|isminde|ismini|adini) (.+)$/,
  )
  const before = text.match(
    /^(.+?) (?:isimli|adli|isminde|adinda|diye) (?:yeni )?(?:bir )?(.+)$/,
  )
  if (!after && !before) return null
  const [kind, name] = after ? [after[1], after[2]] : [before[2], before[1]]
  const k =
    names.get(kind) ??
    names.get(kind.replace(/(?:miz|muz)$/, '')) ??
    names.get(
      kind.replace(
        /(?:imiz|umuz|imizda|imizin|umuzun|imizdan|miz|muz|in|un|i|u)$/,
        '',
      ),
    )
  if (
    k === undefined ||
    !name ||
    name.length > 64 ||
    name.split(' ').length > 4 ||
    /\b(?:ve|sonra|ardindan|ama|eger|buna|bagla|baglansin|ekle|olmasin|gondersin|istemiyorum|degil|olacak|olsun|sil)\b/.test(
      name,
    )
  )
    return null
  const count = name.split(' ').length
  const first = words.findIndex(
    (_, i) => fold(words.slice(i, i + count).join(' ')) === name,
  )
  if (first < 0) return null
  const title = words
    .slice(first, first + count)
    .join(' ')
    .replace(/^['’]|['’]$/g, '')
  if (!title) return null
  return {
    icon: k,
    title: title[0].toLocaleUpperCase('tr') + title.slice(1),
    description: labels[k],
  }
}

function parsePart(value) {
  let t = fold(value).replace(
    /^(?:(?:lutfen|simdi|ardindan|sonra|sonrasinda|oncelikle|baslangicta|once|ilk olarak|ilk basta|ilk|buraya|oraya|da|de|ve|yeni|bir tane|bir|1|buna|bu ajana|ajana|bu ajanin yanina|bunun yanina|bunun arkasina|ona|yanina|devamina|bunun altina|altina|sonuna|bir de) +)+/,
    '',
  )
  t = t.replace(
    / (?:ekle|ekleyelim|ekler misin|koy|koyalim|koyar misin|olustur|ciz|bagla|baglayalim|olsun|gelsin|yerlestir|yap|eklesene|koysana)(?: lutfen)?$/,
    '',
  )
  const amount = t.match(/^(iki|uc|dort|[2-9]) (?:tane )?/)
  if (amount) t = t.slice(amount[0].length)
  const count = amount
    ? { iki: 2, uc: 3, dort: 4 }[amount[1]] || Number(amount[1])
    : 1
  const k = names.get(t) ?? names.get(t.replace(/(?:yi|yu|i|u|lar|ler)$/, ''))
  if (k === undefined) return null
  return Array.from({ length: count }, (_, i) => ({
    icon: k,
    title: labels[k] + (count > 1 ? ' ' + (i + 1) : ''),
    description: '',
  }))
}

export function localPlan(input, base, anchor) {
  const target = input
    .trim()
    .match(/^([^\n,]+?)['’](?:y?[ae]|n[iıuü]n)\s+(.+)$/iu)
  if (target) {
    const hits = base.nodes.filter((n) => fold(n.title) === fold(target[1]))
    if (hits.length === 1) {
      anchor = hits[0].id
      input = target[2]
    }
  }
  const named = namedPart(input)
  if (named)
    return checkPlan(
      {
        nodes: [{ ...named, id: 'A1' }],
        edges: anchor ? [{ from: anchor, to: 'A1', label: '' }] : [],
      },
      base,
      anchor,
    )
  const steps = input
    .trim()
    .split(/(?:[.!;\n]+|\s*(?:->|→)\s*|,?\s+(?:sonra|ardından)\s+)/i)
    .map((s) => s.trim())
    .filter(Boolean)
  if (!steps.length) return null
  const nodes = [],
    edges = []
  let parents = anchor ? [anchor] : []
  for (const step of steps) {
    const namedStep = namedPart(step)
    if (namedStep) {
      const id = 'A' + (nodes.length + 1)
      nodes.push({ ...namedStep, id })
      for (const from of parents) edges.push({ from, to: id, label: '' })
      parents = [id]
      continue
    }
    const next = []
    for (const part of step.split(/\s*(?:,|\+)\s*|\s+ve\s+/i)) {
      const parsed = parsePart(part)
      if (!parsed) return null
      for (const d of parsed) {
        const id = 'A' + (nodes.length + 1)
        nodes.push({ ...d, id })
        for (const from of parents) edges.push({ from, to: id, label: '' })
        next.push(id)
      }
    }
    parents = next
  }
  if (nodes.length > 12 || edges.length > 24) return null
  return checkPlan({ nodes, edges }, base, anchor)
}
