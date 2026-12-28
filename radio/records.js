// Public metadata only. External catalogue entries never contain an audio URL.
const Records = (() => {
  const clean = v => typeof v==='string' ? v.trim().slice(0,200) : ''
  function safeLink(value,domain) {
    try {
      const url=new URL(value)
      if (url.protocol==='https:' && (url.hostname===domain || url.hostname.endsWith('.'+domain))) return url.href
    } catch {}
    return ''
  }
  function record(data) {
    if (!/^(apple-[0-9]{1,18}|mb-[a-f\d-]{36})$/i.test(data.id)) return
    const name=clean(data.name), sub=clean(data.sub)
    if (!name || !sub) return
    const albumId=/^\d{1,18}$/.test(data.albumId)?String(data.albumId):''
    return {kind:'record',id:data.id,name,sub,album:clean(data.album),albumId,
      cover:safeLink(data.cover,'mzstatic.com'), seconds:Math.max(0,Math.round(Number(data.seconds)||0)),
      page:safeLink(data.page,'music.apple.com')||safeLink(data.page,'itunes.apple.com')}
  }
  function appleTracks(data) {
    return data.results.filter(t=>t.kind==='song' && t.trackId).map(t=>record({
      id:'apple-'+t.trackId,name:t.trackName,sub:t.artistName,album:t.collectionName,
      albumId:t.collectionId,cover:t.artworkUrl100,seconds:t.trackTimeMillis/1000,page:t.trackViewUrl
    })).filter(Boolean)
  }
  // Apple's cross-site search API uses JSONP. Restrict its script to an opaque
  // origin with no access to the page, Firebase, user storage or local files.
  function apple(endpoint,params,signal) {
    return new Promise((resolve,reject)=>{
      signal.throwIfAborted()
      const frame=document.createElement('iframe')
      frame.hidden=true
      frame.setAttribute('sandbox','allow-scripts')
      frame.setAttribute('title','Consulta del catálogo')
      const url='https://itunes.apple.com/'+endpoint+'?'+new URLSearchParams({
        ...params,country:'ES',entity:'song',callback:'receive'
      })
      const timeout=setTimeout(cancel,8500)
      function dispose() {
        clearTimeout(timeout)
        window.removeEventListener('message',message)
        signal.removeEventListener('abort',cancel)
        frame.remove()
      }
      function cancel() { dispose(); reject(Error('Catálogo no disponible')) }
      function message(e) {
        if (e.source!==frame.contentWindow || e.origin!=='null') return
        if (!Array.isArray(e.data?.results)) return cancel()
        dispose()
        try { resolve(appleTracks(e.data)) } catch (error) { reject(error) }
      }
      window.addEventListener('message',message)
      signal.addEventListener('abort',cancel,{once:true})
      frame.srcdoc=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' https://itunes.apple.com">
        <script>
          function receive(data) {
            const results=data?.results?.map(({kind,trackId,trackName,artistName,collectionName,collectionId,
              artworkUrl100,trackTimeMillis,trackViewUrl})=>({kind,trackId,trackName,artistName,collectionName,
              collectionId,artworkUrl100,trackTimeMillis,trackViewUrl}))
            parent.postMessage({results},'*')
          }
          addEventListener('load',()=>{
            const script=document.createElement('script')
            script.onerror=()=>receive(null)
            script.src=${JSON.stringify(url)}
            document.head.append(script)
          })
        </script>`
      document.body.append(frame)
    })
  }
  const appleCalls=[]
  let mbLast=0
  async function searchApple(term,signal) {
    const now=Date.now()
    while (appleCalls.length && now-appleCalls[0]>=60000) appleCalls.shift()
    if (appleCalls.length>=19) throw Error('Límite de búsquedas')
    appleCalls.push(now)
    return apple('search',{term,media:'music',limit:50},signal)
  }
  async function searchWorld(term,signal) {
    const query=term.match(/[\p{L}\p{N}]+/gu)?.slice(0,20).join(' ')
    if (!query) return []
    const wait=mbLast+1100-Date.now()
    if (wait>0) await new Promise(resolve=>setTimeout(resolve,wait))
    signal.throwIfAborted()
    mbLast=Date.now()
    const params=new URLSearchParams({query,fmt:'json',limit:45})
    const timer=new AbortController()
    const cancel=()=>timer.abort()
    const timeout=setTimeout(cancel,9500)
    signal.addEventListener('abort',cancel,{once:true})
    try {
      const response=await fetch('https://musicbrainz.org/ws/2/recording/?'+params,{signal:timer.signal,credentials:'omit'})
      if (!response.ok) throw Error(response.status)
      const data=await response.json()
      return data.recordings.map(t=>record({
        id:'mb-'+t.id,name:t.title,album:t.releases?.[0]?.title,seconds:t.length/1000,
        sub:t['artist-credit']?.map(a=>(a.name||a.artist?.name||'')+(a.joinphrase||'')).join('')
      })).filter(Boolean)
    } finally {
      clearTimeout(timeout)
      signal.removeEventListener('abort',cancel)
    }
  }
  function key(text) { return Catalog.fold(text).replace(/[^\p{L}\p{N}]+/gu,'') }
  function merge(tracks) {
    const seen=new Set()
    return tracks.filter(t=>{
      const id=key(t.name)+'|'+key(t.sub)
      if (seen.has(id)) return false
      seen.add(id)
      return true
    })
  }
  function album(id,signal) {
    if (!/^\d{1,18}$/.test(id)) return Promise.reject(Error('Álbum no válido'))
    return apple('lookup',{id,limit:200},signal)
  }
  return {record,searchApple,searchWorld,album,key,merge}
})()
