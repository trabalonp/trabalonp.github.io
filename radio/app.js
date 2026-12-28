'use strict'
const $ = s=>document.querySelector(s)
const {selection,picks,genres,mixes,fold,key,https} = Catalog
const media = $('#media'), dialog = $('#popup'), main = $('#main'), input = $('#query')
const paths = {
  home:'M3 10 12 3l9 7v11h-6v-7H9v7H3z',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5',
  library:'M4 3v18M9 3v18M14 4l6 16',
  browse:'M3 10h18l-2 10H5zM4 6h16M7 3h10',
  upload:'M4 15v5h16v-5M12 15V3m-5 5 5-5 5 5',
  plus:'M4 12h16M12 4v16',close:'M5 5l14 14M5 19 19 5',
  heart:'M12 21 3.8 13C-2 6 6 .2 12 6.5 18 .2 26 6 20.2 13Z',
  history:'M3 11a9 9 0 1 1 2 7M3 4v7h6M12 7v6l4 2',
  folder:'M2 5h8l2 3h10v12H2z',
  note:'M9 17V5l12-2v12M9 17a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0M21 15a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0',
  radio:'M9.5 9.5a3.5 3.5 0 0 0 0 5m5 0a3.5 3.5 0 0 0 0-5M6.5 6.5a8 8 0 0 0 0 11m11 0a8 8 0 0 0 0-11M3.5 4a12 12 0 0 0 0 16m17 0a12 12 0 0 0 0-16M12 12h.01',
  play:'M6 3.8 20 12 6 20.2z',pause:'M5 4h4v16H5zM15 4h4v16h-4z',
  prev:'M5 4h1v16H5zM19 4 7 12l12 8z',next:'M18 4h1v16h-1zM5 4l12 8-12 8z',
  repeat:'M20 11V9a3 3 0 0 0-3-3H4l3-3M4 6l3 3M4 13v2a3 3 0 0 0 3 3h13l-3 3M20 18l-3-3',
  shuffle:'M3 6h2c6 0 7 12 13 12h3l-3-3m3 3-3 3M3 18h2q2 0 4-3M15 8q1-2 3-2h3l-3-3m3 3-3 3',
  devices:'M12 16H3V4h15v3M7 20h5M16 10h6v11h-6zM19 18.5h.01',
  queue:'M3 5h18M3 12h9M3 19h9M16 11l6 4.5-6 4.5z',
  sound:'M3 9h4l5-4v14l-5-4H3zM16 9a5 5 0 0 1 0 6M19 5a10 10 0 0 1 0 14',
  muted:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',
  expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  more:'M4 12h.2M12 12h.2M20 12h.2',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
  check:'M4 12l5 5L20 6', video:'M3 5h13v14H3zM16 10l6-3v10l-6-3z',
  list:'M3 5h18M3 12h10M3 19h8M18 13v8M14 17h8',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20'
}
const esc = s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function icon(name,solid=false) {
  const fill = solid || ['play','pause','next','prev','home'].includes(name)
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="${name==='more'?3.4:1.9}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
const button = (action,symbol,title,id='',active=false)=>`<button class="icon ${active?'active':''}" title="${esc(title)}" aria-label="${esc(title)}" data-do="${action}" data-id="${esc(id)}">${icon(symbol,active&&symbol==='heart')}</button>`
const textPair = (title,sub)=>`<span class="pair"><b>${esc(title)}</b><small>${esc(sub)}</small></span>`
const read = (name,def)=>{ try { return JSON.parse(localStorage.getItem('rs:'+name)) ?? def } catch { return def } }
function save(name,data) { try { localStorage.setItem('rs:'+name,JSON.stringify(data)) } catch { toast('No se pudo guardar en este navegador.') } }
let toastTimer
function toast(message) {
  const el = $('#toast')
  clearTimeout(toastTimer)
  el.textContent = message
  el.hidden = false
  toastTimer = setTimeout(()=>el.hidden=true,4800)
}

const library = new Map([...selection,...picks].map(t=>[t.id,t]))
const get = id=>library.get(id)
const ids = items=>items.map(t=>t.id)
const unique = array=>[...new Set(array)]
const valid = id=>typeof id==='string' && /^[a-z0-9_-]{1,80}$/i.test(id)
// Personal sources, like device files, are never published to Firebase.
const local = t=>t?.id.startsWith('file-')||!!MySources.sourceOf(t?.id)
const available = t=>!!t?.file||MySources.has(t?.id)
const savedItem = t=>local(t)?{id:t.id,name:t.name,kind:t.kind,sub:MySources.sourceOf(t.id)?
  'Vuelve a conectar '+MySources.labels[MySources.sourceOf(t.id)]:'Vuelve a elegir el archivo'}:t
function remember(t) {
  if (!t || !valid(t.id)) return
  const known = get(t.id)
  if (known && (!local(t) || available(known))) return known
  if (t.kind==='record') {
    const entry=Records.record(t)
    if (entry) library.set(entry.id,entry)
  } else if (local(t)) {
    if (t.name) library.set(t.id,savedItem(t))
  } else if (['radio','song'].includes(t.kind) && Array.isArray(t.urls)) {
    const urls = t.urls.map(https).filter(Boolean).slice(0,4)
    if (urls.length) library.set(t.id,{id:t.id,kind:t.kind,name:String(t.name).slice(0,150),
      sub:String(t.sub).slice(0,100),urls,web:https(t.web),country:String(t.country||'').slice(0,2),
      art:Number.isInteger(t.art)?t.art%9:0,genre:Number.isInteger(t.genre)?t.genre:-1,license:String(t.license||'').slice(0,8)})
  }
  return get(t.id)
}
let user=null, cloud, connected=false, devices={}, target=null, cloudPromise
let favorites=[],lists={},recent=[],stationIds=ids(selection),world=[],country='ES'
let current=selection[0], queue=ids(selection),status='paused',position=0,duration=0,shuffle=false,repeat=false
let view='', visible=[], groups=[], slide=0, limit=40, selected=null, modal='', lastVolume=75, directory='idle'
let songs=[], musicState='',musicQuery='',request,searchTimer, page=1, extras=[]
let recordResults=[],recordState='',recordRequest,recordLimit=8
let searchMode='playable',personalCache,openMix,discoveryRequest,discoveryStatus='',lastAttempt=''
let taste,discoveryIds=[],listenCounted=false
const failedSongs=new Set()
const recordCache=new Map()
let fileLinks={},linkedRecords={}
const linkKey=name=>user?name+':'+user.uid:name
function linkCopy(entry,file) {
  if (file) {
    fileLinks[entry.id]=file.id
    linkedRecords[entry.id]=Records.record(entry)
  } else {
    delete fileLinks[entry.id]
    delete linkedRecords[entry.id]
  }
  save(linkKey('record-files'),fileLinks)
  save(linkKey('linked-records'),linkedRecords)
  personalCache=null
}
let fileIndex=new Map()
function updateFileIndex() {
  personalCache=null
  fileIndex=new Map()
  for (const t of imported()) {
    if (t.kind!=='song') continue
    const key=Records.key(t.name)+'|'+Records.key(t.sub.split(' · ')[0])
    // An ambiguous filename needs an explicit choice.
    fileIndex.set(key,fileIndex.has(key)?null:t.id)
  }
}
function playable(t) {
  if (local(t)&&!available(t)) return null
  if (t?.kind!=='record') return t
  const manual=fileLinks[t.id]
  const match=get(manual??fileIndex.get(Records.key(t.name)+'|'+Records.key(t.sub)))
  return available(match)?match:null
}
const playableQueue=items=>unique(items.map(playable).filter(Boolean))
const scope = ()=>user?.uid || 'guest'
const remote = ()=>!!(user && connected && target && target!==cloud?.id && devices[target])
const active = ()=>['playing','loading','retry'].includes(status)
const snapshot = list=>list.map(get).filter(Boolean).map(savedItem)
function persist() {
  personalCache=null
  const items = snapshot(unique([...favorites,...recent,...Object.keys(taste.plays),...discoveryIds,...Object.values(lists).flatMap(l=>l.items)]))
  save(scope(),{favorites,lists,recent,items,taste,discoveryIds})
}
function restore() {
  discoveryRequest?.abort()
  personalCache=openMix=null
  discoveryStatus=lastAttempt=''
  const state = read(scope(),{})
  // Keep old device-wide file matches, but never inherit another account's Drive IDs.
  const legacy=Object.fromEntries(Object.entries(read('record-files',{})).filter(([,id])=>id.startsWith('file-')))
  fileLinks=read(linkKey('record-files'),legacy)
  linkedRecords=read(linkKey('linked-records'),Object.fromEntries(Object.entries(read('linked-records',{})).filter(([id])=>legacy[id])))
  Object.values(linkedRecords).forEach(remember)
  taste={genres:[],plays:{},hidden:[],rotation:0,loaded:'',...state.taste}
  discoveryIds=state.discoveryIds||[]
  state.items?.forEach(remember)
  favorites = state.favorites||[]
  lists = state.lists||{}
  recent = state.recent||[]
}
restore()
const last = get(recent[0])
if (last && !local(last)) { current=last; queue=unique([last.id,...(last.kind==='radio'?stationIds:recent)]) }

function personal() {
  const today=Recommendations.day()
  if (personalCache?.date===today) return personalCache
  const signals=keys=>keys.map(get).filter(Boolean).map(t=>playable(t)||t)
  const pool=playableQueue([...imported(),...signals([...favorites,...recent,...Object.keys(taste.plays),
    ...Object.values(lists).flatMap(l=>l.items),...discoveryIds]),...picks])
    .filter(t=>t.kind==='song'&&!failedSongs.has(t.id))
  personalCache={date:today,...Recommendations.build({pool,likes:signals(favorites),history:signals(recent),profile:taste,dayKey:today})}
  return personalCache
}
function currentMix(key) {
  return personal().cards.find(m=>m.key===key)
}
async function discover(force=false) {
  const {date,top}=personal()
  const preferred=top.length?top[taste.rotation%Math.min(3,top.length)]:1
  const tag=genres[preferred][2]
  const stamp=date+'-'+tag+'-'+taste.rotation
  if (!force && (stamp===taste.loaded||stamp===lastAttempt)) return
  discoveryRequest?.abort()
  const request=discoveryRequest=new AbortController()
  lastAttempt=stamp
  discoveryStatus='loading'
  try {
    // Only the genre is sent. Search terms, filenames and play counts stay out of this request.
    const data=await Catalog.tracks(tag,request.signal,1+taste.rotation%3)
    if (request.signal.aborted) return
    data.forEach(remember)
    discoveryIds=unique([...ids(data),...discoveryIds]).slice(0,70)
    taste.loaded=stamp
    persist()
    discoveryStatus=data.length?'ready':'empty'
  } catch {
    if (request.signal.aborted) return
    discoveryStatus='error'
  }
  // An open playlist and the active queue stay in their chosen order during playback.
  if (view.startsWith('personal/')&&!active()) openMix=currentMix(view.split('/')[1])
  if (['home','music','playlists'].includes(view)||view.startsWith('personal/')) render()
}
function countListen() {
  if (listenCounted||current.kind!=='song'||remote()) return
  listenCounted=true
  const plays=taste.plays
  const count=(plays[current.id]||0)+1
  delete plays[current.id]
  plays[current.id]=count
  const keys=Object.keys(plays)
  if (keys.length>150) delete plays[keys[0]]
  persist()
}
function editTaste() {
  show('taste','Personaliza tus mezclas',`<p>Elige estilos para tus recomendaciones. También cuentan tus favoritos, las emisoras que escuchas y las canciones que repites.</p>
    <div class="tasteChoices">${genres.map(([name],i)=>`<label class="pill dark"><input type="checkbox" value="${i}" ${taste.genres.includes(i)?'checked':''}>${name}</label>`).join('')}</div>
    <div class="actions"><button class="pill green" data-do="saveTaste">Actualizar mezclas</button>
      ${taste.hidden.length?'<button class="pill dark" data-do="unhide">Restaurar ocultas</button>':''}</div>
    <p class="sourceNote">El historial de escucha se guarda en este navegador.</p>`)
}
function personalSection() {
  const {cards,top}=personal()
  const started=top.length||recent.length||favorites.length
  return `<section class="personal"><div class="sectionHead"><h2>Para ti</h2>
    <button class="tasteButton" data-do="taste">${icon('heart')} Tus gustos</button></div>
    ${!started?'<p>Elige tus estilos o empieza a escuchar para personalizar estas playlists.</p>':''}
    <div class="dailyCards">${cards.map(m=>`<div class="dailyCard">
      <a href="#personal/${m.key}"><span class="tile photo p${m.art}"></span>${textPair(m.name,m.sub)}</a>
      ${button('playPersonal','play','Reproducir '+m.name,m.key)}</div>`).join('')}</div>
    ${!cards.length?'<p>Importa música o restaura las canciones ocultas desde Tus gustos.</p>':''}</section>`
}
function personalPage(key) {
  if (openMix?.key!==key) openMix=currentMix(key)
  const mix=openMix
  if (!mix) return `<h1>Para ti</h1><p>Todavía no hay suficientes canciones para esta lista.</p>${personalSection()}`
  return `<div class="mixHero"><span class="art photo p${mix.art}"></span><div><small>PARA TI · RADIOSTREAM</small>
    <h1>${esc(mix.name)}</h1><p>${esc(mix.sub)} · ${mix.items.length} canciones</p></div></div>
    <div class="actions"><button class="pill green" data-do="all">${icon('play')} Reproducir</button>
      ${button('random','shuffle','Reproducir en aleatorio')}
      <button class="pill dark" data-do="savePersonal">${icon('plus')} Guardar copia</button>
      <button class="pill dark" data-do="renew">Actualizar</button>
      <button class="pill dark" data-do="taste">Tus gustos</button></div>
    ${discoveryStatus==='loading'?'<p>Buscando más música de tus estilos…</p>':''}
    ${discoveryStatus==='error'?'<p>Sin conexión con los catálogos. Se usa tu selección disponible.</p>':''}
    ${rows(mix.items)}`
}

const logos = {
  los40:'<span class="forty"><i>LOS</i><em>4</em><strong>0</strong></span>',
  dial:'<span class="dial"><i>cadena</i>dial</span>',
  europa:'<span class="europa">europa<strong>fm</strong></span>',
  rock:'<span class="rock">ROCK<span>FM</span></span>',
  c100:'<span class="c100"><i>CADENA</i>100</span>',
  kiss:'<span class="kiss">KISS<i>FM</i></span>',
  ser:'<span class="ser">SER</span>', r3:'<span class="ser">radio 3</span>'
}
function art(t) {
  if (t.kind==='record'||t.source==='youtube') return `<span class="art recordArt">${icon(t.source?'video':'note')}${t.cover?`<img loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="" src="${esc(t.cover)}">`:''}</span>`
  const logo = Object.hasOwn(logos,t.id) && logos[t.id]
  if (logo) return `<span class="art logo l-${t.id}">${logo}</span>`
  let i = t.art ?? genres.findIndex(g=>new RegExp(g[1]).test(fold(t.sub)))
  if (i<0) i=t.name.length%9
  return `<span class="art photo p${i}">${t.kind==='radio'?`<strong>${esc(t.name)}</strong>`:local(t)?icon(t.kind==='video'?'video':'note'):''}</span>`
}
const collection = (route,symbol,title,sub,style)=>`<a class="sideRow ${view===route?'chosen':''}" href="#${route}"><span class="tile ${style}">${icon(symbol,symbol==='heart')}</span>${textPair(title,sub)}</a>`
function libraryHTML() {
  return `<div class="libHead"><a href="#library">${icon('library')} Tu biblioteca</a>${button('create','plus','Crear playlist')}</div>
    ${collection('likes','heart','Tus me gusta',favorites.length===1?'1 guardado':favorites.length+' guardados','purple')}
    ${collection('history','history','Historial','Escuchados recientemente','blue')}
    ${collection('files','folder','Mi música y vídeos','Biblioteca personal','teal')}
    ${collection('sources','globe','Mis conexiones','Drive y YouTube','blue')}
    <hr><a href="#playlists" class="sideTitle">Tus playlists</a>
    ${Object.entries(lists).map(([k,l])=>collection('list/'+k,'note',l.name,l.items.length===1?'1 pista':l.items.length+' pistas','gray')).join('')}
    <button class="sideRow add" data-do="create"><span class="tile">${icon('plus')}</span>Crear playlist</button>
    <hr><a class="sideTitle" href="#playlists">Para ti</a>
    ${personal().cards.map(m=>`<a class="sideRow" href="#personal/${m.key}"><span class="tile photo p${m.art}"></span>${textPair(m.name,m.sub)}</a>`).join('')}
    <div class="spacer"></div><button class="connect" data-do="devices">${icon('devices')} ${remote()?'Control remoto':'Conectar dispositivo'}</button>`
}
function hero() {
  const t = [selection[0],selection[3],selection[7]][slide]
  const sub = ['Los éxitos del momento, en directo desde España.','Grandes clásicos y lo mejor del rock internacional.','Electrónica y dance para subir el ritmo.'][slide]
  return `<section class="hero slide${slide}">
    <div class="eyebrow">${icon('radio')} Radio destacada</div>
    <h1>${t.name}</h1><p>${sub}</p>
    <div class="heroActions"><button class="green pill" data-do="start" data-id="${t.id}">${active()&&t.id===current.id?icon('pause')+' Pausar':icon('play')+' Escuchar'}</button>
      ${likeButton(t)}${button('options','more','Más opciones',t.id)}</div>
    <div class="slides">${[0,1,2].map(n=>`<button data-do="slide" data-id="${n}" class="${slide===n?'on':''}" aria-label="Destacada ${n+1}"></button>`).join('')}</div>
  </section>`
}
function head(title,route) {
  return `<div class="sectionHead"><h2>${esc(title)}</h2>${route?`<a href="#${route}">Ver todo ${icon('right')}</a>`:''}</div>`
}
function cards(items,all=false) {
  return `<div class="cards ${all?'all':''}" data-group="${groups.push(items)-1}">${items.map(t=>`<div class="card">
    <button data-do="start" data-id="${t.id}">${art(t)}<span class="hoverPlay">${icon(current.id===t.id&&active()?'pause':'play')}</span>${textPair(t.name,t.sub)}</button>
    ${button('options','more','Opciones de '+t.name,t.id)}
  </div>`).join('')}</div>`
}
function genreGrid(all=false) {
  return `<div class="cards genres ${all?'all':''}">${genres.slice(0,all?9:6).map(([name],i)=>`<a href="#genre/${i}" class="art photo p${i}"><strong>${name}</strong></a>`).join('')}</div>`
}
const likeButton = t=>button('like','heart',favorites.includes(t.id)?'Quitar de Tus me gusta':'Añadir a Tus me gusta',t.id,favorites.includes(t.id))
function rows(items,empty='No hay resultados.') {
  visible=playableQueue(items)
  if (!items.length) return `<p class="empty">${esc(empty)}</p>`
  return `<div class="rows" data-group="${groups.push(visible)-1}">${items.slice(0,limit).map((t,index)=>t.kind==='record'?recordRow(t,index,items.length):`<div class="row ${current.id===t.id?'playingRow':''}">
    <button class="rowMain" data-do="${MySources.sourceOf(t.id)&&!available(t)?'sources':'start'}" data-id="${t.id}"><span class="index">${current.id===t.id&&active()?icon('pause'):!playable(t)?icon('folder'):t.kind!=='radio'?icon('play'):index+1}</span>
    ${art(t)}${textPair(t.name,t.sub)}</button>
    <small>${failedSongs.has(t.id)?'No disponible':t.kind==='radio'?esc(t.country)+' · Radio':esc(MySources.labels[MySources.sourceOf(t.id)]||t.license||'Local')}</small>
    ${view.startsWith('list/')?`<span class="move">${index?button('up','left','Subir pista',t.id):''}${index+1<items.length?button('down','right','Bajar pista',t.id):''}</span>`:
      t.kind!=='radio'&&playable(t)?button('addTo','plus','Añadir a playlist',t.id):''}
    ${likeButton(t)}${button('options','more','Opciones de '+t.name,t.id)}</div>`).join('')}</div>
    ${items.length>limit?'<button class="pill dark" data-do="more">Mostrar más</button>':''}`
}
function group(title,items,empty,action='') {
  const body=rows(items,empty)
  const outside=items.some(t=>!playable(t))
  return `<div class="group"><h1>${esc(title)}</h1>${action}</div>
    ${outside?'<p>Solo sonarán las pistas disponibles. Vuelve a conectar tu biblioteca o vincula los archivos que faltan.</p>':''}
    ${visible.length?`<div class="actions"><button data-do="all" class="pill green">${icon('play')} Reproducir${outside?' aquí ('+visible.length+')':''}</button> ${button('random','shuffle','Reproducir en aleatorio')}</div>`:''}${body}`
}
function recordRow(t,index,total) {
  const file=playable(t)
  const listening=file?.id===current.id
  const details=[t.sub,t.album].filter(Boolean).join(' · ')
  const actions=view.startsWith('list/')?`<span class="move">${index?button('up','left','Subir pista',t.id):''}${index+1<total?button('down','right','Bajar pista',t.id):''}</span>`:button('addTo','plus','Añadir a playlist',t.id)
  const open=`<button class="provider" data-do="attach" data-id="${t.id}" aria-label="Vincular mi copia"><span>Vincular</span>${icon('folder')}</button>`
  return `<div class="row recordRow ${listening?'playingRow':''}">
    <button class="rowMain" data-do="${file?'start':'options'}" data-id="${file?.id||t.id}" title="${esc(t.name+' · '+details)}">
      ${art(t)}${textPair(t.name,details)}
    </button>
    <small>${t.seconds?time(t.seconds):''}</small>
    ${file?button('start',listening&&active()?'pause':'play','Reproducir mi archivo',file.id,true):open}
    ${file||view.startsWith('list/')?actions:''}${file||favorites.includes(t.id)?likeButton(t):''}${button('options','more','Opciones de '+t.name,t.id)}
  </div>`
}
function recordSection() {
  if (!recordResults.length) {
    if (recordState==='loading') return '<p>Buscando títulos, artistas y álbumes…</p>'
    if (recordState==='error') return '<p>No se pudo consultar el catálogo.</p><button class="pill dark" data-do="recordsRetry">Reintentar</button>'
    return '<p>Sin coincidencias en el catálogo internacional.</p>'
  }
  const result=recordResults.slice(0,recordLimit)
  return `<p class="sourceNote">Datos de Apple Music y MusicBrainz · ${icon('folder')} Vincula tu copia · ${icon('play')} Escucha aquí</p>
    ${rows(result)}
    ${recordResults.length>recordLimit?'<button class="pill dark" data-do="moreRecords">Más resultados</button>':''}`
}
function musicResults(matches=[]) {
  const retry=`<button class="pill dark" data-do="retry">Reintentar</button>`
  const combined=unique([...ids(matches),...ids(songs)]).map(get).filter(t=>t&&!failedSongs.has(t.id))
  const index=groups.length
  const actions=view==='search'&&combined.length>1?`<div class="searchModes searchActions">
    <button class="pill green" data-do="playResults" data-id="${index}">${icon('play')} Reproducir (${combined.length})</button>
    <button class="pill dark" data-do="saveResults" data-id="${index}">${icon('plus')} Crear playlist</button>
  </div>`:''
  const result=combined.length?actions+rows(combined):''
  if (musicState==='loading') return result+'<p class="empty">Buscando más canciones…</p>'
  if (musicState==='error') return result+'<p class="empty">Los catálogos en línea no responden.</p>'+retry
  return (result||'<p class="empty">No hay canciones disponibles para esta búsqueda. Puedes importar tu copia desde el dispositivo o Google Drive.</p>')+
    (songs.length && musicState!=='end'?'<button class="pill dark" data-do="nextPage">Más canciones</button>':'')
}
function playlists(filter='',mine=true) {
  const choices=mixes.map((mix,i)=>({...mix,route:'mix/'+i}))
  if (filter) choices.unshift(...personal().cards.map(m=>({...m,route:'personal/'+m.key})))
  if (mine) {
    for (const [id,l] of Object.entries(lists)) {
      choices.unshift({name:l.name,sub:l.items.length===1?'1 pista':l.items.length+' pistas',
        route:'list/'+id,art:get(l.items[0])?.art??7})
    }
  }
  const results=choices.filter(l=>matches(l,filter))
  if (!results.length) return ''
  return `<div class="cards all mixes">${results.map(l=>`<a class="card" href="#${l.route}">
    <span class="art photo p${l.art}"><span class="mixStamp">${icon('queue')}</span></span>
    ${textPair(l.name,l.sub)}</a>`).join('')}</div>`
}
function matches(t,q) {
  const text=fold([t.name,t.sub,t.file?.name||''].join(' ')).replace(/[^\p{L}\p{N}]+/gu,' ')
  return q.split(/[^\p{L}\p{N}]+/gu).every(term=>text.includes(term))
}
function mixItems(mix) {
  const base=mix.tracks.map(i=>picks[i])
  const seen=new Set(base.map(t=>t.urls[0]))
  return [...base,...songs.filter(t=>!seen.has(t.urls[0]))]
}
function mixPage(mix) {
  if (!mix) return '<h1>Playlist no disponible</h1>'
  const items=mixItems(mix)
  return `<div class="mixHero"><span class="art photo p${mix.art}"></span>
    <div><small>PLAYLIST · RADIOSTREAM</small><h1>${esc(mix.name)}</h1><p>${mix.sub} · ${items.length} canciones</p></div></div>
    <div class="actions"><button class="pill green" data-do="all">${icon('play')} Reproducir</button>
      ${button('random','shuffle','Reproducir en aleatorio')}
      <button class="pill dark" data-do="copyMix">${icon('plus')} Guardar playlist</button>
    </div>${rows(items)}
    ${musicState==='loading'?'<p>Buscando más canciones…</p>':''}
    ${musicState==='error'?'<button class="pill dark" data-do="retry">Reintentar búsqueda en línea</button>':''}
    ${musicState==='done'?'<button class="pill dark" data-do="nextPage">Más canciones</button>':''}`
}
function imported() { return [...library.values()].filter(available) }
let sourceBusy=''
function sourcesPage(files) {
  const tracks=files.filter(t=>t.source)
  const card=(id,symbol,description)=>{
    const linked=MySources.connected(id)
    const count=tracks.filter(t=>t.source===id).length
    const action=(key,title,style='dark')=>`<button class="pill ${style}" data-do="${key}" data-id="${id}" ${sourceBusy?'disabled':''}>${title}</button>`
    return `<article class="sourceCard">
      <div class="sourceTitle"><span class="tile ${id==='drive'?'teal':'purple'}">${icon(symbol)}</span>
        ${textPair(MySources.labels[id],sourceBusy===id?'Conectando…':linked?'Conectado · '+count+(count===1?' pista':' pistas'):'Sin conectar')}</div>
      <p>${description}</p>
      <div class="searchModes">${linked&&id==='drive'?action('pickSource','Elegir audios','white'):''}
      ${action('connectSource',linked?'Actualizar':'Conectar',linked?'dark':'white')}
      ${linked?action('disconnectSource','Desconectar'):''}</div>
    </article>`
  }
  return `<h1>Mis conexiones</h1>
    <p>Busca en tu biblioteca, crea playlists y escucha aquí. Al recargar tendrás que volver a conectar tu cuenta.</p>
    ${!user?'<button data-do="account" class="pill green">Iniciar sesión con Google</button>':''}
    <div class="sourceGrid">
      ${card('drive','folder','Elige tus audios de Drive. Cada canción se carga cuando la reproduces y puede aparecer en tus mixes diarios.')}
      ${card('youtube','video','Ve los vídeos públicos y ocultos que has subido a tu canal y que permiten reproducción integrada.')}
    </div>
    ${tracks.length?group('Biblioteca conectada',tracks):'<p>También puedes añadir tus archivos sin iniciar sesión.</p><button class="pill dark" data-do="import">Añadir música</button>'}`
}
function replaceSource(source,tracks) {
  const belongs=id=>MySources.sourceOf(id)===source
  const keep=new Set([...favorites,...recent,...Object.keys(taste.plays),...Object.values(lists).flatMap(l=>l.items)])
  for (const [id,t] of library) {
    if (!belongs(id)) continue
    if (keep.has(id)) library.set(id,savedItem(t))
    else library.delete(id)
  }
  for (const t of tracks) library.set(t.id,t)
  queue=queue.filter(id=>!belongs(id)||MySources.has(id))
  if (belongs(current.id)) {
    if (MySources.has(current.id)) current=get(current.id)
    else {
      sequence++
      player.stop()
      status='paused'
      position=duration=playStarted=0
      if (!queue.length) queue=ids(selection)
      current=get(queue[0])||selection[0]
    }
  }
  openMix=null
  updateFileIndex()
  persist()
  render()
}
async function connectSource(source,pick) {
  if (!Object.hasOwn(MySources.labels,source)||sourceBusy) return
  if (!user) {
    await account()
    if (user) toast('Ahora pulsa Conectar para autorizar '+MySources.labels[source]+'.')
    return
  }
  const uid=user.uid
  sourceBusy=source
  render()
  try {
    const tracks=await MySources.connect(source,cloud,pick)
    if (uid!==user?.uid) return
    replaceSource(source,tracks)
    toast(tracks.length?'Biblioteca actualizada. Ya puedes buscar y reproducir aquí.':
      source==='drive'?'Elige archivos de audio para añadirlos a tu biblioteca.':'No se encontraron vídeos de tu canal que permitan reproducción integrada.')
  } catch (e) {
    if (uid!==user?.uid||e.name==='AbortError') return
    toast(e.code==='auth/popup-blocked'?'Permite ventanas emergentes para conectar con Google.':
      e.code?'No se completó la autorización de Google. Vuelve a intentarlo.':e.message||'No se pudo conectar la biblioteca.')
  } finally {
    if (uid===user?.uid) {sourceBusy='';render()}
  }
}
function content() {
  const [route,param] = view.split('/')
  const genre=genres[Number(param)]
  const list=lists[param]
  const files=imported()
  const add=`<button class="pill white" data-do="import">${icon('plus')} Añadir música</button>`
  const connect=`<a class="pill dark" href="#sources">${icon('globe')} Mis conexiones</a>`
  const all=stationIds.map(get)
  visible=[]
  groups=[]
  switch (route) {
    case 'library':return `<div class="libraryMobile">${libraryHTML()}</div>`
    case 'likes':return group('Tus me gusta',favorites.map(get).filter(Boolean),'Pulsa el corazón de una emisora o canción para guardarla aquí.')
    case 'history':return group('Historial',recent.map(get).filter(Boolean),'Aquí aparecerá lo último que escuches.',recent.length?'<button class="pill dark" data-do="clear">Borrar historial</button>':'')
    case 'sources':return sourcesPage(files)
    case 'files':return group('Mi música y vídeos',files,'Añade archivos o conecta tu biblioteca para escucharlos aquí.',add)+connect
    case 'playlists':return `<div class="group"><h1>Playlists</h1><button class="pill white" data-do="create">${icon('plus')} Crear playlist</button></div>${personalSection()}${head('Tu colección y selecciones por estilo')}${playlists()}`
    case 'personal':return personalPage(param)
    case 'mix':return mixPage(mixes[Number(param)])
    case 'videos':return group('Vídeos',files.filter(t=>t.kind==='video'),'Importa tus vídeos o conecta tu canal de YouTube para verlos aquí.',add)+connect
    case 'list':return list?group(list.name,list.items.map(get).filter(Boolean),'Busca una canción y pulsa + para añadirla a esta playlist.',button('edit','more','Editar playlist',param))+
      `<div class="actions"><button class="pill dark" data-do="search">${icon('search')} Buscar canciones</button></div>`:'<h2>Playlist no disponible</h2>'
    case 'queue':return group('Cola de reproducción',queue.map(get).filter(Boolean),'La cola está vacía.',queue.length>1?'<button class="pill dark" data-do="trim">Vaciar cola</button>':'')
    case 'genres':return head('Explora por género')+genreGrid(true)
    case 'picks':return group('Selección gratuita · CC0',picks)
    case 'radios':{
      const data = country==='ES'?all:world.map(get)
      return `<div class="group"><h1>Radios</h1><select id="country" aria-label="País">${Object.entries({ES:'España',MX:'México',AR:'Argentina',CO:'Colombia',US:'Estados Unidos',GB:'Reino Unido',FR:'Francia',IT:'Italia',DE:'Alemania',PT:'Portugal',ALL:'Todo el mundo'}).map(([id,name])=>`<option value="${id}" ${id===country?'selected':''}>${name}</option>`).join('')}</select></div>
        ${directory==='error'?`<p>Sin conexión con Radio Browser. ${country==='ES'?'Se muestra la selección española.':''} <button class="pill dark" data-do="refresh">Reintentar</button></p>`:''}
        ${directory==='loading'?'<p>Actualizando emisoras…</p>':''}
        ${rows(data,'Sin emisoras disponibles.')}`
    }
    case 'genre':
    case 'music':{
    const matched = genre ? all.filter(t=>new RegExp(genre[1]).test(fold(t.sub+' '+t.name))) : []
    const free = genre ? picks.filter(t=>t.art===Number(param)) : picks
      return `<div class="group"><h1>${genre?genre[0]:'Música'}</h1>${add}</div>
        ${genre?'':personalSection()+head('Playlists por estilo','playlists')+playlists('',false)}
        ${!genre&&files.length?head('Tu música','files')+cards(files.slice(0,6)):''}
        ${free.length?head('Selección gratuita · CC0','picks')+cards(free.slice(0,6)):''}
        ${head('Canciones')}<p>Música CC0 y de dominio público de Openverse y Wikimedia Commons.</p>${musicResults()}
        ${genre?'':head('Explora por género','genres')+genreGrid()}${matched.length?head('Radios de España')+cards(matched.slice(0,12),true):''}`
    }
    case 'search':{
      const q=fold(input.value)
      if (!q) return personalSection()+head('Playlists','playlists')+playlists()+head('Explora por género')+genreGrid(true)
      const found=unique([...(country==='ES'?stationIds:world),...extras]).map(get).filter(t=>matches(t,q))
      const own=playableQueue(unique([...ids(files),...Object.keys(fileLinks),...ids(picks),...favorites,...recent,...discoveryIds,...Object.values(lists).flatMap(l=>l.items)])
        .map(get).filter(t=>t&&t.kind!=='radio'&&matches(t,q)))
      const collections=playlists(q)
      const top=`<div class="group"><h1>Resultados para «${esc(input.value.trim())}»</h1>${add}</div>
        <div class="searchModes">${[['playable','Escuchar aquí'],['external','Vincular música']].map(([id,name])=>
          `<button class="pill ${searchMode===id?'white':'dark'}" data-do="searchMode" data-id="${id}" aria-pressed="${searchMode===id}">${name}</button>`).join('')}</div>`
      if (searchMode==='external') return top+head('Catálogo internacional')+
        '<p>Busca los datos de una canción o álbum y vincula tus archivos para escucharlos en RadioStream.</p>'+recordSection()
      return top+`${head('Canciones y archivos')}${musicResults(own)}
        ${!own.length&&!songs.length?connect:''}
        ${collections?head('Playlists')+collections:''}
        ${found.length?head('Radios')+rows(found):''}`
    }
    case 'album':{
      if (recordState==='loading') return '<p>Consultando el álbum…</p>'
      if (!recordResults.length) return '<p>No se pudo cargar el álbum.</p><button class="pill dark" data-do="recordsRetry">Reintentar</button>'
      const first=recordResults[0]
      return `<div class="mixHero">${art(first)}<div><small>ÁLBUM</small><h1>${esc(first.album)}</h1><p>${esc(first.sub)} · ${recordResults.length} canciones</p></div></div>
        ${recordResults.some(playable)?'<button data-do="saveAlbum" class="pill white">Guardar disponibles como playlist</button>':''}
        <p>Vincula tus archivos para escuchar el álbum aquí.</p>${rows(recordResults)}`
    }
    default:
      visible=all
      return hero()+personalSection()+
        (recent.length?head('Escuchado recientemente','history')+cards(recent.map(get).filter(Boolean).slice(0,6)):'')+
        head('Radios populares en España','radios')+cards(selection.slice(0,6))+
        head('Canciones gratis','picks')+cards(picks.slice(0,6))+head('Playlists por estilo','playlists')+playlists('',false)+head('Explora por género','genres')+genreGrid()
  }
}

function render() {
  $('#library').innerHTML=libraryHTML()
  const route=view==='picks'?'music':/^(mix|list|personal)\//.test(view)?'playlists':view.split('/')[0]
  const nav = {home:'Todo',music:'Música',playlists:'Playlists',radios:'Radios',videos:'Vídeos'}
  $('#tabs').innerHTML=Object.entries(nav).map(([id,title])=>`<a href="#${id}" class="${route===id?'chosen':''}">${title}</a>`).join('')
  $('#view').innerHTML=content()
  $('#mobile').querySelectorAll('button,a').forEach(el=>el.classList.toggle('active',el.hash==='#'+view||el.dataset.do===route))
  $('#tools a').classList.toggle('active',route==='queue')
  $('#login').textContent=user?user.displayName?.split(' ')[0]||'Mi cuenta':'Iniciar sesión'
  $('#tools [data-do=devices]').classList.toggle('active',remote())
  updatePlayer()
}
// Keep metadata only for the current result set, library, queue and recent plays.
function pruneCatalog() {
  if (library.size<450) return
  const keep=new Set([current.id,selected?.id,...queue,...stationIds,...world,...extras,...ids(songs),...ids(recordResults),...discoveryIds,...Object.keys(taste.plays),
    ...ids(picks),...Object.keys(fileLinks),...favorites,...recent,...Object.values(lists).flatMap(l=>l.items)])
  for (const [id,t] of library) if (!keep.has(id)&&!available(t)) library.delete(id)
}
function go(route) {
  if (location.hash==='#'+route) navigate()
  else location.hash=route
}
function navigate() {
  openMix=null
  searchMode='playable'
  pruneCatalog()
  view=location.hash.slice(1)||'home'
  if (innerWidth>760 && view==='library') view='likes'
  if (view!=='search') input.value=''
  const i = Number(view.split('/')[1])
  limit=40
  main.scrollTop=0
  request?.abort()
  recordRequest?.abort()
  clearTimeout(searchTimer)
  if (view.startsWith('album/')) findRecords(view.split('/')[1],true)
  if (view==='music'||(view.startsWith('genre/')&&genres[i])) searchMusic(genres[i]?.[2]||'music')
  if (view.startsWith('mix/')&&mixes[i]) searchMusic(mixes[i].query)
  if (view==='search') { input.focus(); scheduleSearch() }
  if (view==='radios' && directory==='idle') loadDirectory()
  if (['home','music','playlists'].includes(view)||view.startsWith('personal/')) discover()
  render()
}
window.addEventListener('hashchange',navigate)
input.addEventListener('input',()=>{
  if (view!=='search') go('search')
  else scheduleSearch()
})
function scheduleSearch() {
  pruneCatalog()
  clearTimeout(searchTimer)
  request?.abort()
  const q = input.value.trim()
  recordRequest?.abort()
  recordResults=[];recordLimit=8;recordState='loading'
  extras=[]; songs=[]; musicState=q?'loading':''; limit=40; main.scrollTop=0
  render()
  if (!q) return
  searchTimer=setTimeout(async()=>{
    if (searchMode==='external' && (!recordRequest||recordRequest.signal.aborted)) findRecords(q)
    searchMusic(Catalog.musicTerm(q))
    if (q.length<2) return
    try {
      const result=await Catalog.stations(country==='ALL'?'':country,q)
      if (view==='search' && input.value.trim()===q) {
        extras=mergeStations(result)
        render()
      }
    } catch { /* the built-in selection remains searchable */ }
  },550)
}
async function findRecords(q,album=false) {
  recordRequest?.abort()
  const controller=recordRequest=new AbortController()
  const cacheKey=(album?'album:':'search:')+fold(q)
  recordResults=[]
  recordState='loading'
  function display(items,state) {
    recordResults=items.map(remember).filter(Boolean)
    recordState=state
    if (view==='search'||view.startsWith('album/')) render()
  }
  if (recordCache.has(cacheKey)) return display(recordCache.get(cacheKey),'ready')
  render()
  const sources=album?[Records.album]:[Records.searchApple,Records.searchWorld]
  const batches=[]
  let successful=0
  await Promise.all(sources.map(async(source,i)=>{
    try {
      batches[i]=await source(q,controller.signal)
      if (controller.signal.aborted) return
      successful++
      const merged=album?batches[i]:Records.merge(batches.flat())
      if (merged.length) display(merged,'ready')
    } catch { /* The other catalogue may still have results. */ }
  }))
  if (controller.signal.aborted) return
  const result=album?batches.flat():Records.merge(batches.flat())
  if (result.length) {
    if (recordCache.size>=12) recordCache.delete(recordCache.keys().next().value)
    recordCache.set(cacheKey,result)
  }
  display(result,successful?'ready':'error')
}
const musicCache = new Map()
async function searchMusic(q,n=1) {
  request?.abort()
  const controller=request=new AbortController()
  musicQuery=q
  if (n===1) songs=[]
  musicState='loading'
  render()
  try {
    const cacheKey=q+'@'+n
    const data=musicCache.get(cacheKey)||await Catalog.tracks(q,controller.signal,n)
    if (controller.signal.aborted) return
    if (musicCache.size>=10) musicCache.delete(musicCache.keys().next().value)
    musicCache.set(cacheKey,data)
    data.forEach(remember)
    const activeMix=view.startsWith('mix/')&&mixes[Number(view.split('/')[1])]
    const extend=activeMix && active() && ids(mixItems(activeMix)).join()===queue.join()
    songs=unique([...ids(songs),...ids(data)]).map(get)
    if (extend) { queue=ids(mixItems(activeMix)); publish() }
    musicState=data.length?'done':'end'
    page=n
  } catch {
    if (controller.signal.aborted) return
    musicState='error'
  }
  render()
}
function mergeStations(items) {
  return unique(items.map(t=>{
    const same=t.country==='ES' && selection.find(s=>key(s.name)===key(t.name))
    if (same) {
      same.urls=unique(same.urls.concat(t.urls)).slice(0,4)
      library.set(t.id,t)
      return same.id
    }
    library.set(t.id,t)
    return t.id
  }))
}
async function loadDirectory() {
  const code=country
  directory='loading'
  world=[]
  render()
  try {
    const data=await Catalog.stations(code==='ALL'?'':code)
    if (country!==code) return
    if (!data.length) throw Error()
    const result=mergeStations(data)
    if (code==='ES') stationIds=unique([...ids(selection),...result])
    else world=result
    directory='done'
  } catch { if (country===code) directory='error' }
  render()
}
$('#main').addEventListener('change',e=>{
  if (e.target.id==='country') { country=e.target.value; loadDirectory() }
})

const player=createPlayer(media,handleStatus,()=>{countListen();advance(1,true)},(seconds,length)=>{
  position=seconds
  duration=length
  progress()
})
let sequence=0, retried=false
async function recoverStation(t,token) {
  const previous=new Set(t.urls)
  try {
    const result=await Catalog.stations(t.country,t.name)
    if (sequence!==token) return
    const fresh=result.filter(r=>key(r.name)===key(t.name)).flatMap(r=>r.urls).filter(u=>!previous.has(u))
    if (fresh.length) {
      t.urls=unique([...fresh,...previous]).slice(0,4)
      player.play({...t,urls:unique(fresh).slice(0,2)})
      return
    }
  } catch { /* Let the listener use the station website. */ }
  if (sequence===token) handleStatus('error')
}
let playStarted=0, lastPush=0, autoSkips=0
function time(s) { return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0') }
function range(el,value,max=100) {
  el.max=max || 1
  el.value=value
  el.style.setProperty('--played',(max?Math.min(value/max,1)*100:0)+'%')
}
function progress() {
  const live=current.kind==='radio'
  $('#progress').hidden=live
  $('#live').hidden=!live
  $('#live').innerHTML=`<span></span>${status==='playing'?'EN DIRECTO':status==='error'?'SIN SEÑAL':active()?'CONECTANDO':'RADIO EN DIRECTO'}<span></span>`
  if (live) return
  $('#elapsed').textContent=time(position)
  $('#duration').textContent=time(duration)
  range($('#seek'),position,duration)
  if ($('#bigSeek')) range($('#bigSeek'),position,duration)
  $('#seek').disabled=!duration
}
function transport() {
  return button('shuffle','shuffle','Aleatorio','',shuffle)+button('prev','prev','Anterior')+
    button('toggle',active()?'pause':'play',active()?'Pausar':'Reproducir')+
    button('next','next','Siguiente')+button('repeat','repeat','Repetir pista','',repeat)
}
function updateVolume(n) {
  n=Math.min(100,Math.max(0,Number(n)||0))
  if (n) lastVolume=n
  media.volume=n/100
  media.muted=!n
  player.screen.volume(n)
  range($('#volume'),n)
  const mute=$('#mute')
  mute.innerHTML=icon(n?'sound':'muted')
  mute.title=n?'Silenciar':'Activar sonido'
  mute.setAttribute('aria-label',mute.title)
  save('volume',n)
}
function updatePlayer() {
  const feedback={error:current.kind==='radio'?'Sin señal · Ver opciones':'No disponible · Reintentar',blocked:'Pulsa para continuar',loading:'Conectando…',retry:'Probando otra señal…'}
  const sub = remote()?'En '+devices[target].name:feedback[status]||current.sub
  $('#now').innerHTML=art(current)+textPair(current.name,sub)
  if (player.screen.isOpen()) $('#screenInfo').innerHTML=textPair(current.name,current.sub)
  const liked=favorites.includes(current.id)
  $('#heart').innerHTML=icon('heart',liked)
  $('#heart').classList.toggle('active',liked)
  $('#heart').title=liked?'Quitar de Tus me gusta':'Añadir a Tus me gusta'
  $('#heart').setAttribute('aria-label',$('#heart').title)
  $('#controls').innerHTML=transport()
  document.title=(active()?current.name+' · ':'')+'RadioStream'
  progress()
  if (dialog.open && modal==='now') nowPlaying()
  if ('mediaSession' in navigator) {
    navigator.mediaSession.playbackState=status==='playing'&&!remote()?'playing':'paused'
    navigator.mediaSession.metadata=new MediaMetadata({title:current.name,artist:current.sub,album:'RadioStream'})
  }
}
function handleStatus(next,message) {
  if (next==='error' && !retried && current.kind==='radio') {
    retried=true
    status='retry'
    updatePlayer()
    recoverStation(current,sequence)
    return
  }
  const wasActive=active()
  status=next
  if (next==='playing') {
    if (failedSongs.delete(current.id)) personalCache=null
    if (!playStarted) {
      recent=unique([current.id,...recent]).slice(0,30)
      persist()
      render()
    }
    playStarted=Date.now()
  } else if (next==='blocked') toast('El navegador necesita que pulses reproducir en este dispositivo.')
  else if (next==='error') {
    if (current.kind==='song' && !local(current)) {
      failedSongs.add(current.id)
      personalCache=openMix=null
    }
    if (autoSkips>0 && skipUnavailable(current)) return
    toast(message||'No se pudo reproducir '+current.name+'. '+(current.source?'Revisa Mis conexiones.':'Prueba otra pista.'))
  }
  if (wasActive!==active() || next==='error') render()
  else updatePlayer()
  if (['error','blocked','playing'].includes(next)) publish()
}
function skipUnavailable(t) {
  const index=queue.indexOf(t.id)
  const next=queue.slice(index+1).map(get).map(playable).find(Boolean)
  if (!next || index<0) return false
  toast('No está disponible «'+t.name+'». Pasamos a la siguiente pista.')
  play(next,0,autoSkips-1)
  return true
}
function play(t,offset=0,skips=0) {
  if (t?.kind==='record') t=playable(t)
  if (!t) return
  autoSkips=skips
  if (local(t)&&!available(t)) {
    if (skips && skipUnavailable(t)) return
    if (skips) pause()
    if (MySources.sourceOf(t.id)) {
      go('sources')
      return toast(t.sub)
    }
    else $('#files').click()
    toast('Vuelve a elegir el archivo en este dispositivo.')
    return
  }
  sequence++
  retried=false
  if (local(t)) {
    if (remote()) toast('Los archivos solo se reproducen en este dispositivo.')
    target=null
  }
  if (!local(t)&&user&&!remote()) target=cloud.id
  if (!offset||t.id!==current.id) listenCounted=false
  current=t
  position=offset; duration=0; playStarted=0; status='loading'
  if (!queue.includes(t.id)) queue=unique([t.id,...queue])
  if (remote()) { status='playing'; publish() }
  else {
    if (t.source==='youtube' && dialog.open) dialog.close()
    player.play(t,offset)
    if (local(t) && user && connected) cloud.write('playback',null)
    if (t.kind==='video' && !t.source && !dialog.open) nowPlaying()
  }
  render()
}
function pause() {
  sequence++
  if (!remote()) {
    if (player.screen.canResume()) player.screen.pause()
    else if (current.source==='drive'&&media.readyState>=2&&status==='playing') media.pause()
    else player.stop()
  }
  status='paused'
  publish()
  render()
}
function toggle() {
  if (active()) return pause()
  if (player.screen.canResume()) return player.screen.resume()
  if (current.source==='drive'&&media.readyState>=2&&media.paused&&!media.ended) {
    const token=sequence
    return media.play().catch(()=>{if (sequence===token) play(current,position)})
  }
  play(current,position)
}
function advance(direction,ended=false) {
  const index=queue.indexOf(current.id)
  if (ended && repeat) return play(current)
  if (ended && !shuffle && index>=queue.length-1) { position=0; pause(); return }
  let next=(index+direction+queue.length)%queue.length
  if (shuffle && direction>0 && queue.length>1) next=(index+1+Math.floor(Math.random()*(queue.length-1)))%queue.length
  play(get(queue[next]),0,ended?3:0)
}
function seek(value) {
  if (!duration) return
  position=Number(value)
  if (player.screen.isOpen()) player.screen.seek(position)
  else if (!remote() && media.readyState) media.currentTime=position
  progress()
  publish()
}
media.addEventListener('timeupdate',()=>{
  if (remote() || !media.readyState || current.kind==='radio') return
  position=media.currentTime
  duration=Number.isFinite(media.duration)?media.duration:0
  if (status==='playing'&&duration && position>=Math.min(20,duration/2)) countListen()
  progress()
  if (status==='playing' && Date.now()-lastPush>12000 && Object.keys(devices).length>1) publish()
})
$('#seek').oninput=e=>seek(e.target.value)
$('#volume').oninput=e=>updateVolume(e.target.value)
$('#volume').onchange=()=>publish()
updateVolume(read('volume',75))
if ('mediaSession' in navigator) {
  for (const [action,handler] of Object.entries({
    play:()=>{if(!active()) toggle()},pause:()=>{if(active()) pause()},
    nexttrack:()=>advance(1),previoustrack:()=>advance(-1),seekto:e=>seek(e.seekTime)
  })) { try { navigator.mediaSession.setActionHandler(action,handler) } catch {} }
}

function show(type,title,html) {
  if (player.screen.isOpen()&&active()) pause()
  if (dialog.contains(media)) { media.hidden=true; document.body.append(media) }
  modal=type
  dialog.innerHTML=`<div class="modalHead"><h2 id="modalTitle">${esc(title)}</h2>${button('close','close','Cerrar')}</div>${html}`
  if (!dialog.open) dialog.showModal()
}
dialog.addEventListener('close',()=>{
  if (!dialog.open) { modal=''; media.hidden=true; document.body.append(media) }
})
dialog.addEventListener('click',e=>{
  if (e.target===dialog) {
    const r=dialog.getBoundingClientRect()
    if (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) dialog.close()
  }
})
function nowPlaying() {
  if (current.source==='youtube') {
    if (dialog.open) dialog.close()
    if (!player.screen.isOpen()) play(current,position)
    else $('#youtubeMount iframe')?.focus()
    return
  }
  const video=current.kind==='video'
  if (modal==='now' && video && dialog.contains(media) && dialog.dataset.item===current.id) {
    $('.bigControls').innerHTML=transport()
    const heart=dialog.querySelector('[data-do=like]')
    if (heart) heart.outerHTML=likeButton(current)
    return
  }
  dialog.dataset.item=current.id
  show('now',remote()?'Control remoto':'Reproductor',`<div class="bigArt">${video?'':art(current)}</div>
    <div class="group">${textPair(current.name,current.sub)}${likeButton(current)}${button('options','more','Más opciones',current.id)}</div>
    <div class="bigControls">${transport()}</div>
    ${current.kind!=='radio'?'<input id="bigSeek" type="range" min="0" step="0.1" aria-label="Posición de la pista">':''}
    <div class="actions">${button('devices','devices','Conectar dispositivo')}${button('queue','queue','Ver cola')}
    ${video?button('fullscreen','expand','Vídeo a pantalla completa'):''}</div>`)
  if (video) { $('.bigArt').append(media); media.hidden=false }
  if ($('#bigSeek')) { range($('#bigSeek'),position,duration); $('#bigSeek').oninput=e=>seek(e.target.value) }
}
function option(action,symbol,title,id='',on=false) {
  return `<button data-do="${action}" data-id="${esc(id)}" class="option ${on?'active':''}">${icon(symbol)}${esc(title)}</button>`
}
function options(t) {
  selected=t
  const listId=view.split('/')[1]
  if (t.kind==='record') {
    const file=playable(t)
    return show('options',t.name,
      `<div class="recordDetails">${art(t)}${textPair(t.sub,t.album||'Grabación')}</div>`+
      (t.albumId?option('openAlbum','note','Ver álbum',t.albumId):'')+
      (file?option('localCopy','play','Reproducir mi archivo',file.id):'')+
      option('attach','folder',file?'Cambiar archivo vinculado':'Vincular mi copia de la canción',t.id)+
      (file||favorites.includes(t.id)?option('like','heart',favorites.includes(t.id)?'Quitar de Tus me gusta':'Añadir a Tus me gusta',t.id):'')+
      (file?option('addTo','list','Añadir a playlist',t.id):'')+
      (view.startsWith('list/')&&lists[listId]?.items.includes(t.id)?option('unlist','close','Quitar de esta playlist',t.id):''))
  }
  show('options',t.name,
    option('like','heart',favorites.includes(t.id)?'Quitar de Tus me gusta':'Añadir a Tus me gusta',t.id)+
    (playable(t)?option('enqueue','queue','Añadir a la cola',t.id)+option('addTo','list','Añadir a playlist',t.id):'')+
    (t.kind==='song'?option('hideSong','close',taste.hidden.includes(t.id)?'Volver a recomendar':'No recomendar esta canción',t.id):'')+
    (view==='queue'&&current.id!==t.id?option('dequeue','close','Quitar de la cola',t.id):'')+
    (view.startsWith('list/')&&lists[listId]?.items.includes(t.id)?option('unlist','close','Quitar de esta playlist',t.id):'')+
    (t.file?option('forget','close','Quitar de este navegador',t.id):'')+
    (MySources.sourceOf(t.id)?option('sources','globe','Mis conexiones'):'')+
    (t.web?`<p>${esc(t.license||'Fuente')} · ${esc(new URL(t.web).hostname)}</p>`:''))
}
function listEditor(id=null,add=null,items=[],name='') {
  show('edit',id?'Editar playlist':'Crear playlist',`<form id="editForm">
    <input required maxlength="60" placeholder="Nombre de la playlist" aria-label="Nombre de la playlist" value="${esc(lists[id]?.name||name)}">
    ${items.length?`<p>Se guardarán las ${items.length} pistas de esta búsqueda.</p>`:''}
    <div class="actions"><button class="pill green" type="submit">${id?'Guardar':'Crear'}</button>
    ${id?`<button type="button" class="pill dark" data-do="delete" data-id="${id}">Eliminar</button>`:''}</div></form>`)
  const field=$('#editForm input')
  field.focus()
  $('#editForm').onsubmit=e=>{
    e.preventDefault()
    if (!field.value.trim()) return
    const k=id||'pl_'+crypto.randomUUID()
    lists[k]={name:field.value.trim(),items:lists[k]?.items|| (add?[add.id]:items)}
    saveList(k)
    dialog.close()
    if (!add) go('list/'+k)
    else toast('Guardado en la playlist.')
  }
}
function chooseCopy(t) {
  selected=t
  const files=imported().filter(f=>f.kind==='song')
  const renderChoices=q=>{
    const results=files.filter(f=>matches(f,fold(q)))
    $('#copies').innerHTML=results.slice(0,40).map(f=>option('bindFile','note',f.name+' · '+f.sub,f.id)).join('')||
      '<p>No se han encontrado canciones en este dispositivo.</p>'
  }
  show('attach',t.name,`<p>Elige tu copia de la canción para reproducirla aquí. La asociación se guarda solo en este navegador.</p>
    <input id="findCopy" type="search" aria-label="Buscar en mis archivos" placeholder="Buscar en mis archivos">
    <div id="copies"></div>
    <label class="saveFiles"><input type="checkbox" id="keepCopy" ${keepFiles?'checked':''}> Guardar el nuevo archivo en este navegador</label>`+
    (fileLinks[t.id]?option('unbind','close','Desvincular archivo',t.id):'')+
    option('bindNew','upload','Elegir mi archivo y reproducir',t.id))
  $('#findCopy').oninput=e=>renderChoices(e.target.value)
  $('#keepCopy').onchange=e=>keepFiles=e.target.checked
  renderChoices('')
}
function saveList(k) {
  persist()
  if (user) {
    const list=lists[k]
    cloud.write('radioLists/'+k,list?{name:list.name,items:snapshot(list.items).filter(t=>!local(t))}:null)
  }
  render()
}
function favorite(t) {
  const remove=favorites.includes(t.id)
  favorites=remove?favorites.filter(id=>id!==t.id):[t.id,...favorites]
  persist()
  if (user&&!local(t)) cloud.write('favorites/'+t.id,remove?null:t)
  render()
  toast(remove?'Eliminado de Tus me gusta':'Guardado en Tus me gusta')
}

let importing=false, keepFiles=true
function importMenu() {
  if (importing) return toast('Ya hay una importación en curso.')
  show('import','Añadir música',
    option('choose','note','Elegir canciones o vídeos')+
    ('webkitdirectory' in $('#folder')?option('folder','folder','Importar una carpeta'):'')+
    option('sources','globe','Conectar Drive o mi canal de YouTube')+
    option('drive','folder','Importar copias de Google Drive')+
    `<label class="saveFiles"><input type="checkbox" id="keepFiles" ${keepFiles?'checked':''}> Guardar una copia en este navegador</label>
    <p>La copia ocupa espacio en este dispositivo y está disponible para quien use este perfil del navegador. Los archivos no se suben a Firebase.</p>`)
  $('#keepFiles').onchange=e=>keepFiles=e.target.checked
}
async function importMusic(batch) {
  if (!batch.length) return toast('No se encontraron archivos de música o vídeo.')
  if (importing) return
  importing=true
  let errors=0,temporary=0
  dialog.close()
  try {
    for (const [index,entry] of batch.entries()) {
      if (index%10===0) toast('Importando '+(index+1)+' de '+batch.length+'…')
      try {
        const file=typeof entry==='function'?await entry():entry
        const t=await MusicLibrary.describe(file)
        if (keepFiles) {
          try { await MusicLibrary.save(t) } catch { temporary++ }
        }
        library.set(t.id,t)
      } catch { errors++ }
    }
    updateFileIndex()
    persist()
    if (batch.length>errors) go('files')
    toast('Importados: '+(batch.length-errors)+'.'+(temporary?' Solo en esta sesión: '+temporary+'.':'')+(errors?' Fallos: '+errors+'.':''))
  } finally { importing=false }
}
for (const el of [$('#files'),$('#folder')]) {
  el.onchange=()=>{
    const batch=[...el.files].filter(MusicLibrary.supported)
    el.value=''
    if (batch.length) importMusic(batch)
    else toast('No hay archivos compatibles en la selección.')
  }
}
$('#songCopy').onchange=async e=>{
  const file=e.target.files[0],entry=selected
  e.target.value=''
  if (!file || entry?.kind!=='record') return
  try {
    const song=await MusicLibrary.describe(file)
    if (song.kind!=='song'||!MusicLibrary.supported(file)) return toast('Selecciona un archivo de audio compatible.')
    if (keepFiles) {
      try { await MusicLibrary.save(song) } catch { toast('Sin espacio para guardar la copia. Disponible durante esta sesión.') }
    }
    library.set(song.id,song)
    linkCopy(entry,song)
    updateFileIndex()
    dialog.close()
    queue=[song.id]
    play(song)
  } catch { toast('No se pudo leer el archivo de audio.') }
}
async function forget(id) {
  try { await MusicLibrary.remove(id) } catch { toast('No se pudo acceder al almacenamiento local.') }
  if (current.id===id) { pause(); current=selection[0]; position=duration=0 }
  queue=queue.filter(k=>k!==id)
  if (!queue.includes(current.id)) queue.unshift(current.id)
  favorites=favorites.filter(k=>k!==id)
  recent=recent.filter(k=>k!==id)
  for (const l of Object.values(lists)) l.items=l.items.filter(k=>k!==id)
  library.delete(id)
  delete taste.plays[id]
  openMix=null
  for (const [k,v] of Object.entries(fileLinks)) if (v===id) linkCopy({id:k},null)
  updateFileIndex()
  selected=null
  persist()
  dialog.close()
  render()
}

function showDevices() {
  const localOnly=local(current)
  const info=!user?'Inicia sesión con Google en tus dispositivos y abre RadioStream en ambos.':
    !connected?'Esperando conexión con Firebase…':localOnly?'Tu biblioteca personal se reproduce en el dispositivo donde la autorizaste.':
    'Elige dónde escuchar. Si el navegador bloquea el audio, pulsa reproducir en el dispositivo de destino.'
  show('devices','Conectar dispositivo',`<p>${info}</p>`+
    option('target','devices','Este dispositivo',cloud?.id||'',!remote())+
    (user && connected && !localOnly ? Object.entries(devices).filter(([id])=>id!==cloud.id)
      .map(([id,d])=>option('target','devices',d.name,id,id===target)).join(''):'')+
    (!user?option('account','globe','Iniciar sesión con Google'):''))
}
// A single owner decodes audio. Other browsers only render state and send commands.
function publish() {
  if (!connected || !user || !target || local(current)) return
  lastPush=Date.now()
  const items=snapshot(queue).filter(t=>!local(t))
  const start=Math.max(0,items.findIndex(t=>t.id===current.id)-25)
  cloud.write('playback',{stationId:current.id,item:current,activeDevice:target,
    isPlaying:active(),position,duration,volume:Number($('#volume').value),
    items:items.slice(start,start+60),shuffle,repeat,sender:cloud.id,updatedAt:lastPush})
}
function incoming(state) {
  if (!user || !cloud || state.sender===cloud.id) return
  if (!state.activeDevice || !state.stationId) {
    if (target) { sequence++;player.stop();target=null;status='paused';render() }
    return
  }
  const t=get(state.stationId)||remember(state.item)
  if (!t || local(t) || t.kind==='record') return
  const mine=state.activeDevice===cloud.id
  const changed=target!==state.activeDevice || current.id!==t.id
  if (changed || !mine || !state.isPlaying) { sequence++; player.stop() }
  target=state.activeDevice
  current=t
  position=Number(state.position)||0;duration=Number(state.duration)||0
  if (Array.isArray(state.items)) queue=ids(state.items.map(remember).filter(t=>t&&!local(t)&&t.kind!=='record'))
  if (!queue.includes(t.id)) queue.unshift(t.id)
  shuffle=!!state.shuffle;repeat=!!state.repeat
  if (state.volume!=null) updateVolume(state.volume)
  if (mine && state.isPlaying) {
    if (changed || !active()) {
      playStarted=0;retried=false
      player.play(t,position)
    } else if (duration && Math.abs(media.currentTime-position)>1) media.currentTime=position
  } else status=state.isPlaying && remote()?'playing':'paused'
  render()
}
function initCloud() {
  if (cloudPromise) return cloudPromise
  cloudPromise=connectCloud({
    error:toast,
    account(account) {
      if (user?.uid===account?.uid) return
      sequence++
      const leaving=!!user
      if (user || !local(current)) { player.stop(); status='paused'; position=duration=0 }
      if (leaving) {
        MySources.clear()
        sourceBusy=''
        for (const id of library.keys()) if (MySources.sourceOf(id)) library.delete(id)
        selected=null
        updateFileIndex()
      }
      user=account; target=null; devices={}; connected=false
      save('signed',!!user)
      restore()
      if (['home','music','playlists'].includes(view)||view.startsWith('personal/')) discover()
      if (leaving) {
        dialog.close()
        current=selection[0]
        queue=ids(selection)
        if (view.startsWith('list/')) go('home')
      }
      render()
    },
    connection(value) {
      connected=value
      if (!value && target && target!==cloud?.id) { target=null; status='paused' }
      render()
    },
    devices(value) {
      devices=Object.fromEntries(Object.entries(value).filter(([k,d])=>valid(k)&&k.startsWith('rs_')&&d?.name))
      if (target && target!==cloud.id && !devices[target]) { target=null; status='paused' }
      if (modal==='devices'&&dialog.open) showDevices()
      render()
    },
    async favorites(data) {
      const account=user?.uid
      const keys=Object.keys(data).filter(valid)
      keys.forEach(id=>remember(data[id]))
      favorites=unique([...favorites.filter(id=>local(get(id))),...keys])
      persist()
      render()
      const old=keys.filter(k=>!get(k)&&/^[a-f\d-]{36}$/i.test(k))
      for (let i=0;i<old.length;i+=40) {
        try {
          const result=await Catalog.stations('','',old.slice(i,i+40).join(','))
          if (account!==user?.uid) return
          mergeStations(result);persist();render()
        } catch { break }
      }
    },
    lists(value) {
      const next={}
      for (const [k,l] of Object.entries(value)) {
        if (!valid(k)||!k.startsWith('pl_')||!l?.name) continue
        const existing=lists[k]?.items||[]
        const shared=Array.isArray(l.items)?ids(l.items.map(remember).filter(Boolean)):[]
        // Preserve the positions of private files when Firebase echoes a playlist.
        const items=[...shared]
        existing.forEach((id,index)=>{if (local(get(id))) items.splice(index,0,id)})
        next[k]={name:String(l.name),items:unique(items)}
      }
      lists=next
      persist()
      render()
    },
    playback:incoming
  }).then(c=>cloud=c).catch(e=>{cloudPromise=null;throw e})
  return cloudPromise
}
async function account() {
  if (user) {
    show('account',user.displayName||'Mi cuenta',`<p>${esc(user.email)}</p>`+
      option('devices','devices','Mis dispositivos')+option('logout','close','Cerrar sesión'))
    return
  }
  dialog.close()
  try {
    $('#login').disabled=true
    const client=await initCloud()
    await client.login()
  } catch (e) {
    toast(e.code==='auth/popup-blocked'?'Permite ventanas emergentes y vuelve a intentarlo.':'No se pudo iniciar sesión con Google. Tu biblioteca local sigue disponible.')
  } finally { $('#login').disabled=false }
}
document.addEventListener('click',async e=>{
  const el=e.target.closest('[data-do]')
  if (!el) return
  e.preventDefault()
  const {do:action,id}=el.dataset
  const t=get(id)||current
  const listId=view.split('/')[1]
  switch(action) {
    case 'start': {
      if (current.id===t.id && active()) { pause(); break }
      const container=el.closest('[data-group]')
      queue=ids(groups[container?.dataset.group]||selection)
      play(t,current.id===t.id?position:0)
      break
    }
    case 'all': case 'random':
      queue=ids(visible);shuffle=action==='random'
      play(visible[shuffle?Math.floor(Math.random()*queue.length):0],0,3);break
    case 'slide':slide=Number(id);render();break
    case 'searchMode':
      searchMode=id
      if (id==='external'&&!recordResults.length) findRecords(input.value.trim())
      else render()
      break
    case 'playResults':case 'saveResults':{
      const tracks=groups[id]
      if (view!=='search'||!tracks?.length) break
      if (action==='playResults') {
        queue=ids(tracks)
        shuffle=repeat=false
        play(tracks[0],0,3)
      } else {
        listEditor(null,null,ids(tracks),input.value.trim().slice(0,60))
      }
      break
    }
    case 'playPersonal':{
      const mix=currentMix(id)
      if (!mix) break
      queue=ids(mix.items)
      shuffle=repeat=false
      play(mix.items[0],0,3)
      break
    }
    case 'savePersonal':{
      if (!openMix) break
      const k='pl_'+crypto.randomUUID()
      lists[k]={name:openMix.name+' · '+new Date().toLocaleDateString('es-ES'),items:ids(openMix.items)}
      saveList(k);go('list/'+k)
      break
    }
    case 'taste':editTaste();break
    case 'unhide':
      taste.hidden=[]
      persist();openMix=null;dialog.close();render();break
    case 'saveTaste':
      taste.genres=[...dialog.querySelectorAll('input:checked')].map(el=>Number(el.value))
      taste.rotation=0
      persist();openMix=null;dialog.close();discover();render();break
    case 'renew':
      taste.rotation++
      persist();openMix=null;discover(true);render();break
    case 'hideSong':
      taste.hidden=taste.hidden.includes(id)?taste.hidden.filter(k=>k!==id):[...taste.hidden,id]
      persist();openMix=null;dialog.close();render()
      toast(taste.hidden.includes(id)?'Se ha quitado de tus recomendaciones.':'Se ha vuelto a incluir en tus recomendaciones.')
      break
    case 'browse':go('genres');break
    case 'search':go('search');break
    case 'more':limit+=40;render();break
    case 'moreRecords':recordLimit+=16;limit=Math.max(limit,recordLimit);render();break
    case 'recordsRetry':
      if (view.startsWith('album/')) findRecords(listId,true)
      else findRecords(input.value.trim())
      break
    case 'openAlbum':dialog.close();go('album/'+id);break
    case 'saveAlbum':{
      const tracks=playableQueue(recordResults)
      if (!tracks.length) break
      const k='pl_'+crypto.randomUUID()
      lists[k]={name:recordResults[0].album||recordResults[0].name,items:ids(tracks)}
      saveList(k);go('list/'+k)
      break
    }
    case 'attach':chooseCopy(t);break
    case 'bindNew':selected=t;$('#songCopy').click();break
    case 'localCopy':dialog.close();queue=[t.id];play(t);break
    case 'bindFile':
      if (selected?.kind==='record'&&available(t)) {
        linkCopy(selected,t)
        dialog.close();render();toast('Archivo vinculado en este navegador.')
      }
      break
    case 'unbind':
      linkCopy(t,null)
      dialog.close();render()
      break
    case 'refresh':loadDirectory();break
    case 'retry':searchMusic(musicQuery);break
    case 'nextPage':searchMusic(musicQuery,page+1);break
    case 'toggle':toggle();break
    case 'next':advance(1);break
    case 'prev':advance(-1);break
    case 'repeat':repeat=!repeat;updatePlayer();publish();break
    case 'shuffle':shuffle=!shuffle;updatePlayer();publish();break
    case 'mute':updateVolume(Number($('#volume').value)?0:lastVolume);publish();break
    case 'like':if (modal==='options') dialog.close();favorite(t);break
    case 'options':options(t);break
    case 'clear':recent=[];taste.plays={};persist();render();break
    case 'close':dialog.close();break
    case 'queue':dialog.close();go('queue');break
    case 'enqueue':
      if (!queue.includes(t.id)) { queue.push(t.id);toast('Añadido al final de la cola') }
      else toast('Ya está en la cola')
      dialog.close();publish();render();break
    case 'dequeue':queue=queue.filter(k=>k!==id);dialog.close();publish();render();break
    case 'trim':queue=[current.id];publish();render();break
    case 'now':nowPlaying();break
    case 'fullscreen':
      try {
        if (media.webkitEnterFullscreen) media.webkitEnterFullscreen()
        else await media.requestFullscreen()
      } catch { toast('Este navegador no permite la pantalla completa.') }
      break
    case 'import':importMenu();break
    case 'choose':$('#files').click();break
    case 'folder':$('#folder').click();break
    case 'closeScreen':
      player.stop();status='paused';render();break
    case 'sources':dialog.close();go('sources');break
    case 'connectSource':case 'pickSource':await connectSource(id,action==='pickSource');break
    case 'disconnectSource':
      MySources.clear(id)
      replaceSource(id,[])
      toast('Conexión cerrada en este navegador.')
      break
    case 'drive':
      dialog.close()
      if (!user) {
        await account()
        if (user) importMenu()
        break
      }
      try {
        const files=await cloud.selectDrive()
        if (files.length) await importMusic(files)
      } catch {
        toast('No se pudo acceder a Drive. Revisa los permisos de Google Drive y Google Picker.')
      }
      break
    case 'forget':show('forget','¿Quitar este archivo?',`<p>Se quitará de la biblioteca y de tus playlists en este navegador. El archivo original se conserva.</p>`+option('confirmForget','close','Quitar '+t.name,id));break
    case 'confirmForget':await forget(id);break
    case 'copyMix':{
      const mix=mixes[Number(listId)]
      const k='pl_'+crypto.randomUUID()
      lists[k]={name:mix.name,items:ids(mixItems(mix))}
      saveList(k);go('list/'+k)
      break
    }
    case 'up':case 'down':{
      const items=lists[listId].items
      const i=items.indexOf(id),j=i+(action==='up'?-1:1)
      if (i>=0 && j>=0 && j<items.length) {
        ;[items[i],items[j]]=[items[j],items[i]]
        saveList(listId)
      }
      break
    }
    case 'create':listEditor();break
    case 'createWith':listEditor(null,selected);break
    case 'edit':listEditor(id);break
    case 'delete':show('delete','¿Eliminar la playlist?',option('confirmDelete','close','Eliminar «'+lists[id].name+'»',id));break
    case 'confirmDelete':delete lists[id];saveList(id);dialog.close();go('library');break
    case 'addTo':
      selected=t
      show('add','Añadir a playlist',option('createWith','plus','Nueva playlist')+
        Object.entries(lists).map(([k,l])=>option('insert',l.items.includes(id)?'check':'note',l.name,k)).join(''))
      break
    case 'insert':lists[id].items=unique([...lists[id].items,selected.id]);saveList(id);dialog.close();toast('Guardado en la playlist');break
    case 'unlist':lists[listId].items=lists[listId].items.filter(k=>k!==id);saveList(listId);dialog.close();break
    case 'devices':showDevices();break
    case 'target':{
      dialog.close()
      if (!user || !connected || local(current) || id===target) break
      sequence++
      const playing=active()
      player.stop()
      target=id
      if (target===cloud.id && playing) play(current,position)
      else publish()
      render()
      break
    }
    case 'account':account();break
    case 'logout':
      dialog.close()
      if (target===cloud.id) pause()
      try { await cloud.logout() } catch { toast('No se pudo cerrar sesión.') }
      break
  }
})
document.addEventListener('keydown',e=>{
  if (e.target.closest('input,button,select,a')||dialog.open||e.altKey||e.ctrlKey||e.metaKey) return
  if (e.code==='Space') {e.preventDefault();toggle()}
  if (e.key==='/') {e.preventDefault();input.focus()}
})
navigate()
document.addEventListener('visibilitychange',()=>{
  if (!document.hidden && personalCache?.date!==Recommendations.day() && ['home','music','playlists'].includes(view)) {
    discover()
    render()
  }
})
document.addEventListener('error',e=>{
  if (e.target.matches?.('.recordArt img')) e.target.remove()
},true)
MusicLibrary.all().then(saved=>{
  for (const t of saved) {
    if (valid(t.id)&&t.id.startsWith('file-')&&t.file instanceof Blob) library.set(t.id,t)
  }
  if (saved.length) { updateFileIndex(); render() }
}).catch(()=>{keepFiles=false})
if (read('signed',false)) initCloud().catch(()=>toast('Firebase no está disponible. Modo local activo.'))
