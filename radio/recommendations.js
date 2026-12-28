// Public-domain catalogue tracks and the listener's own audio are the only
// candidates. A saved album reference or a radio can still indicate taste.
const Recommendations=(()=>{
  function day() {
    const d=new Date()
    return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')
  }
  function noise(key) {
    // A repeatable order until the next local day or a manual refresh.
    let n=2166136261
    for (const c of key) n=Math.imul(n^c.charCodeAt(0),16777619)
    return (n>>>0)/4294967296
  }
  function artist(t) {
    if (!t || t.kind==='radio' || ['Archivo local','Google Drive','Openverse','Wikimedia Commons'].includes(t.sub)) return ''
    return Catalog.fold(t.sub.split(' · ')[0])
  }
  function genre(t) {
    if (Number.isInteger(t?.genre) && Catalog.genres[t.genre]) return t.genre
    if (t?.id.startsWith('cc-')) return t.art
    if (t?.kind==='radio') return Catalog.genres.findIndex(g=>new RegExp(g[1]).test(Catalog.fold(t.sub)))
    return -1
  }
  function ranked(items,score) {
    return items.map(t=>({t,score:score(t)})).sort((a,b)=>b.score-a.score).map(r=>r.t)
  }
  function varied(items,limit) {
    const result=[], rest=[], counts=new Map()
    for (const t of items) {
      const a=artist(t)
      if (a && counts.get(a)>=2) { rest.push(t);continue }
      result.push(t)
      counts.set(a,(counts.get(a)||0)+1)
      if (result.length===limit) return result
    }
    return result.concat(rest).slice(0,limit)
  }
  function build({pool,likes,history,profile,dayKey=day()}) {
    const genres=new Map(),artists=new Map(),liked=new Set(),heard=new Map()
    const weight=(map,k,n)=>map.set(k,(map.get(k)||0)+n)
    function signal(t,strength) {
      if (!t) return
      const a=artist(t),g=genre(t)
      if (a) weight(artists,a,strength)
      if (g>=0) weight(genres,g,strength)
    }
    for (const i of profile.genres) weight(genres,i,12)
    for (const t of likes) {
      signal(t,5)
      liked.add(t.id)
    }
    history.forEach((t,index)=>{
      const strength=3/(1+index/5)
      heard.set(t.id,strength)
      signal(t,strength)
    })
    for (const t of pool) {
      const count=profile.plays[t.id]||0
      if (count) signal(t,Math.min(5,Math.log2(count+1)))
    }
    const top=[...genres.keys()].sort((a,b)=>genres.get(b)-genres.get(a))
    const preferred=top[0]??0
    const seed=dayKey+'-'+profile.rotation
    const random=t=>noise(seed+'|'+t.id)
    const affinity=t=>Math.min(8,artists.get(artist(t))||0)+Math.min(9,genres.get(genre(t))||0)
    const familiarity=t=>(heard.get(t.id)||0)+Math.log2(1+(profile.plays[t.id]||0))*3+(liked.has(t.id)?9:0)
    const hidden=new Set(profile.hidden)
    const distinct=new Set()
    const choices=pool.filter(t=>{
      if (hidden.has(t.id)||t.kind!=='song') return false
      const id=t.file||t.source==='drive'?t.id:t.urls?.[0]
      if (!id) return false
      if (distinct.has(id)) return false
      distinct.add(id)
      return true
    })
    const rankedDaily=ranked(choices,t=>affinity(t)+familiarity(t)+(t.file||t.source==='drive'?3:0)+random(t)*5)
    const daily=varied(rankedDaily,Math.min(25,Math.max(6,Math.ceil(choices.length*.58))))
    const familiar=ranked(choices.filter(t=>familiarity(t)>0),t=>familiarity(t)).slice(0,20)
    const unfamiliar=choices.filter(t=>!familiarity(t))
    const included=new Set(daily)
    const newTracks=unfamiliar.filter(t=>!included.has(t))
    const discover=varied(ranked(newTracks.length>=4?newTracks:unfamiliar,
      t=>affinity(t)+(!included.has(t)?4:0)+random(t)*3),15)
    const reason=top.length?top.slice(0,2).map(i=>Catalog.genres[i][0]).join(' y '):''
    const artistName=rankedDaily.find(t=>artist(t)&&artists.has(artist(t)))?.sub.split(' · ')[0]
    const cards=[
      {key:'daily',name:'Tu mix diario',sub:artistName?'Con '+artistName+' y más':reason||'Una selección para empezar',art:preferred,items:daily},
      {key:'explore',name:'Descubrimientos',sub:reason?'Más de '+reason:'Canciones sin escuchar',art:preferred===5?1:5,items:discover},
      {key:'repeat',name:'Vuelve a escuchar',sub:'Tus favoritas y más escuchadas',art:preferred===3?2:3,items:familiar}
    ]
    // Give regular listeners a rotating artist playlist when enough full tracks exist.
    const byArtist=new Map()
    for (const t of choices) {
      const key=artist(t)
      if (!key||!artists.has(key)) continue
      if (!byArtist.has(key)) byArtist.set(key,[])
      byArtist.get(key).push(t)
    }
    const candidates=[...byArtist.keys()].filter(a=>byArtist.get(a).length>=3)
      .sort((a,b)=>artists.get(b)-artists.get(a))
    if (candidates.length) {
      const tracks=byArtist.get(candidates[profile.rotation%candidates.length])
      const items=ranked(tracks,t=>random(t)*4+(liked.has(t.id)?2:0)).slice(0,25)
      cards.push({key:'artist',name:'Mix de '+items[0].sub.split(' · ')[0],sub:'De tus artistas favoritos',art:items[0].art??4,items})
    }
    return {cards:cards.filter(m=>m.items.length),top,preferred}
  }
  return {build,day,genre}
})()
