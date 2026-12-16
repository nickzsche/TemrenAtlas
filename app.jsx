import Studio from './Studio'
import { markdown } from './brief'
import { Sparkles, NotebookPen, FileText } from 'lucide-react'
import './studio.css'
import React, { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ReactFlow,
  Background,
  ConnectionMode,
  applyNodeChanges,
  applyEdgeChanges,
  getNodesBounds,
  getViewportForBounds,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import '@fontsource-variable/manrope'
import { get, set } from 'idb-keyval'
import { toPng } from 'html-to-image'
import {
  ChevronDown,
  MousePointer2,
  Hand,
  Plus,
  Minus,
  Maximize,
  ImagePlus,
  Download,
  Undo2,
  Redo2,
  FolderOpen,
  X,
  Trash2,
  Copy,
  Upload,
  Check,
  PanelLeft,
  FileJson,
  Image,
  HelpCircle,
  ArrowLeftRight,
  Search,
  Layers,
  LayoutTemplate,
  CheckCheck,
} from 'lucide-react'
import {
  node,
  edge,
  nodeTypes,
  labels,
  colors,
  uid,
  board,
  validate,
  Art,
} from './graph'
import { illustrated } from './graph'
import { searchLibrary, groups } from './library'
import { LibraryBig, Replace, ChevronRight } from 'lucide-react'
import './style.css'

function Btn({ title, children, ...props }) {
  return (
    <button type="button" title={title} aria-label={title} {...props}>
      {children}
    </button>
  )
}
function download(url, name) {
  let a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
}
function clean(o) {
  const { measured, dragging, resizing, selected, ...v } = o
  return v
}
function strip(b) {
  return { ...b, nodes: b.nodes.map(clean), edges: b.edges.map(clean) }
}
const key = 'atlas-v1'
let saveChain = Promise.resolve()
function App({ initial }) {
  const [studio, tab] = useState(
    location.hash.startsWith('#atlas=') ? 'ai' : '',
  )
  const [all, put] = useState(initial),
    [menu, show] = useState(''),
    [saved, status] = useState('Bu tarayıcıda'),
    [left, toggle] = useState(innerWidth > 760),
    [hand, pan] = useState(false),
    [zoom, setZoom] = useState(1),
    [editor, edit] = useState(null),
    [query, search] = useState(''),
    [info, tell] = useState('')
  const [expanded, expand] = useState([0, 9]),
    [category, filter] = useState(-1),
    [term, find] = useState('')
  const b = all[0],
    { nodes, edges } = b,
    flow = useRef(),
    stack = useRef([]),
    future = useRef([]),
    picture = useRef(),
    upload = useRef(),
    clock = useRef(),
    clip = useRef(),
    first = useRef(true)
  const n = nodes.find((x) => x.id === editor),
    e = edges.find((x) => x.id === editor)
  const say = (t) => {
    tell(t)
    clearTimeout(clock.current)
    clock.current = setTimeout(() => tell(''), 3000)
  }
  useEffect(() => {
    const fn = () => {
      if (location.hash.startsWith('#atlas=')) setStudio('ai')
    }
    window.addEventListener('hashchange', fn)
    return () => window.removeEventListener('hashchange', fn)
  }, [])
  function checkpoint() {
    stack.current = [...stack.current.slice(-59), b]
    future.current = []
  }
  function patch(data) {
    put(([old, ...rest]) => [
      { ...old, ...(typeof data === 'function' ? data(old) : data) },
      ...rest,
    ])
  }
  function change(data) {
    checkpoint()
    patch(data)
  }
  function history(back) {
    let a = back ? stack : future,
      z = back ? future : stack
    if (!a.current.length) return
    z.current.push(b)
    const old = a.current.pop()
    patch({ ...old, resume: old.resume, notes: old.notes || '' })
    edit(null)
  }
  function openBoard(x) {
    put([x, ...all.filter((a) => a.id !== x.id)])
    show('')
    edit(null)
    stack.current = []
    future.current = []
    if (innerWidth <= 760) toggle(false)
  }
  function fit() {
    flow.current?.fitView({ padding: 0.16, duration: 240, maxZoom: 1.25 })
  }
  useEffect(() => {
    if (!first.current) {
      let t = setTimeout(fit, 120)
      return () => clearTimeout(t)
    }
    first.current = false
  }, [b.id])
  useEffect(() => {
    let live = true
    status('Kaydediliyor')
    const task = () => set(key, all.map(strip))
    saveChain = saveChain.then(task, task)
    saveChain.then(
      () => {
        if (live) status('Kaydedildi')
      },
      () => {
        if (live) status('Kaydedilemedi · JSON indir')
      },
    )
    return () => {
      live = false
    }
  }, [all])
  function center() {
    let r = document.querySelector('.react-flow').getBoundingClientRect()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  }
  function add(k, point, img, title) {
    const p = flow.current.screenToFlowPosition(point || center())
    let a = node(k, 0, 0, title, '', k === 13 ? colors[3] : colors[0], img)
    a.position = {
      x: Math.round(p.x - a.style.width / 2),
      y: Math.round(p.y - a.style.height / 2),
    }
    while (
      nodes.some(
        (o) =>
          Math.abs(o.position.x - a.position.x) < 18 &&
          Math.abs(o.position.y - a.position.y) < 18,
      )
    ) {
      a.position.x += 30
      a.position.y += 30
    }
    a.selected = true
    change({
      nodes: [...nodes.map((x) => ({ ...x, selected: false })), a],
      edges: edges.map((x) => ({ ...x, selected: false })),
    })
    if (innerWidth <= 760) toggle(false)
    show('')
    edit(point ? null : a.id)
  }
  function remove(id) {
    let ids = nodes
      .filter((x) => (id ? x.id === id : x.selected))
      .map((x) => x.id)
    change({
      nodes: nodes.filter((o) => !ids.includes(o.id)),
      edges: edges.filter(
        (o) =>
          !ids.includes(o.source) &&
          !ids.includes(o.target) &&
          !(id ? o.id === id : o.selected),
      ),
    })
    edit(null)
  }
  function copy() {
    let list = nodes.filter((x) => x.selected || x.id === editor)
    if (list.length) clip.current = { list, edges }
  }
  function paste() {
    if (!clip.current) return
    let map = new Map(),
      newNodes = clip.current.list.map((o) => {
        let id = uid()
        map.set(o.id, id)
        return {
          ...o,
          id,
          position: { x: o.position.x + 34, y: o.position.y + 34 },
          selected: true,
        }
      })
    let wires = clip.current.edges
      .filter((x) => map.has(x.source) && map.has(x.target))
      .map((x) => ({
        ...x,
        id: uid(),
        source: map.get(x.source),
        target: map.get(x.target),
      }))
    change({
      nodes: [...nodes.map((x) => ({ ...x, selected: false })), ...newNodes],
      edges: [...edges, ...wires],
    })
    edit(null)
    clip.current = { list: newNodes, edges: wires }
  }
  function data(d) {
    patch({
      nodes: nodes.map((x) =>
        x.id === n.id ? { ...x, data: { ...x.data, ...d } } : x,
      ),
    })
  }
  function wire(d) {
    patch({ edges: edges.map((x) => (x.id === e.id ? { ...x, ...d } : x)) })
  }
  function color(c) {
    checkpoint()
    if (n) data({ c })
    else
      wire({
        style: { ...e.style, stroke: c },
        markerEnd: { ...e.markerEnd, color: c },
      })
  }
  function addPicture(file, pos) {
    if (
      !file ||
      !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) ||
      file.size > 5000000
    )
      return say('5 MB altında PNG, JPEG veya WebP seç.')
    const reader = new FileReader()
    reader.onload = () =>
      add(
        15,
        pos,
        reader.result,
        file.name.replace(/\.[^.]+$/, '').slice(0, 120),
      )
    reader.readAsDataURL(file)
  }
  async function load(file) {
    if (!file) return
    try {
      if (file.size > 50000000) throw Error()
      openBoard(validate(JSON.parse(await file.text())))
    } catch {
      say('Atlas JSON dosyası okunamadı.')
    }
  }
  function saveMD() {
    const url = URL.createObjectURL(
      new Blob([markdown(b)], { type: 'text/markdown;charset=utf-8' }),
    )
    download(url, (b.title || 'Atlas') + '.md')
    setTimeout(() => URL.revokeObjectURL(url), 3000)
    show('')
  }
  function setStudio(mode) {
    tab(mode)
    edit(null)
    if (innerWidth <= 760) toggle(false)
    setTimeout(fit, 60)
  }
  function json() {
    let u = URL.createObjectURL(
      new Blob([JSON.stringify(strip(b))], { type: 'application/json' }),
    )
    download(u, b.title + '.json')
    setTimeout(() => URL.revokeObjectURL(u), 3000)
    show('')
  }
  async function png() {
    show('')
    if (!nodes.length) return say('Önce bir parça ekle.')
    try {
      const bounds = getNodesBounds(flow.current.getNodes()),
        scale = Math.min(1.8, 3900 / Math.max(bounds.width, bounds.height))
      const w = Math.ceil(bounds.width * scale + 140),
        h = Math.ceil(bounds.height * scale + 140)
      const el = document.querySelector('.react-flow__viewport')
      el.classList.add('exporting')
      const url = await toPng(el, {
        width: w,
        height: h,
        pixelRatio: 1,
        backgroundColor: '#f8f9fe',
        style: {
          width: w + 'px',
          height: h + 'px',
          transform:
            'translate(' +
            (70 - bounds.x * scale) +
            'px,' +
            (70 - bounds.y * scale) +
            'px) scale(' +
            scale +
            ')',
        },
        filter: (x) =>
          !x.classList?.contains('react-flow__handle') &&
          !x.classList?.contains('react-flow__resize-control'),
      })
      download(url, b.title + '.png')
    } catch {
      say('Görsel hazırlanamadı. JSON olarak kaydet.')
    } finally {
      document.querySelector('.exporting')?.classList.remove('exporting')
    }
  }
  useEffect(() => {
    function keydown(ev) {
      const k = ev.key.toLowerCase(),
        ctrl = ev.ctrlKey || ev.metaKey
      if (k === 'escape') {
        edit(null)
        show('')
        pan(false)
        ev.target.blur?.()
        return
      }
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(ev.target.tagName)) return
      if (ctrl && ['z', 'y', 's', 'c', 'd', 'v'].includes(k)) {
        if (k !== 'v') ev.preventDefault()
        if (k === 'z' || k === 'y') history(k === 'z' && !ev.shiftKey)
        if (k === 's') json()
        if (k === 'c' || k === 'd') copy()
        if (k === 'd') paste()
      } else if (k === 'delete' || k === 'backspace') remove()
      else if (k === 'h') pan(true)
      else if (k === 'v') pan(false)
      else if (k === 'f') fit()
    }
    function pasted(ev) {
      if (['INPUT', 'TEXTAREA'].includes(ev.target.tagName)) return
      const pic = ev.clipboardData.files[0]
      if (pic) addPicture(pic)
      else paste()
    }
    window.addEventListener('keydown', keydown)
    window.addEventListener('paste', pasted)
    return () => {
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('paste', pasted)
    }
  })
  const entry = (label, k) => (
    <button
      key={k}
      className="item"
      title={label}
      draggable
      onDragStart={(ev) => {
        ev.dataTransfer.setData('application/atlas', String(k))
        ev.dataTransfer.effectAllowed = 'copy'
      }}
      onClick={() => add(k)}
    >
      <Art k={k} />
      {label}
    </button>
  )
  const matches = searchLibrary(query)
  const swapping = menu === 'swap' && n
  const gallery = searchLibrary(term).filter(
    (g) =>
      (category === -1 || g.start === category) && (!swapping || g.start !== 9),
  )
  const openGallery = (replace = false) => {
    filter(-1)
    find('')
    show(replace ? 'swap' : 'gallery')
  }
  const choose = (k) => {
    if (!swapping) {
      add(k)
      return
    }
    checkpoint()
    data({
      k,
      title: n.data.title === labels[n.data.k] ? labels[k] : n.data.title,
      img: '',
    })
    show('')
  }
  return (
    <div
      className="shell"
      onPointerDown={(ev) => {
        if (!ev.target.closest('.poparea')) show('')
      }}
    >
      <header>
        <Btn
          title="Parça kitaplığı"
          onClick={() => {
            if (studio) {
              setStudio('')
              toggle(true)
            } else toggle(!left)
            if (innerWidth <= 760) edit(null)
          }}
        >
          <PanelLeft />
        </Btn>
        <img src="/atlas.svg" width="33" />
        <b className="brand">Atlas</b>
        <div className="sep" />
        <div className="poparea">
          <Btn
            title="Diyagramlar"
            onClick={() => show(menu === 'docs' ? '' : 'docs')}
          >
            <FolderOpen />
            <ChevronDown size={14} />
          </Btn>
          {menu === 'docs' && (
            <div className="popup docs">
              <b>Diyagramlarım</b>
              <button onClick={() => openBoard(board())}>
                <Plus />
                Boş diyagram
              </button>
              <button onClick={() => openBoard(board(true))}>
                <LayoutTemplate />
                Temren taslağı
              </button>
              <button onClick={() => upload.current.click()}>
                <Upload />
                JSON aç
              </button>
              <hr />
              {all.map((x) => (
                <div className="doc" key={x.id}>
                  <button onClick={() => openBoard(x)}>
                    {x.id === b.id && <Check />}
                    {x.title || 'Adsız'}
                  </button>
                  <Btn
                    title="Diyagramı sil"
                    onClick={() => {
                      if (
                        confirm('“' + x.title + '” bu tarayıcıdan silinsin mi?')
                      ) {
                        let rest = all.filter((o) => o.id !== x.id)
                        put(rest.length ? rest : [board()])
                        edit(null)
                        stack.current = []
                        future.current = []
                      }
                    }}
                  >
                    <Trash2 />
                  </Btn>
                </div>
              ))}
            </div>
          )}
        </div>
        <input
          className="title"
          aria-label="Diyagram adı"
          value={b.title}
          maxLength={120}
          onFocus={checkpoint}
          onChange={(ev) => patch({ title: ev.target.value })}
        />
        <span
          className="saved"
          title="Çizimler bu cihazdaki tarayıcıda saklanır"
        >
          <CheckCheck />
          {saved}
        </span>
        <div className="grow" />
        <Btn
          title="Geri al"
          disabled={!stack.current.length}
          onClick={() => history(true)}
        >
          <Undo2 />
        </Btn>
        <Btn
          title="Yinele"
          disabled={!future.current.length}
          onClick={() => history(false)}
        >
          <Redo2 />
        </Btn>
        <div className="sep" />
        <Btn
          title="Sistem notları"
          className={'modeBtn ' + (studio === 'notes' ? 'on' : '')}
          onClick={() => setStudio(studio === 'notes' ? '' : 'notes')}
        >
          <NotebookPen />
          <span>Notlar</span>
        </Btn>
        <Btn
          title="AI modu"
          className={'modeBtn magic ' + (studio === 'ai' ? 'on' : '')}
          onClick={() => setStudio(studio === 'ai' ? '' : 'ai')}
        >
          <Sparkles />
          <span>AI modu</span>
        </Btn>
        <Btn
          title="Yeni diyagram"
          className="new"
          onClick={() => openBoard(board())}
        >
          <Plus />
          <span>Yeni</span>
        </Btn>
        <div className="poparea">
          <Btn
            className="primary"
            title="Dışa aktar"
            onClick={() => show(menu === 'export' ? '' : 'export')}
          >
            <Download />
            <span>Dışa aktar</span>
            <ChevronDown size={15} />
          </Btn>
          {menu === 'export' && (
            <div className="popup right">
              <button onClick={saveMD}>
                <FileText />
                LLM için Markdown
              </button>
              <button onClick={json}>
                <FileJson />
                Düzenlenebilir JSON
              </button>
              <button onClick={png}>
                <Image />
                PNG görsel
              </button>
            </div>
          )}
        </div>
      </header>
      <main>
        {studio && (
          <Studio
            key={b.id}
            b={b}
            mode={studio}
            tab={tab}
            close={() => setStudio('')}
            patch={patch}
            checkpoint={checkpoint}
            saveMD={saveMD}
            selected={nodes.find((x) => x.selected)?.id}

            apply={(next) => {
              change(next)
              edit(null)
              if (innerWidth <= 760 && !next.resume) tab('')
              setTimeout(fit, 130)
            }}
          />
        )}
        {!studio && left && (
          <aside>
            <div className="sidehead">
              <h2>Parçalar</h2>
              <Btn title="Kitaplığı kapat" onClick={() => toggle(false)}>
                <X />
              </Btn>
            </div>
            <label className="search">
              <Search />
              <input
                placeholder="Parça ara"
                value={query}
                onChange={(ev) => {
                  search(ev.target.value)
                  ev.target
                    .closest('aside')
                    .querySelector('section').scrollTop = 0
                }}
              />
              {query && (
                <Btn title="Aramayı temizle" onClick={() => search('')}>
                  <X />
                </Btn>
              )}
            </label>
            <button className="libraryButton" onClick={() => openGallery()}>
              <LibraryBig />
              Tüm görseller{' '}
              <b>{labels.filter((_, k) => illustrated(k)).length}</b>
            </button>
            <section className="catalog">
              {!matches.length && (
                <p>
                  Parça bulunamadı. Başka bir ad dene veya kendi görselini ekle.
                </p>
              )}
              {matches.map(({ name, start, keys }) => {
                const active = !!query || expanded.includes(start)
                return (
                  <div key={start} className="shelf">
                    <button
                      className="shelfTitle"
                      aria-expanded={active}
                      onClick={() => {
                        if (query) {
                          search('')
                          expand([start])
                        } else
                          expand(
                            active
                              ? expanded.filter((x) => x !== start)
                              : [...expanded, start],
                          )
                      }}
                    >
                      {active ? <ChevronDown /> : <ChevronRight />}
                      {name}
                      <small>{keys.length}</small>
                    </button>
                    {active && (
                      <div className={'items' + (start === 9 ? ' shapes' : '')}>
                        {keys.map((k) => entry(labels[k], k))}
                      </div>
                    )}
                  </div>
                )
              })}
            </section>
            <button className="upload" onClick={() => picture.current.click()}>
              <ImagePlus />
              Görsel ekle
            </button>
            <button className="help" onClick={() => show('help')}>
              <HelpCircle />
              Kullanım ve kısayollar
            </button>
          </aside>
        )}
        <div
          className="canvas"
          onDragOver={(ev) => {
            ev.preventDefault()
            ev.dataTransfer.dropEffect = 'copy'
          }}
          onDrop={(ev) => {
            ev.preventDefault()
            let p = { x: ev.clientX, y: ev.clientY },
              k = ev.dataTransfer.getData('application/atlas')
            if (k !== '' && labels[+k] && +k !== 15) add(+k, p)
            else if (ev.dataTransfer.files[0])
              addPicture(ev.dataTransfer.files[0], p)
          }}
        >
          <ReactFlow
            key={b.id}
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onInit={(inst) => (flow.current = inst)}
            fitView
            fitViewOptions={{ padding: 0.16, maxZoom: 1.25 }}
            onNodesChange={(cs) => {
              if (
                cs.some(
                  (c) =>
                    c.type === 'dimensions' &&
                    c.resizing === true &&
                    c.setAttributes &&
                    !nodes.find((o) => o.id === c.id)?.resizing,
                )
              )
                checkpoint()
              patch((o) => ({
                nodes: applyNodeChanges(cs, o.nodes).map((x) =>
                  x.width && x.height
                    ? {
                        ...x,
                        style: { ...x.style, width: x.width, height: x.height },
                      }
                    : x,
                ),
              }))
            }}
            onEdgesChange={(cs) =>
              patch((o) => ({ edges: applyEdgeChanges(cs, o.edges) }))
            }
            onNodeDragStart={() => {
              checkpoint()
              edit(null)
            }}
            onNodeClick={(ev, x) => {
              if (!ev.shiftKey) edit(x.id)
            }}
            onEdgeClick={(ev, x) => edit(x.id)}
            onPaneClick={() => edit(null)}
            onMove={(_, v) => setZoom(v.zoom)}
            onConnect={(c) => {
              if (c.source === c.target) return
              const x = edge(
                c.source,
                c.target,
                '',
                colors[0],
                c.sourceHandle,
                c.targetHandle,
              )
              change({ edges: [...edges, x] })
              edit(x.id)
            }}
            minZoom={0.08}
            maxZoom={3}
            connectionMode={ConnectionMode.Loose}
            deleteKeyCode={null}
            multiSelectionKeyCode="Shift"
            panOnDrag={hand ? true : [1, 2]}
            selectionOnDrag={!hand}
            nodesDraggable={!hand}
            panActivationKeyCode="Space"
            selectNodesOnDrag={false}
            proOptions={{ hideAttribution: true }}
          >
            <Background gap={22} size={1.35} color="#c5cce0" />
          </ReactFlow>
          {!nodes.length && (
            <div className="empty">
              <Layers size={38} />
              <h2>İlk parçanı ekle</h2>
              <p>Kitaplıktan bir parça seç veya görsel yapıştır.</p>
              <button
                onClick={() => {
                  tab('')
                  toggle(true)
                  edit(null)
                }}
              >
                Kitaplığı aç
              </button>
            </div>
          )}
          <div className="tools">
            <Btn
              className={!hand ? 'on' : ''}
              title="Seç (V)"
              onClick={() => pan(false)}
            >
              <MousePointer2 />
            </Btn>
            <Btn
              className={hand ? 'on' : ''}
              title="Taşı (H)"
              onClick={() => pan(true)}
            >
              <Hand />
            </Btn>
            <div className="sep" />
            <Btn title="Uzaklaştır" onClick={() => flow.current.zoomOut()}>
              <Minus />
            </Btn>
            <button className="pct" onClick={() => flow.current.zoomTo(1)}>
              {Math.round(zoom * 100)}%
            </button>
            <Btn title="Yakınlaştır" onClick={() => flow.current.zoomIn()}>
              <Plus />
            </Btn>
            <Btn title="Sığdır (F)" onClick={fit}>
              <Maximize />
            </Btn>
          </div>
          <div className="count">
            {nodes.length} parça · {edges.length} bağlantı
          </div>
          {(n || e) && (
            <div className="inspector" key={editor}>
              <div className="sidehead">
                <h2>{n ? 'Parçayı düzenle' : 'Bağlantıyı düzenle'}</h2>
                <Btn title="Düzenlemeyi kapat" onClick={() => edit(null)}>
                  <X />
                </Btn>
              </div>
              {n && (illustrated(n.data.k) || n.data.k === 15) && (
                <button className="swap" onClick={() => openGallery(true)}>
                  <Replace />
                  Görseli değiştir
                </button>
              )}
              <label>
                {n ? 'Başlık' : 'Bağlantı etiketi'}
                <input
                  maxLength={120}
                  value={n ? n.data.title : e.label}
                  onFocus={checkpoint}
                  onChange={(ev) =>
                    n
                      ? data({ title: ev.target.value })
                      : wire({ label: ev.target.value })
                  }
                />
              </label>
              {n ? (
                <label>
                  Açıklama
                  <textarea
                    rows={4}
                    maxLength={500}
                    value={n.data.text}
                    onFocus={checkpoint}
                    onChange={(ev) => data({ text: ev.target.value })}
                  />
                </label>
              ) : (
                <>
                  <label>
                    Çizgi
                    <select
                      value={e.type}
                      onChange={(ev) => {
                        checkpoint()
                        wire({ type: ev.target.value })
                      }}
                    >
                      <option value="default">Eğri</option>
                      <option value="straight">Düz</option>
                      <option value="smoothstep">Köşeli</option>
                    </select>
                  </label>
                  <button
                    onClick={() => {
                      checkpoint()
                      wire({
                        style: {
                          ...e.style,
                          strokeDasharray: e.style.strokeDasharray
                            ? undefined
                            : '7 5',
                        },
                      })
                    }}
                  >
                    {e.style.strokeDasharray
                      ? 'Kesintisiz çizgi'
                      : 'Kesikli çizgi'}
                  </button>
                </>
              )}
              <label>
                {n ? 'Ayrıntılı notlar' : 'Koşul ve veri akışı'}
                <textarea
                  rows={3}
                  maxLength={5000}
                  placeholder={
                    n
                      ? 'Görevi, girdisi, çıktısı…'
                      : 'Ne zaman, hangi veri aktarılır?'
                  }
                  value={(n ? n.data.notes : e.data?.notes) || ''}
                  onFocus={checkpoint}
                  onChange={(ev) =>
                    n
                      ? data({ notes: ev.target.value })
                      : wire({ data: { ...e.data, notes: ev.target.value } })
                  }
                />
              </label>
              <div className="swatches">
                {colors.map((c, i) => (
                  <button
                    key={c}
                    aria-label={
                      ['Mor', 'Mavi', 'Yeşil', 'Turuncu', 'Kırmızı', 'Gri'][i]
                    }
                    style={{ background: c }}
                    onClick={() => color(c)}
                  >
                    {(n ? n.data.c : e.style.stroke) === c && <Check />}
                  </button>
                ))}
              </div>
              <div className="actions">
                {n ? (
                  <button
                    onClick={() => {
                      copy()
                      paste()
                    }}
                  >
                    <Copy />
                    Çoğalt
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      checkpoint()
                      wire({
                        source: e.target,
                        target: e.source,
                        sourceHandle: e.targetHandle,
                        targetHandle: e.sourceHandle,
                      })
                    }}
                  >
                    <ArrowLeftRight />
                    Ters çevir
                  </button>
                )}
                <button onClick={() => remove(editor)}>
                  <Trash2 />
                  Sil
                </button>
              </div>
              <small>
                {n
                  ? 'Bağlamak için kenardaki noktayı başka bir parçanın noktasına sürükle.'
                  : 'Okun yönünü ve çizgisini değiştirebilirsin.'}
              </small>
            </div>
          )}
        </div>
      </main>
      {(menu === 'gallery' || swapping) && (
        <div className="scrim">
          <div
            className="gallery poparea"
            role="dialog"
            aria-label="Görsel kitaplığı"
          >
            <div className="sidehead">
              <h2>{swapping ? 'Görseli değiştir' : 'Parça kitaplığı'}</h2>
              <Btn title="Kitaplığı kapat" onClick={() => show('')}>
                <X />
              </Btn>
            </div>
            <label className="search">
              <Search />
              <input
                autoFocus
                placeholder="Görsel veya kategori ara"
                value={term}
                onChange={(ev) => {
                  find(ev.target.value)
                  filter(-1)
                }}
              />
              {term && (
                <Btn title="Temizle" onClick={() => find('')}>
                  <X />
                </Btn>
              )}
            </label>
            <div className="filters">
              {[['Tümü', -1], ...groups]
                .filter(([, i]) => !swapping || i !== 9)
                .map(([title, i]) => (
                  <button
                    key={i}
                    onClick={() => {
                      find('')
                      filter(i)
                    }}
                    className={category === i ? 'on' : ''}
                  >
                    {title}
                  </button>
                ))}
            </div>
            <section key={term + ':' + category}>
              {!gallery.length && <p>Görsel bulunamadı.</p>}
              {gallery.map(({ name, start, keys }) => (
                <div key={start}>
                  <h3>{name}</h3>
                  <div className="items">
                    {keys.map((k) => (
                      <button
                        key={k}
                        className="item"
                        onClick={() => choose(k)}
                      >
                        <Art k={k} />
                        {labels[k]}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          </div>
        </div>
      )}
      {menu === 'help' && (
        <div className="scrim">
          <div className="popup poparea">
            <div className="sidehead">
              <h2>Atlas kullanımı</h2>
              <Btn title="Kapat" onClick={() => show('')}>
                <X />
              </Btn>
            </div>
            <p>
              Parçaları tuvale sürükle. Düzenlemek için parçaya veya oka tıkla.
              Yeni bir ok için iki parçanın kenar noktalarını birbirine bağla.
            </p>
            <p>
              Boşluk tuşuyla tuvali taşı. Shift ile çoklu seç. F ile tümünü gör.
              Ctrl+D ile çoğalt, Ctrl+Z ile geri al.
            </p>
            <p>
              Görseli Ctrl+V ile yapıştırabilirsin. Çizimler bu tarayıcıda
              kalır. Yedeklemek veya paylaşmak için Ctrl+S ile JSON indir.
            </p>
          </div>
        </div>
      )}
      {info && <div className="toast">{info}</div>}
      <input
        hidden
        ref={upload}
        type="file"
        accept=".json"
        onChange={(ev) => {
          load(ev.target.files[0])
          ev.target.value = ''
        }}
      />
      <input
        hidden
        ref={picture}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(ev) => {
          addPicture(ev.target.files[0])
          ev.target.value = ''
        }}
      />
    </div>
  )
}
get(key)
  .then((d) =>
    createRoot(document.getElementById('root')).render(
      <App initial={d?.length ? d : [board(true)]} />,
    ),
  )
  .catch(() => {
    document.getElementById('root').textContent =
      'Tarayıcı depolamasına erişilemedi. Site verilerine izin verip sayfayı yenile.'
  })
