'use strict'
const $ = s=>document.querySelector(s)
const {selection,picks,genres,fold,key,https} = Catalog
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
  external:'M14 4h6v6M20 4 9 15M9 5H4v15h15v-5',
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
const link = (url,label)=>`<a class="out" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ${icon('external')}</a>`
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
const local = t=>t?.id.startsWith('file-')
const savedItem = t=>local(t)?{id:t.id,name:t.name,kind:t.kind,sub:'Vuelve a elegir el archivo'}:t
function remember(t) {
  if (!t || !valid(t.id)) return
  const known = get(t.id)
  if (known && (!local(t) || known.file)) return known
  if (local(t)) {
    if (t.name) library.set(t.id,savedItem(t))
  } else if (['radio','song'].includes(t.kind) && Array.isArray(t.urls)) {
    const urls = t.urls.map(https).filter(Boolean).slice(0,4)
    if (urls.length) library.set(t.id,{id:t.id,kind:t.kind,name:String(t.name).slice(0,150),
      sub:String(t.sub).slice(0,100),urls,web:https(t.web),country:String(t.country||'').slice(0,2),
      art:Number.isInteger(t.art)?t.art%9:0,license:String(t.license||'').slice(0,8)})
  }
  return get(t.id)
}
let user=null, cloud, connected=false, devices={}, target=null, cloudPromise
let favorites=[],lists={},recent=[],stationIds=ids(selection),world=[],country='ES'
let current=selection[0], queue=ids(selection),status='paused',position=0,duration=0,shuffle=false,repeat=false
let view='', visible=[], groups=[], slide=0, limit=40, selected=null, modal='', lastVolume=75, directory='idle'
let songs=[], musicState='',musicQuery='',request,searchTimer, page=1, extras=[]
const scope = ()=>user?.uid || 'guest'
const remote = ()=>!!(user && connected && target && target!==cloud?.id && devices[target])
const active = ()=>['playing','loading','retry'].includes(status)
const snapshot = list=>list.map(get).filter(Boolean).map(savedItem)
function persist() {
  const items = snapshot(unique([...favorites,...recent,...Object.values(lists).flatMap(l=>l.items)]))
  save(scope(),{favorites,lists,recent,items})
}
function restore() {
  const state = read(scope(),{})
  state.items?.forEach(remember)
  favorites = state.favorites||[]
  lists = state.lists||{}
  recent = state.recent||[]
}
restore()
const last = get(recent[0])
if (last && !local(last)) { current=last; queue=unique([last.id,...(last.kind==='radio'?stationIds:recent)]) }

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
    ${collection('files','folder','Archivos locales','En este dispositivo','teal')}
    <hr><div class="sideTitle">Tus playlists</div>
    ${Object.entries(lists).map(([k,l])=>collection('list/'+k,'note',l.name,l.items.length===1?'1 pista':l.items.length+' pistas','gray')).join('')}
    <button class="sideRow add" data-do="create"><span class="tile">${icon('plus')}</span>Crear playlist</button>
    <hr><div class="sideTitle">Acceso rápido</div>
    ${[0,1,2,5].map(i=>`<a class="sideRow" href="#genre/${i}"><span class="tile photo p${i}"></span>${textPair(genres[i][0],'Mix de radios')}</a>`).join('')}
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
  visible=items
  if (!items.length) return `<p class="empty">${esc(empty)}</p>`
  return `<div class="rows" data-group="${groups.push(items)-1}">${items.slice(0,limit).map((t,index)=>`<div class="row ${current.id===t.id?'playingRow':''}">
    <button class="rowMain" data-do="start" data-id="${t.id}"><span class="index">${current.id===t.id&&active()?icon('pause'):index+1}</span>
    ${art(t)}${textPair(t.name,t.sub)}</button>
    <small>${t.kind==='radio'?esc(t.country)+' · Radio':esc(t.license||'Local')}</small>
    ${likeButton(t)}${button('options','more','Opciones de '+t.name,t.id)}</div>`).join('')}</div>
    ${items.length>limit?'<button class="pill dark" data-do="more">Mostrar más</button>':''}`
}
function group(title,items,empty,action='') {
  return `<div class="group"><h1>${esc(title)}</h1>${action}</div>${items.length?`<div class="actions"><button data-do="all" class="pill green">${icon('play')} Reproducir</button> ${button('random','shuffle','Reproducir en aleatorio')}</div>`:''}${rows(items,empty)}`
}
function services(q) {
  const term=encodeURIComponent(q)
  return `<div class="services">${link('https://music.youtube.com/search?q='+term,'YouTube Music')+link('https://www.youtube.com/results?search_query='+term,'YouTube')+link('https://open.spotify.com/search/'+term,'Spotify')}</div>`
}
function musicResults() {
  const retry=`<button class="pill dark" data-do="retry">Reintentar</button>`
  if (musicState==='loading') return '<p class="empty">Buscando en Openverse…</p>'
  if (musicState==='error') return '<p class="empty">Openverse no responde o ha limitado las búsquedas.</p>'+retry
  return rows(songs,'No hay pistas de dominio público o CC0 para esta búsqueda.')+
    (songs.length && musicState!=='end'?'<button class="pill dark" data-do="nextPage">Más canciones</button>':'')
}
function imported() { return [...library.values()].filter(t=>t.file) }
function content() {
  const [route,param] = view.split('/')
  const genre=genres[Number(param)]
  const list=lists[param]
  const files=imported()
  const add=`<button class="pill white" data-do="import">${icon('upload')} Importar</button>`
  const all=stationIds.map(get)
  visible=[]
  groups=[]
  switch (route) {
    case 'library':return `<div class="libraryMobile">${libraryHTML()}</div>`
    case 'likes':return group('Tus me gusta',favorites.map(get).filter(Boolean),'Pulsa el corazón de una emisora o canción para guardarla aquí.')
    case 'history':return group('Historial',recent.map(get).filter(Boolean),'Aquí aparecerá lo último que escuches.',recent.length?'<button class="pill dark" data-do="clear">Borrar historial</button>':'')
    case 'files':return group('Archivos locales',files,'Elige música o vídeos de tu dispositivo. Se mantienen abiertos durante esta sesión y no se suben a internet.',add)
    case 'videos':return group('Vídeos',files.filter(t=>t.kind==='video'),'Importa tus vídeos para reproducirlos aquí o busca un título para abrirlo en YouTube.',add)+services(input.value.trim()||'videoclips')
    case 'list':return list?group(list.name,list.items.map(get).filter(Boolean),'Usa el menú de una canción o emisora para añadirla a esta playlist.',button('edit','more','Editar playlist',param)):'<h2>Playlist no disponible</h2>'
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
      return `<h1>${genre?genre[0]:'Música libre'}</h1>
        ${free.length?head('Selección gratuita · CC0','picks')+cards(free.slice(0,6)):''}
        ${genre?'':head('Explora por género','genres')+genreGrid()}${matched.length?head('Radios de España')+cards(matched.slice(0,12),true):''}
        ${head('Canciones · Openverse')}<p>Temas completos identificados como CC0 o de dominio público.</p>${musicResults()}`
    }
    case 'search':{
      const q=fold(input.value)
      if (!q) return head('Explora por género')+genreGrid(true)
      const found=unique([...(country==='ES'?stationIds:world),...extras,...ids(files)]).map(get).filter(t=>fold(t.name+' '+t.sub).includes(q))
      const localPicks=picks.filter(t=>fold(t.name+' '+t.sub).includes(q))
      return `<h1>Resultados para «${esc(input.value.trim())}»</h1>${services(input.value.trim())}
        ${localPicks.length?head('Selección gratuita · CC0')+cards(localPicks,true):''}
        ${head('Radios y archivos')}${rows(found,'Sin coincidencias en radios y archivos.')}
        ${head('Música libre · Openverse')}${musicResults()}`
    }
    default:
      visible=all
      return hero()+head('Radios populares en España','radios')+cards(selection.slice(0,6))+
        (recent.length?head('Escuchado recientemente','history')+cards(recent.map(get).filter(Boolean).slice(0,6)):'')+
        head('Canciones gratis','picks')+cards(picks.slice(0,6))+head('Explora por género','genres')+genreGrid()+head('Más emisoras','radios')+cards(selection.slice(6,12))
  }
}

