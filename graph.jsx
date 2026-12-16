import React from 'react'
import { Handle, Position, NodeResizer, MarkerType } from '@xyflow/react'
import {
  Square,
  Diamond,
  Circle,
  Type,
  StickyNote,
  RectangleHorizontal,
} from 'lucide-react'
import { labels, sprite } from './library'
export { labels }
export const illustrated = (k) => k < 9 || k >= 16
export const colors = [
  '#5646e7',
  '#1178cd',
  '#008b78',
  '#d97b12',
  '#d04561',
  '#47566a',
]
const glyphs = [Square, Diamond, Circle, Type, StickyNote, RectangleHorizontal]
export function Art({ k }) {
  if (illustrated(k)) return <div className="art" style={sprite(k)} />
  let Icon = glyphs[k - 9]
  return Icon ? <Icon size={26} strokeWidth={1.6} /> : null
}
function Card({ data: d, selected }) {
  return (
    <>
      <NodeResizer
        isVisible={selected}
        color={d.c}
        minWidth={110}
        minHeight={60}
      />
      <div className={'card kind' + d.k} style={{ '--tone': d.c }}>
        {illustrated(d.k) && <Art k={d.k} />}
        {d.k === 15 && <img draggable={false} src={d.img} />}
        <strong>{d.title}</strong>
        {d.text && <span>{d.text}</span>}
      </div>
      {Object.values(Position).map((p) => (
        <Handle key={p} id={p} position={p} type="source" />
      ))}
    </>
  )
}
export const nodeTypes = { card: Card }
export const uid = () => crypto.randomUUID()
export function node(
  k,
  x,
  y,
  title = labels[k],
  text = '',
  c = colors[0],
  img = '',
) {
  let [width, height] = illustrated(k)
    ? [174, 158]
    : k === 14
      ? [500, 340]
      : k === 15
        ? [210, 195]
        : k === 10
          ? [180, 170]
          : k === 13
            ? [194, 154]
            : [170, 86]
  return {
    id: uid(),
    type: 'card',
    position: { x, y },
    style: { width, height },
    zIndex: k === 14 ? -2 : 0,
    data: { title, text, k, c, img },
  }
}
export function edge(
  a,
  b,
  label = '',
  c = colors[0],
  from = 'right',
  to = 'left',
  kind = 'default',
  dash = false,
) {
  return {
    id: uid(),
    source: a,
    target: b,
    sourceHandle: from,
    targetHandle: to,
    label,
    type: kind,
    markerEnd: {
      type: MarkerType.ArrowClosed,
      width: 18,
      height: 18,
      color: c,
    },
    style: {
      stroke: c,
      strokeWidth: 2.3,
      strokeDasharray: dash ? '7 5' : undefined,
    },
    labelStyle: { fontSize: 13, fontWeight: 750, fill: '#424961' },
    labelBgPadding: [7, 4],
    labelBgBorderRadius: 6,
    labelBgStyle: { fill: '#fff', stroke: '#e2e5ef' },
    interactionWidth: 24,
  }
}
export function board(sample = false) {
  const nodes = sample
    ? [
        node(0, 0, 200, 'Uç cihaz', 'Windows · Linux · Mac'),
        node(5, 296, 200, 'Temren ajanı', 'Olayları toplar'),
        node(3, 592, 200, 'Karar merkezi', 'GPT-6.2 Sol'),
        node(8, 888, 200, 'Yönetici', 'İnceler ve onaylar'),
        node(6, 296, -65, 'Dosyalar', 'Değişiklikler', colors[3]),
        node(4, 296, 465, 'Yerel hafıza', 'Olay geçmişi', colors[1]),
        node(1, 592, -65, 'Veri filtresi', 'Hassas bilgi kontrolü', colors[2]),
        node(7, 888, 465, 'Bildirim', 'Sonucu paylaşır', colors[2]),
      ]
    : []
  const wire = (i, j, label, col, from, to) =>
    edge(nodes[i].id, nodes[j].id, label, colors[col], from, to)
  const down = ['bottom', 'top']
  const edges = sample
    ? [
        wire(0, 1, 'Telemetri', 0),
        wire(4, 1, 'İzle', 3, ...down),
        wire(1, 5, 'Kaydet', 1, ...down),
        wire(1, 6, 'Özet', 2, 'right', 'left'),
        wire(6, 2, 'Filtrele', 2, ...down),
        wire(2, 3, 'Öneri', 0),
        wire(3, 7, 'Onay', 2, ...down),
      ]
    : []
  return {
    id: uid(),
    title: sample ? 'Temren · Akış taslağı' : 'Yeni diyagram',
    nodes,
    edges,
  }
}
export function validate(v) {
  if (
    !Array.isArray(v.nodes) ||
    !Array.isArray(v.edges) ||
    v.nodes.length > 1500 ||
    v.edges.length > 3500
  )
    throw Error()
  const ids = new Map()
  const clean = (s, n = 120) => (typeof s === 'string' ? s.slice(0, n) : '')
  const color = (c) => (colors.includes(c) ? c : colors[0])
  const nodes = v.nodes.map((o) => {
    const { x, y } = o.position,
      d = o.data
    if (
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      Math.max(Math.abs(x), Math.abs(y)) > 1e6 ||
      !Number.isInteger(d.k) ||
      !labels[d.k] ||
      ids.has(o.id)
    )
      throw Error()
    if (
      d.k === 15 &&
      !/^data:image\/(png|jpeg|webp);base64,[\w+/=]+$/.test(d.img)
    )
      throw Error()
    const a = node(
      d.k,
      x,
      y,
      clean(d.title),
      clean(d.text, 500),
      color(d.c),
      d.k === 15 ? d.img : '',
    )
    a.data.notes = clean(d.notes, 5000)
    ids.set(o.id, a.id)
    for (let p of ['width', 'height'])
      if (Number.isFinite(o.style?.[p]))
        a.style[p] = Math.min(5000, Math.max(50, o.style[p]))
    return a
  })
  const edges = v.edges.map((o) => {
    if (!ids.has(o.source) || !ids.has(o.target)) throw Error()
    const port = (p) => (Object.values(Position).includes(p) ? p : undefined)
    const link = edge(
      ids.get(o.source),
      ids.get(o.target),
      clean(o.label),
      color(o.style?.stroke),
      port(o.sourceHandle),
      port(o.targetHandle),
      ['straight', 'smoothstep'].includes(o.type) ? o.type : 'default',
      !!o.style?.strokeDasharray,
    )
    link.data = { notes: clean(o.data?.notes, 5000) }
    return link
  })
  return {
    ...board(),
    notes: clean(v.notes, 30000),
    title: clean(v.title) || 'İçe aktarılan',
    nodes,
    edges,
  }
}
