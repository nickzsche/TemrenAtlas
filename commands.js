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
function parsePart(value) {
  let t = fold(value).replace(
    /^(?:(?:lutfen|simdi|ardindan|sonra|sonrasinda|oncelikle|baslangicta|once|ilk olarak|ilk basta|ilk|buraya|oraya|da|de|ve|yeni|bir tane|bir|1|buna|bunun yanina|bunun arkasina|ona|yanina|devamina|bunun altina|altina|sonuna|bir de) +)+/,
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
