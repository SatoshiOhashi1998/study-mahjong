import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { BookOpen, Images, Search, RefreshCw, ChevronLeft, ChevronRight, X, Save, Tags, AlertCircle } from 'lucide-react'

type Row = Record<string, string | number>
type Tag = { id: number; name: string; image_count?: number }
type MahjongImage = {
  id: number; filename: string; taken_at: string | null; title: string; memo: string
  file_size: number; width: number | null; height: number | null; file_exists: boolean
  image_url: string | null; tags: Tag[]
}
type ImageResponse = { items: MahjongImage[]; pagination: { page: number; per_page: number; total: number; total_pages: number } }
type Dataset = {
  main_data: Row[]; versus_two: Row[]; no_tenpai: Row[]; deal_in_rate: Row[]
  hanchan_earnings: Row[]; riichi_ev: Row[]; open_hand_ev: Row[]
}
const API = '/api/mahjong'
const defaults = {
  '自家': '親', '相手': '子', '相手の状態': '立直', '相手の北ドラの枚数': '0',
  '巡目': '11', '聴牌の状態': '立直', '聴牌形': '良形', '聴牌打牌の放銃率(%)': '0',
  '場面': '東1', '持ち点': '35000', '供託': '0', '本場': '0',
}
type Criteria = typeof defaults
const dealColumns = ['巡目','通った筋の本数','無筋5','無筋4','無筋3','無筋2','無筋1','片筋5','片筋4A','片筋4B','筋3','筋2','筋1','両筋5','両筋4','役牌生牌','役牌1枚切れ','役牌2枚切れ','オタ風生牌','オタ風1枚切れ','オタ風2枚切れ']

function requiredPoint(data: Dataset, c: Criteria): number | null {
  const match = (rows: Row[], predicate: (r: Row) => boolean) => {
    const row = rows.find(predicate)
    return row ? Number(row['要求打点']) : null
  }
  if (c['聴牌の状態'] === 'ノーテン') return match(data.no_tenpai, r =>
    r['自家'] === c['自家'] && r['相手'] === c['相手'] && Number(r['巡目']) === +c['巡目'] &&
    Number(r['聴牌打牌の放銃率(%)']) === +c['聴牌打牌の放銃率(%)'] &&
    Number(r['相手の北ドラの枚数']) === +c['相手の北ドラの枚数'])
  if (c['相手の状態'] === '二軒立直') return match(data.versus_two, r =>
    r['自家'] === c['自家'] && Number(r['聴牌打牌の放銃率(%)']) === +c['聴牌打牌の放銃率(%)'] &&
    Number(r['巡目']) === +c['巡目'] && Number(r['相手の北ドラの枚数']) === +c['相手の北ドラの枚数'])
  return match(data.main_data, r =>
    r['自家'] === c['自家'] && r['相手'] === c['相手'] &&
    Number(r['相手の北ドラの枚数']) === +c['相手の北ドラの枚数'] &&
    Number(r['巡目']) === +c['巡目'] && r['聴牌の状態'] === c['聴牌の状態'] &&
    r['聴牌形'] === c['聴牌形'] &&
    Number(r['聴牌打牌の放銃率(%)']) === +c['聴牌打牌の放銃率(%)'])
}
function yen(value: number) { return Math.round(value).toLocaleString('ja-JP') + '点' }
function formatSize(bytes: number) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / 1024 / 1024).toFixed(1) + ' MB'
}