function render() {
  $('#library').innerHTML=libraryHTML()
  const route=view==='picks'?'music':view.split('/')[0]
  const nav = {home:'Todo',music:'Música',radios:'Radios',videos:'Vídeos'}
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
  const keep=new Set([current.id,selected?.id,...queue,...stationIds,...world,...extras,...ids(songs),
    ...ids(picks),...favorites,...recent,...Object.values(lists).flatMap(l=>l.items)])
  for (const [id,t] of library) if (!keep.has(id)&&!t.file) library.delete(id)
}
function go(route) {
  if (location.hash==='#'+route) navigate()
  else location.hash=route
}
function navigate() {
  pruneCatalog()
  view=location.hash.slice(1)||'home'
  if (innerWidth>760 && view==='library') view='likes'
  if (view!=='search') input.value=''
  const i = Number(view.split('/')[1])
  limit=40
  main.scrollTop=0
  request?.abort()
  clearTimeout(searchTimer)
  if (view==='music'||(view.startsWith('genre/')&&genres[i])) searchMusic(genres[i]?.[2]||'music')
  if (view==='search') { input.focus(); scheduleSearch() }
  if (view==='radios' && directory==='idle') loadDirectory()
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
  extras=[]; songs=[]; musicState=q?'loading':''; limit=40; main.scrollTop=0
  render()
  if (!q) return
  searchTimer=setTimeout(async()=>{
    searchMusic(q)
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
    songs=unique([...ids(songs),...ids(data)]).map(get)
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

const player=createPlayer(media,handleStatus,()=>advance(1,true))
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
let playStarted=0, lastPush=0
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
  range($('#volume'),n)
  const mute=$('#mute')
  mute.innerHTML=icon(n?'sound':'muted')
  mute.title=n?'Silenciar':'Activar sonido'
  mute.setAttribute('aria-label',mute.title)
  save('volume',n)
}
function updatePlayer() {
  const feedback={error:'Sin señal · Ver opciones',blocked:'Pulsa para continuar',loading:'Conectando…',retry:'Probando otra señal…'}
  const sub = remote()?'En '+devices[target].name:feedback[status]||current.sub
  $('#now').innerHTML=art(current)+textPair(current.name,sub)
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
function handleStatus(next) {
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
    if (!playStarted) {
      recent=unique([current.id,...recent]).slice(0,30)
      persist()
      render()
    }
    playStarted=Date.now()
  } else if (next==='blocked') toast('El navegador necesita que pulses reproducir en este dispositivo.')
  else if (next==='error') {
    toast('No se pudo reproducir '+current.name+'. '+(current.web?'Abre su web desde el menú.':'Prueba otra pista.'))
  }
  if (wasActive!==active() || next==='error') render()
  else updatePlayer()
  if (['error','blocked','playing'].includes(next)) publish()
}
function play(t,offset=0) {
  if (!t) return
  if (local(t)&&!t.file) { toast('Vuelve a elegir el archivo en este dispositivo.'); $('#files').click(); return }
  sequence++
  retried=false
  if (local(t)) {
    if (remote()) toast('Los archivos solo se reproducen en este dispositivo.')
    target=null
  }
  if (!local(t)&&user&&!remote()) target=cloud.id
  current=t
  position=offset; duration=0; playStarted=0; status='loading'
  if (!queue.includes(t.id)) queue=unique([t.id,...queue])
  if (remote()) { status='playing'; publish() }
  else {
    player.play(t,offset)
    if (local(t) && user && connected) cloud.write('playback',null)
    if (t.kind==='video' && !dialog.open) nowPlaying()
  }
  render()
}
function pause() {
  sequence++
  if (!remote()) player.stop()
  status='paused'
  publish()
  render()
}
function toggle() { if (active()) pause(); else play(current,position) }
function advance(direction,ended=false) {
  const index=queue.indexOf(current.id)
  if (ended && repeat) return play(current)
  if (ended && !shuffle && index>=queue.length-1) { position=0; pause(); return }
  let next=(index+direction+queue.length)%queue.length
  if (shuffle && direction>0 && queue.length>1) next=(index+1+Math.floor(Math.random()*(queue.length-1)))%queue.length
  play(get(queue[next]))
}
function seek(value) {
  if (!duration) return
  position=Number(value)
  if (!remote() && media.readyState) media.currentTime=position
  progress()
  publish()
}
media.addEventListener('timeupdate',()=>{
  if (remote() || !media.readyState || current.kind==='radio') return
  position=media.currentTime
  duration=Number.isFinite(media.duration)?media.duration:0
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
    ${video?button('fullscreen','expand','Vídeo a pantalla completa'):''}
    ${current.web?link(current.web,'Fuente original'):''}</div>`)
  if (video) { $('.bigArt').append(media); media.hidden=false }
  if ($('#bigSeek')) { range($('#bigSeek'),position,duration); $('#bigSeek').oninput=e=>seek(e.target.value) }
}
function option(action,symbol,title,id='',on=false) {
  return `<button data-do="${action}" data-id="${esc(id)}" class="option ${on?'active':''}">${icon(symbol)}${esc(title)}</button>`
}
function options(t) {
  selected=t
  const listId=view.split('/')[1]
  show('options',t.name,
    option('like','heart',favorites.includes(t.id)?'Quitar de Tus me gusta':'Añadir a Tus me gusta',t.id)+
    option('enqueue','queue','Añadir a la cola',t.id)+option('addTo','list','Añadir a playlist',t.id)+
    (view==='queue'&&current.id!==t.id?option('dequeue','close','Quitar de la cola',t.id):'')+
    (view.startsWith('list/')&&lists[listId]?.items.includes(t.id)?option('unlist','close','Quitar de esta playlist',t.id):'')+
    (t.web?link(t.web,t.kind==='radio'?'Web de la emisora':'Ver fuente y licencia'):''))
}
function listEditor(id=null,add=null) {
  show('edit',id?'Editar playlist':'Crear playlist',`<form id="editForm">
    <input required maxlength="60" placeholder="Nombre de la playlist" aria-label="Nombre de la playlist" value="${esc(lists[id]?.name)}">
    <div class="actions"><button class="pill green" type="submit">${id?'Guardar':'Crear'}</button>
    ${id?`<button type="button" class="pill dark" data-do="delete" data-id="${id}">Eliminar</button>`:''}</div></form>`)
  const field=$('#editForm input')
  field.focus()
  $('#editForm').onsubmit=e=>{
    e.preventDefault()
    if (!field.value.trim()) return
    const k=id||'pl_'+crypto.randomUUID()
    lists[k]={name:field.value.trim(),items:lists[k]?.items|| (add?[add.id]:[])}
    saveList(k)
    dialog.close()
    if (!add) go('list/'+k)
    else toast('Guardado en la playlist.')
  }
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

$('#files').onchange=e=>{
  const batch=[...e.target.files]
  for (const file of batch) {
    const id='file-'+file.size+'-'+file.lastModified+'-'+[...file.name].reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,0)
    const kind=file.type.startsWith('video/')||/\.(mkv|mp4|mov|webm|avi)$/i.test(file.name)?'video':'song'
    library.set(id,{id,name:file.name.replace(/\.\w+$/,''),kind,sub:'Archivo local',art:file.name.length%9,file})
  }
  e.target.value=''
  if (batch.length) { dialog.close(); go('files') }
}

function showDevices() {
  const localOnly=local(current)
  const info=!user?'Inicia sesión con Google en tus dispositivos y abre RadioStream en ambos.':
    !connected?'Esperando conexión con Firebase…':localOnly?'Los archivos locales no se transfieren.':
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
  if (!t || local(t)) return
  const mine=state.activeDevice===cloud.id
  const changed=target!==state.activeDevice || current.id!==t.id
  if (changed || !mine || !state.isPlaying) { sequence++; player.stop() }
  target=state.activeDevice
  current=t
  position=Number(state.position)||0;duration=Number(state.duration)||0
  if (Array.isArray(state.items)) queue=ids(state.items.map(remember).filter(Boolean))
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
      if (!user && !account) return
      sequence++
      const leaving=!!user
      if (user || !local(current)) { player.stop(); status='paused'; position=duration=0 }
      user=account; target=null; devices={}; connected=false
      save('signed',!!user)
      restore()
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
        const localIds=lists[k]?.items.filter(id=>local(get(id)))||[]
        const shared=Array.isArray(l.items)?ids(l.items.map(remember).filter(Boolean)):[]
        next[k]={name:String(l.name),items:unique([...shared,...localIds])}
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
      play(visible[shuffle?Math.floor(Math.random()*queue.length):0]);break
    case 'slide':slide=Number(id);render();break
    case 'browse':go('genres');break
    case 'search':go('search');break
    case 'more':limit+=40;render();break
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
    case 'clear':recent=[];persist();render();break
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
    case 'import':$('#files').click();break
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
if (read('signed',false)) initCloud().catch(()=>toast('Firebase no está disponible. Modo local activo.'))
