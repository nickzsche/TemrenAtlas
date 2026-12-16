import { localPlan } from './commands'
import React, { useEffect, useRef, useState } from 'react'
import {
  Sparkles,
  NotebookPen,
  X,
  Copy,
  FileText,
  ArrowRight,
  KeyRound,
  Check,
  LoaderCircle,
} from 'lucide-react'
import { Art, node, edge, colors } from './graph'
import { describe, markdown, suggest, gateway } from './brief'

export function extend(b, plan) {
  const known = new Map(b.nodes.map((n, i) => ['N' + (i + 1), n]))
  const columns = new Map(),
    fresh = []
  const right = Math.max(
    0,
    ...b.nodes.map((n) => n.position.x + (n.style.width || 174) + 126),
  )
  const parent = plan.edges.find((e) => known.has(e.from))
  const y0 = parent ? known.get(parent.from).position.y : 0
  const levels = new Map()
  let remaining = [...plan.nodes]
  while (remaining.length) {
    let ready = remaining.filter(
      (n) =>
        !plan.edges.some(
          (e) => e.to === n.id && remaining.some((x) => x.id === e.from),
        ),
    )
    if (!ready.length) ready = [remaining[0]]
    for (const n of ready) {
      const level = Math.max(
        0,
        ...plan.edges
          .filter((e) => e.to === n.id)
          .map((e) => (levels.get(e.from) ?? -1) + 1),
      )
      levels.set(n.id, level)
      if (!columns.has(level)) columns.set(level, [])
      columns.get(level).push(n)
    }
    remaining = remaining.filter((n) => !levels.has(n.id))
  }
  for (const [level, items] of columns)
    items.forEach((n, i) => {
      const a = node(
        n.icon,
        right + level * 310,
        y0 + (i - (items.length - 1) / 2) * 260,
        n.title,
        n.description,
        colors[level % colors.length],
      )
      a.style = { width: 202, height: 194 }
      fresh.push(a)
      known.set(n.id, a)
    })
  // Rotate the new layers into the nearest free margin of the existing drawing.
  let vertical = false
  const origin = parent && known.get(parent.from)
  if (origin && fresh.length) {
    const width = (n) => n.style?.width || 174,
      height = (n) => n.style?.height || 158
    const { x, y } = origin.position
    const left = Math.min(...b.nodes.map((n) => n.position.x))
    const top = Math.min(...b.nodes.map((n) => n.position.y))
    const bottom = Math.max(...b.nodes.map((n) => n.position.y + height(n)))
    const directions = [
      ['right', right - 126 - x - width(origin)],
      ['down', bottom - y - height(origin)],
      ['left', x - left],
      ['up', y - top],
    ]
    const [side] = directions.sort((a, b) => a[1] - b[1])[0]
    vertical = side === 'up' || side === 'down'
    fresh.forEach((n) => {
      const depth = n.position.x - right,
        offset = n.position.y - y0
      if (side === 'left') n.position.x = left - 336 - depth
      if (side === 'down' || side === 'up')
        n.position = {
          x: x + offset,
          y: side === 'down' ? bottom + 132 + depth : top - 326 - depth,
        }
    })
  }
  const links = plan.edges.map((e, i) => {
    const a = known.get(e.from),
      z = known.get(e.to),
      dx = z.position.x - a.position.x,
      dy = z.position.y - a.position.y
    const ports =
      dx === 0 || (vertical && fresh.includes(z))
        ? dy > 0
          ? ['bottom', 'top']
          : ['top', 'bottom']
        : dx > 0
          ? ['right', 'left']
          : ['left', 'right']
    return edge(a.id, z.id, e.label, colors[i % 4], ...ports)
  })
  return { nodes: [...b.nodes, ...fresh], edges: [...b.edges, ...links] }
}
export default function Studio({
  b,
  mode,
  tab,
  close,
  patch,
  checkpoint,
  apply,
  saveMD,
  selected,
}) {
  const [host, connect] = useState(
    () => localStorage.getItem('atlas-gateway') || '',
  )
  const [settings, config] = useState(false)
  const [direct, instant] = useState(true)
  const [recent, record] = useState([])
  const input = useRef()

  const savedAnchor = useRef(b.resume)
  const [draft, setDraft] = useState(
    () => new URLSearchParams(location.hash.slice(1)).get('atlas') || host,
  )
  const [prompt, write] = useState(''),
    [anchor, start] = useState(selected || b.resume || ''),
    [auto, automatic] = useState(false)
  const [result, preview] = useState(null),
    [busy, work] = useState(false),
    [msg, notice] = useState('')
  const timer = useRef(),
    pending = useRef(),
    out = useRef(),
    latest = useRef()
  const base = describe(b),
    signature = JSON.stringify([base, b.nodes.map((n) => n.id)])
  const index = b.nodes.findIndex((n) => n.id === anchor)
  const focus = index < 0 ? '' : 'N' + (index + 1)
  const names = new Map(
    [...base.nodes, ...(result?.plan.nodes || [])].map((n) => [
      n.id,
      n.title || n.id,
    ]),
  )
  useEffect(() => {
    async function attach() {
      const address = new URLSearchParams(location.hash.slice(1)).get('atlas')
      if (!address) return
      try {
        gateway(address)
        setDraft(address)
        const digest = await crypto.subtle.digest(
          'SHA-256',
          new TextEncoder().encode(address),
        )
        const hex = Array.from(new Uint8Array(digest), (i) =>
          i.toString(16).padStart(2, '0'),
        ).join('')
        if (hex !== import.meta.env.VITE_ATLAS_GATEWAY_HASH) {
          config(true)
          return
        }
        localStorage.setItem('atlas-gateway', address)
        connect(address)
        config(false)
        window.history.replaceState(
          null,
          '',
          location.pathname + location.search,
        )
      } catch {
        config(true)
      }
    }
    function syncHost(e) {
      if (e.key !== 'atlas-gateway') return
      const next = e.newValue || ''
      try {
        gateway(next)
      } catch {
        return
      }
      cancel()
      connect(next)
      setDraft(next)
      notice('')
    }
    attach()
    window.addEventListener('storage', syncHost)
    window.addEventListener('hashchange', attach)
    return () => {
      window.removeEventListener('hashchange', attach)
      window.removeEventListener('storage', syncHost)
    }
  }, [])
  useEffect(() => {
    if (savedAnchor.current !== b.resume) {
      savedAnchor.current = b.resume
      start(b.nodes.some((n) => n.id === b.resume) ? b.resume : selected || '')
    }
  }, [b.resume])
  function place(plan, source) {
    const next = extend(b, plan)
    const extra = next.nodes.slice(b.nodes.length)
    const last = extra.at(-1)
    const endpoint = last?.id || anchor
    apply({ ...next, resume: endpoint })
    start(endpoint)
    record((rows) =>
      [
        {
          label: prompt.trim(),
          source,
          ids: extra.map((x) => x.id),
          wires: next.edges.slice(b.edges.length).map((x) => x.id),
        },
        ...rows,
      ].slice(0, 5),
    )

    reset()
    write('')
    requestAnimationFrame(() => input.current?.focus({ preventScroll: true }))
  }
  function cancel() {
    clearTimeout(timer.current)
    pending.current?.abort()
    pending.current = null
    work(false)
  }
  function reset() {
    cancel()
    preview(null)
    notice('')
  }
  useEffect(
    () => () => {
      clearTimeout(timer.current)
      pending.current?.abort()
    },
    [],
  )
  useEffect(() => {
    reset()
  }, [signature, mode])
  async function ask(idle = false) {
    cancel()
    if (!prompt.trim()) return
    let quick
    try {
      quick = localPlan(prompt, base, focus)
    } catch {
      notice('Bu adımı daha küçük parçalara ayır.')
      return
    }
    if (quick) {
      if (direct) place(quick, 'Yerel')
      else preview({ plan: quick, signature, source: 'Yerel' })
      return
    }
    if (idle && (!auto || prompt.trim().length < 8)) {
      if (missingHost && prompt.trim().length >= 8)
        notice(
          'Bu tarifi yerelde anlayamadım. GPT için Atlas - GPT kısayolunu aç veya kısa bir komut yaz.',
        )
      return
    }

    const currentHost = host
    if (!currentHost && location.hostname === 'akis.zerosixlab.com') {
      notice(
        'Kısa komutlar çalışıyor. Bu tarif için masaüstünden Atlas - GPT kısayolunu aç. Sonra bu sekmede Enter’a bas.',
      )
      return
    }
    const controller = new AbortController()
    pending.current = controller
    work(true)
    notice('')
    preview(null)
    const timeout = setTimeout(() => controller.abort(), 45000)
    try {
      const plan = await suggest({
        host: currentHost,
        base,
        anchor: focus,
        prompt: prompt.trim(),
        signal: controller.signal,
      })
      if (pending.current === controller && !controller.signal.aborted) {
        config(false)
        if (direct) {
          place(plan, 'GPT')
          return
        }
        preview({ plan, signature, source: 'GPT' })
        setTimeout(() => out.current?.scrollIntoView({ block: 'nearest' }), 40)
      }
    } catch (err) {
      if (pending.current === controller)
        notice(
          controller.signal.aborted
            ? 'Yanıt süresi doldu. Tekrar dene.'
            : err.message,
        )
    } finally {
      clearTimeout(timeout)
      if (pending.current === controller) {
        pending.current = null
        work(false)
      }
    }
  }
  latest.current = ask
  function typed(t) {
    reset()
    write(t)

    if ((direct && t.trim()) || (auto && t.trim().length >= 8))
      timer.current = setTimeout(() => latest.current(true), auto ? 2500 : 1500)
  }
  const missingHost = !host && location.hostname === 'akis.zerosixlab.com'
  const valid = result && result.signature === signature
  return (
    <aside className="studio">
      <div className="sidehead">
        <h2>Akış stüdyosu</h2>
        <button onClick={close} title="Stüdyoyu kapat">
          <X />
        </button>
      </div>
      <div className="switcher">
        <button
          className={mode === 'notes' ? 'on' : ''}
          onClick={() => tab('notes')}
        >
          <NotebookPen />
          Sistem notları
        </button>
        <button className={mode === 'ai' ? 'on' : ''} onClick={() => tab('ai')}>
          <Sparkles />
          AI modu
        </button>
      </div>
      <section>
        {mode === 'notes' ? (
          <>
            <h3>Sistem nasıl çalışmalı?</h3>
            <textarea
              className="notes"
              aria-label="Sistem notları"
              maxLength={30000}
              placeholder={
                'Amacını, kuralları ve istisnaları yaz…\n\nÖrneğin internet kesildiğinde ajan kayıtları yerelde saklasın. Bağlantı gelince kuyruğu işlesin.'
              }
              value={b.notes || ''}
              onFocus={checkpoint}
              onChange={(e) => patch({ notes: e.target.value })}
            />
            <small>
              Notların çizimle birlikte bu tarayıcıda saklanır. Her parçaya ve
              oka ayrıca ayrıntı ekleyebilirsin.
            </small>
            <h3>Modelle paylaş</h3>
            <p>
              Tek Markdown dosyasında notlar, {b.nodes.length} parça,{' '}
              {b.edges.length} yönlü bağlantı ve Mermaid çizimi. Yüklediğin
              görsellerin içeriği dahil edilmez.
            </p>
            <button className="primary wide" onClick={saveMD}>
              <FileText />
              Markdown indir
            </button>
            <button
              className="wide"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(markdown(b))
                  notice('Metin kopyalandı.')
                } catch {
                  notice('Pano izni yok. Markdown indir.')
                }
              }}
            >
              <Copy />
              Metni kopyala
            </button>
          </>
        ) : (
          <>
            <h3>Yaz ve çiz</h3>
            <p>
              “Temren adında bir ajan oluştur” yaz, sonra “Hafıza ve sunucu
              ekle” diye devam et. Parçalar son eklenenden dallanır.
            </p>
            <label>
              Şuradan devam et
              <select
                value={index < 0 ? '' : anchor}
                onChange={(e) => {
                  reset()
                  start(e.target.value)
                }}
              >
                <option value="">Yeni başlangıç</option>
                {b.nodes.map((n, i) => (
                  <option key={n.id} value={n.id}>
                    N{i + 1} · {n.data.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Sıradaki adım
              <textarea
                ref={input}
                aria-label="Akış tarifi"
                rows={3}
                maxLength={4000}
                value={prompt}
                onChange={(e) => typed(e.target.value)}
                placeholder={
                  recent.length
                    ? 'Sıradaki parçayı yaz…'
                    : 'Öncelikle bir ajan koy.'
                }
                onKeyDown={(e) => {
                  if (
                    e.key === 'Enter' &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault()
                    if (!busy) ask()
                  }
                }}
              />
            </label>
            <label className="auto">
              <input
                type="checkbox"
                checked={direct}
                onChange={(e) => {
                  reset()
                  instant(e.target.checked)
                }}
              />
              Doğrudan tuvale ekle
            </label>
            <small>
              {direct
                ? 'Kısa komutlar duraklayınca uygulanır. Enter ile hemen ekle.'
                : 'Önce öneriyi incele, sonra ekle.'}{' '}
              Shift+Enter yeni satır açar.
            </small>
            {busy ? (
              <button className="wide" onClick={cancel}>
                <LoaderCircle />
                İsteği durdur
              </button>
            ) : (
              <button
                className="wide primary"
                disabled={!prompt.trim()}
                onClick={() => ask()}
              >
                <Sparkles />
                {direct ? 'Ekle' : 'Akış öner'}
              </button>
            )}
            {valid && (
              <div className="proposal" ref={out}>
                <h3>
                  Önizleme · {result.plan.nodes.length} parça,{' '}
                  {result.plan.edges.length} ok
                </h3>
                {result.plan.nodes.map((n) => (
                  <div className="suggested" key={n.id}>
                    <Art k={n.icon} />
                    <div>
                      <b>{n.title}</b>
                      <small>{n.description}</small>
                    </div>
                  </div>
                ))}
                {result.plan.edges.map((e, i) => (
                  <div className="route" key={i}>
                    {names.get(e.from)} <ArrowRight size={13} />{' '}
                    {names.get(e.to)} <b>{e.label}</b>
                  </div>
                ))}
                <button
                  className="wide primary"
                  onClick={() => {
                    place(result.plan, result.source)
                  }}
                >
                  <Check />
                  Tuvale ekle
                </button>
                <button className="wide" onClick={reset}>
                  Vazgeç
                </button>
              </div>
            )}
            {msg && (
              <p role="status" className="feedback">
                {msg}
              </p>
            )}
            {recent.some(
              (r) =>
                r.ids.every((id) => b.nodes.some((n) => n.id === id)) &&
                r.wires.every((id) => b.edges.some((e) => e.id === id)),
            ) && (
              <div className="commandLog">
                <h3>Son adımlar</h3>
                {recent
                  .filter(
                    (r) =>
                      r.ids.every((id) => b.nodes.some((n) => n.id === id)) &&
                      r.wires.every((id) => b.edges.some((e) => e.id === id)),
                  )
                  .map((r, i) => (
                    <div key={i}>
                      <Check size={15} />
                      <span>{r.label}</span>
                      <small>{r.source}</small>
                    </div>
                  ))}
              </div>
            )}
            <div className="cloudOptions">
              <button className="modelbar" onClick={() => config(!settings)}>
                <KeyRound />
                GPT-6.2 Sol · Bedrock
                <span>{settings ? 'Gizle' : 'Bağlantı'}</span>
              </button>
              {missingHost && (
                <small>
                  Yerel çizim açık. GPT bağlantısı için masaüstündeki Atlas -
                  GPT kısayolunu bir kez aç.
                </small>
              )}
              {settings && (
                <div className="settings">
                  <label>
                    Özel Tailscale sunucusu
                    <input
                      style={{ width: '100%' }}
                      value={draft}
                      placeholder="sunucu.ağ.ts.net"
                      onChange={(e) => setDraft(e.target.value.trim())}
                    />
                  </label>
                  <small>
                    Yalnızca kendi sunucunu bağla. Anahtar tarayıcıya gelmez.
                  </small>
                  <button
                    className="wide"
                    disabled={
                      !draft && location.hostname === 'akis.zerosixlab.com'
                    }
                    onClick={() => {
                      try {
                        gateway(draft)
                        reset()
                        connect(draft)
                        localStorage.setItem('atlas-gateway', draft)
                        config(false)
                        window.history.replaceState(
                          null,
                          '',
                          location.pathname + location.search,
                        )
                      } catch {
                        notice('Tailscale sunucusunun tam adını gir.')
                      }
                    }}
                  >
                    {draft || missingHost
                      ? 'Sunucuyu bağla'
                      : 'Bu siteyi kullan'}
                  </button>
                </div>
              )}

              <p>
                Yerelde anlaşılamayan tarifleri Enter ile GPT’ye gönder. Tüm
                çizim metinleri AWS Bedrock’a (ABD) gider. Ücretli olabilir.
              </p>
              <label className="auto cloudAuto">
                <input
                  type="checkbox"
                  disabled={missingHost}
                  checked={auto && !missingHost}
                  onChange={(e) => {
                    cancel()
                    automatic(e.target.checked)
                  }}
                />
                GPT de otomatik çalışsın (2,5 sn)
              </label>
            </div>
          </>
        )}
        {mode === 'notes' && msg && (
          <p role="status" className="feedback">
            {msg}
          </p>
        )}
      </section>
    </aside>
  )
}