export default function App() {
  const [tab, setTab] = useState<'ev' | 'library'>('ev')
  const [dataset, setDataset] = useState<Dataset | null>(null)
  const [dataError, setDataError] = useState('')
  const [criteria, setCriteria] = useState<Criteria>(defaults)
  const [result, setResult] = useState<{ base: number | null; corrected: number | null; row: Row | null } | null>(null)
  const [images, setImages] = useState<MahjongImage[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalImages, setTotalImages] = useState(0)
  const [query, setQuery] = useState('')
  const [activeTag, setActiveTag] = useState('')
  const [selected, setSelected] = useState<MahjongImage | null>(null)
  const [edit, setEdit] = useState({ title: '', taken_at: '', memo: '', tags: '' })
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    fetch(API + '/expectations').then(async r => {
      if (!r.ok) throw new Error('期待値データを読み込めません。PersonalHub側のAPI統合を確認してください。')
      return r.json()
    }).then(setDataset).catch(e => setDataError(e.message))
  }, [])

  async function loadImages(nextPage = page, nextQuery = query, nextTag = activeTag) {
    setBusy(true)
    try {
      const params = new URLSearchParams({ page: String(nextPage), per_page: '40' })
      if (nextQuery.trim()) params.set('q', nextQuery.trim())
      if (nextTag) params.set('tag', nextTag)
      const [imageResponse, tagResponse] = await Promise.all([
        fetch(API + '/images?' + params), fetch(API + '/tags'),
      ])
      if (!imageResponse.ok) throw new Error('画像一覧を取得できません。')
      const body: ImageResponse = await imageResponse.json()
      setImages(body.items); setPage(body.pagination.page); setTotalPages(Math.max(1, body.pagination.total_pages))
      setTotalImages(body.pagination.total)
      if (tagResponse.ok) setTags((await tagResponse.json()).items)
    } catch (e) { setNotice(e instanceof Error ? e.message : '読み込みに失敗しました。') }
    finally { setBusy(false) }
  }
  useEffect(() => { if (tab === 'library') void loadImages(1, query, activeTag) }, [tab])
  async function runScan() {
    setBusy(true); setNotice('')
    try {
      const response = await fetch(API + '/scan', { method: 'POST' })
      const body = await response.json()
      if (!response.ok) throw new Error(body.message || 'スキャンに失敗しました。')
      setNotice(`スキャン完了：追加 ${body.added} / 更新 ${body.updated} / 見つからない画像 ${body.missing}`)
      await loadImages(1)
    } catch (e) { setNotice(e instanceof Error ? e.message : 'スキャンに失敗しました。') }
    finally { setBusy(false) }
  }
  function openImage(image: MahjongImage) {
    setSelected(image)
    setEdit({ title: image.title, taken_at: image.taken_at?.slice(0, 16) || '', memo: image.memo, tags: image.tags.map(t => t.name).join(', ') })
  }
  async function saveImage() {
    if (!selected) return
    setBusy(true)
    try {
      const response = await fetch(API + '/images/' + selected.id, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: edit.title, taken_at: edit.taken_at, memo: edit.memo, tags: edit.tags.split(',').map(t => t.trim()).filter(Boolean) }),
      })
      if (!response.ok) throw new Error('保存に失敗しました。')
      setSelected(null); setNotice('画像情報を保存しました。'); await loadImages()
    } catch (e) { setNotice(e instanceof Error ? e.message : '保存に失敗しました。') }
    finally { setBusy(false) }
  }

  const calculated = useMemo(() => {
    if (!dataset) return null
    const base = requiredPoint(dataset, criteria)
    if (base === null) return { base: null, corrected: null, row: null }
    const correctionRow = dataset.hanchan_earnings.find(r => String(r['持ち点']) === criteria['持ち点'] && r['状況'] === criteria['場面'])
    const correction = correctionRow ? Number(correctionRow['補正値']) : 1
    const corrected = (base - (+criteria['供託'] * 1000) - (+criteria['本場'] * 200)) / correction
    const table = criteria['聴牌の状態'] === '副露' ? dataset.open_hand_ev : dataset.riichi_ev
    const row = table.filter(r => r['自家'] === criteria['自家'] && Number(r['アガリ素点']) > corrected)
      .sort((a, b) => Number(a['アガリ素点']) - Number(b['アガリ素点']))[0] || null
    return { base, corrected, row }
  }, [dataset, criteria])
  function update<K extends keyof Criteria>(key: K, value: Criteria[K]) {
    setCriteria(current => ({ ...current, [key]: value }))
  }
  function searchEV(e: FormEvent) {
    e.preventDefault()
    if (!calculated) return
    setResult({ base: calculated.base, corrected: calculated.corrected, row: calculated.row })
  }

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#"><span className="brand-mark">麻</span><span><strong>STUDY MAHJONG</strong><small>THREE-PLAYER MAHJONG TOOLKIT</small></span></a>
      <nav><button className={tab === 'ev' ? 'nav-item active' : 'nav-item'} onClick={() => setTab('ev')}><BookOpen size={17}/>期待値検索</button><button className={tab === 'library' ? 'nav-item active' : 'nav-item'} onClick={() => setTab('library')}><Images size={17}/>画像ライブラリ</button></nav>
    </header>
    <main className="main-content">
      {tab === 'ev' ? <section>
        <div className="page-heading"><div><div className="eyebrow">ANALYSIS / 01</div><h1>三麻 期待値検索</h1><p>局面に応じた要求打点と、必要なアガリ打点を検索します。</p></div><span className="data-status">{dataset ? 'DATA READY' : 'LOADING DATA'}</span></div>
        {dataError && <div className="notice error"><AlertCircle size={17}/>{dataError}</div>}
        <form className="panel criteria-panel" onSubmit={searchEV}>
          <div className="panel-title"><span>検索条件</span><small>局面を指定してください</small></div>
          <div className="form-grid">
            <Field label="自家" value={criteria['自家']} options={['親','子']} onChange={v => update('自家',v)}/>
            <Field label="相手" value={criteria['相手']} options={['親','子']} onChange={v => update('相手',v)}/>
            <Field label="相手の状態" value={criteria['相手の状態']} options={['立直','副露','二軒立直']} onChange={v => update('相手の状態',v)}/>
            <Field label="相手の北ドラ枚数" value={criteria['相手の北ドラの枚数']} options={['0','1','2']} onChange={v => update('相手の北ドラの枚数',v)}/>
            <Field label="巡目" value={criteria['巡目']} options={['8','11','14']} onChange={v => update('巡目',v)}/>
            <Field label="聴牌の状態" value={criteria['聴牌の状態']} options={['立直','副露','ノーテン']} onChange={v => update('聴牌の状態',v)}/>
            <Field label="聴牌形" value={criteria['聴牌形']} options={['良形','愚形']} onChange={v => update('聴牌形',v)}/>
            <Field label="聴牌打牌の放銃率" value={criteria['聴牌打牌の放銃率(%)']} options={['0','5','10','15','20']} suffix="%" onChange={v => update('聴牌打牌の放銃率(%)',v)}/>
            <Field label="場面" value={criteria['場面']} options={['東1','東2','東3','南1']} onChange={v => update('場面',v)}/>
            <Field label="持ち点" value={criteria['持ち点']} options={['15000','25000','35000','45000','55000']} suffix="点" onChange={v => update('持ち点',v)}/>
            <NumberField label="供託" value={criteria['供託']} onChange={v => update('供託',v)}/>
            <NumberField label="本場" value={criteria['本場']} onChange={v => update('本場',v)}/>
          </div>
          <div className="form-actions"><button className="primary-button" disabled={!dataset}><Search size={17}/>期待値を検索</button></div>
        </form>
        <section className="panel result-panel">
          <div className="panel-title"><span>検索結果</span><small>RESULT</small></div>
          {!result ? <div className="empty-state">検索条件を入力して「期待値を検索」を押してください。</div> :
            result.base === null || result.corrected === null ? <div className="notice warning">該当する要求打点がありません。条件を変更して再検索してください。</div> :
            <><div className="metric-grid"><Metric label="要求打点" value={yen(result.base)}/><Metric label="修正済み要求打点" value={yen(result.corrected)}/></div>
            {result.row ? <div className="result-table-wrap"><table><thead><tr>{Object.keys(result.row).map(k=><th key={k}>{k}</th>)}</tr></thead><tbody><tr>{Object.values(result.row).map((v,i)=><td key={i}>{v}</td>)}</tr></tbody></table></div> :
              <div className="notice warning">必要打点が跳満以上です。修正済み要求打点：{yen(result.corrected)}</div>}</>}
        </section>
        <section className="panel">
          <div className="panel-title"><span>放銃率一覧</span><small>DEAL-IN RATE</small></div>
          {!dataset ? <div className="empty-state">データを読み込み中...</div> : <div className="result-table-wrap"><table><thead><tr>{dealColumns.map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>{dataset.deal_in_rate.map((r,i)=><tr key={i}>{dealColumns.map(c=><td key={c}>{r[c] ?? '—'}</td>)}</tr>)}</tbody></table></div>}
        </section>
      </section> : <section>
        <div className="page-heading"><div><div className="eyebrow">REVIEW / 02</div><h1>対局画像ライブラリ</h1><p>スクリーンショットを一覧・検索し、振り返り用のメモやタグを管理します。</p></div><button className="primary-button" onClick={runScan} disabled={busy}><RefreshCw size={16} className={busy ? 'spin' : ''}/>フォルダを再スキャン</button></div>
        {notice && <div className="notice"><AlertCircle size={16}/>{notice}<button className="notice-close" onClick={()=>setNotice('')}><X size={15}/></button></div>}
        <div className="library-toolbar panel">
          <form className="search-box" onSubmit={e=>{e.preventDefault();void loadImages(1,query,activeTag)}}><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="タイトル・ファイル名・メモを検索"/><button type="submit">検索</button></form>
          <div className="tag-filter"><Tags size={16}/><select value={activeTag} onChange={e=>{setActiveTag(e.target.value);void loadImages(1,query,e.target.value)}}><option value="">すべてのタグ</option>{tags.map(t=><option key={t.id} value={t.name}>{t.name} ({t.image_count})</option>)}</select></div>
        </div>
        <div className="library-summary"><span>{totalImages.toLocaleString()} 枚</span><span>{page} / {totalPages} ページ</span></div>
        {images.length === 0 ? <div className="panel empty-state">画像がありません。画像フォルダを設定して再スキャンしてください。</div> :
          <div className="image-grid">{images.map(image=><button className="image-card" key={image.id} onClick={()=>openImage(image)}>
            <div className="image-thumb">{image.image_url ? <img src={image.image_url} loading="lazy" alt={image.title}/> : <Images size={32}/>}</div>
            <div className="image-card-body"><strong>{image.title || image.filename}</strong><small>{image.taken_at?.slice(0,10) || '日付未設定'} · {formatSize(image.file_size)}</small><div className="tag-list">{image.tags.slice(0,3).map(t=><span key={t.id}>{t.name}</span>)}</div></div>
          </button>)}</div>}
        <div className="pagination"><button disabled={page<=1 || busy} onClick={()=>void loadImages(page-1)}><ChevronLeft size={17}/>前へ</button><span>{page} / {totalPages}</span><button disabled={page>=totalPages || busy} onClick={()=>void loadImages(page+1)}>次へ<ChevronRight size={17}/></button></div>
      </section>}
    </main>
    {selected && <div className="modal-backdrop" onClick={()=>setSelected(null)}><section className="edit-modal" onClick={e=>e.stopPropagation()}>
      <div className="modal-header"><div><div className="eyebrow">IMAGE DETAILS / #{selected.id}</div><h2>画像情報を編集</h2></div><button className="icon-button" onClick={()=>setSelected(null)}><X/></button></div>
      {selected.image_url && <img className="modal-image" src={selected.image_url} alt={selected.title}/>}
      <label className="input-label">タイトル<input value={edit.title} onChange={e=>setEdit({...edit,title:e.target.value})}/></label>
      <label className="input-label">日付<input type="datetime-local" value={edit.taken_at} onChange={e=>setEdit({...edit,taken_at:e.target.value})}/></label>
      <label className="input-label">タグ（カンマ区切り）<input value={edit.tags} onChange={e=>setEdit({...edit,tags:e.target.value})}/></label>
      <label className="input-label">メモ<textarea rows={4} value={edit.memo} onChange={e=>setEdit({...edit,memo:e.target.value})}/></label>
      <div className="modal-footer"><span>{selected.filename}</span><button className="primary-button" onClick={saveImage} disabled={busy}><Save size={16}/>保存</button></div>
    </section></div>}
    <footer>STUDY MAHJONG <span>PERSONAL ANALYSIS TOOL</span></footer>
  </div>
}

function Field({label,value,options,onChange,suffix}:{label:string;value:string;options:string[];onChange:(v:string)=>void;suffix?:string}) {
  return <label className="input-label">{label}<span className="select-wrap"><select value={value} onChange={e=>onChange(e.target.value)}>{options.map(o=><option key={o} value={o}>{o}{suffix || ''}</option>)}</select></span></label>
}
function NumberField({label,value,onChange}:{label:string;value:string;onChange:(v:string)=>void}) {
  return <label className="input-label">{label}<input type="number" min="0" value={value} onChange={e=>onChange(e.target.value)}/></label>
}
function Metric({label,value}:{label:string;value:string}) {
  return <div className="metric"><small>{label}</small><strong>{value}</strong></div>
}
