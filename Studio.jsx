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
import { describe, markdown, suggest } from './brief'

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
  token,
}) {
  const [key, setKey] = useState(token.current),
    [settings, config] = useState(!token.current),
    [model, pick] = useState('gemini-3.5-flash-lite')
  const [prompt, write] = useState(''),
    [anchor, start] = useState(selected || ''),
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
  async function ask() {
    cancel()
    if (!key.trim() || !prompt.trim()) {
      config(!key.trim())
      notice('Gemini anahtarını ve akış tarifini gir.')
      return
    }
    if (key.trim().length < 16 || /\s/.test(key.trim())) {
      config(true)
      notice('API anahtarını kontrol et.')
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
        key: key.trim(),
        model,
        base,
        anchor: focus,
        prompt: prompt.trim(),
        signal: controller.signal,
      })
      if (pending.current === controller && !controller.signal.aborted) {
        config(false)
        preview({ plan, signature })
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
    if (auto && key.trim() && t.trim().length >= 8)
      timer.current = setTimeout(() => latest.current(), 2500)
  }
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
            <button className="modelbar" onClick={() => config(!settings)}>
              <KeyRound />
              {model === 'gemini-3.5-flash-lite'
                ? 'Gemini 3.5 Flash-Lite'
                : 'Gemini 3.8 Flash'}
              <span>{settings ? 'Gizle' : 'Ayarlar'}</span>
            </button>
            {settings && (
              <div className="settings">
                <label>
                  Gemini API anahtarı
                  <input
                    type="password"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="Anahtarını buraya yapıştır"
                    value={key}
                    onChange={(e) => {
                      reset()
                      setKey(e.target.value)
                      token.current = e.target.value
                    }}
                  />
                </label>
                <div className="keylinks">
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Google AI Studio
                  </a>
                  <button
                    onClick={() => {
                      reset()
                      automatic(false)
                      token.current = ''
                      setKey('')
                    }}
                  >
                    Anahtarı unut
                  </button>
                </div>
                <select
                  aria-label="Gemini modeli"
                  value={model}
                  onChange={(e) => {
                    reset()
                    pick(e.target.value)
                  }}
                >
                  <option value="gemini-3.5-flash-lite">
                    Gemini 3.5 Flash-Lite
                  </option>
                  <option value="gemini-3.8-flash">Gemini 3.8 Flash</option>
                </select>
                <small>
                  Anahtar yalnızca sekme belleğinde tutulur. Sayfa yenilenince
                  silinir.
                </small>
              </div>
            )}
            <label>
              Dalın başlangıcı
              <select
                value={index < 0 ? '' : anchor}
                onChange={(e) => {
                  reset()
                  start(e.target.value)
                }}
              >
                <option value="">Otomatik seç</option>
                {b.nodes.map((n, i) => (
                  <option key={n.id} value={n.id}>
                    N{i + 1} · {n.data.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Nasıl bir akış ekleyelim?
              <textarea
                aria-label="Akış tarifi"
                rows={5}
                maxLength={4000}
                value={prompt}
                onChange={(e) => typed(e.target.value)}
                placeholder="Ajan dosyayı incelesin. Sorun varsa yöneticiye bildirsin, yoksa arşivlesin."
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) ask()
                }}
              />
            </label>
            <p>
              Tarifin, çizimdeki tüm metinler, notlar ve bağlantılar doğrudan
              Google’a gider. Görsel dosyaları gönderilmez. Kullanım ücretli
              olabilir.
            </p>
            <label className="auto">
              <input
                type="checkbox"
                checked={auto}
                onChange={(e) => {
                  cancel()
                  automatic(e.target.checked)
                }}
              />
              Yazmayı bırakınca öner (2,5 sn)
            </label>
            {busy ? (
              <button className="wide" onClick={cancel}>
                <LoaderCircle />
                İsteği durdur
              </button>
            ) : (
              <button
                className="wide primary"
                disabled={!prompt.trim() || !key.trim()}
                onClick={ask}
              >
                <Sparkles />
                Akış öner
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
                    apply(extend(b, result.plan))
                    reset()
                    write('')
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
          </>
        )}
        {msg && (
          <p role="status" className="feedback">
            {msg}
          </p>
        )}
      </section>
    </aside>
  )
}
