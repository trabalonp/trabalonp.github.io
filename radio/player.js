// One decoder for local audio, video, on-demand audio and live streams.
function createPlayer(media, onStatus, onEnd, onProgress) {
  const screen=createVideoScreen(onStatus,onEnd,onProgress)
  let session = 0, timer, hls, objectURL, loadingHls, driveRequest
  function loadHls() {
    if (!loadingHls) {
      loadingHls = new Promise((resolve,reject)=>{
        const script = document.createElement('script')
        script.src = 'https://cdn.jsdelivr.net/npm/hls.js@1.6.13/dist/hls.light.min.js'
        script.onload = ()=>resolve(window.Hls)
        script.onerror = reject
        document.head.append(script)
      }).catch(e=>{ loadingHls = null; throw e })
    }
    return loadingHls
  }
  function stop() {
    ++session
    screen.stop()
    driveRequest?.abort()
    driveRequest=null
    clearTimeout(timer)
    media.onplaying = media.onerror = media.onended = media.onwaiting = media.onloadedmetadata = null
    hls?.destroy()
    hls = null
    media.pause()
    media.removeAttribute('src')
    media.load()
    if (objectURL) URL.revokeObjectURL(objectURL)
    objectURL = null
  }
  function play(item, position=0, attempt=0, forceHls=false) {
    stop()
    const active = session
    if (item.source==='youtube') return screen.play(item.id,position)
    if (item.source==='drive') {
      const request=driveRequest=new AbortController()
      onStatus('loading')
      timer=setTimeout(()=>request.abort(),45000)
      MySources.read(item.id,request.signal).then(file=>{
        if (active===session) play({id:item.id,kind:'song',file},position)
      }).catch(e=>{
        if (active!==session) return
        stop()
        onStatus('error',e.name==='AbortError'?'Drive tarda demasiado en responder.':e.message)
      })
      return
    }
    const live = item.kind === 'radio'
    const url = item.file ? (objectURL = URL.createObjectURL(item.file)) : item.urls?.[attempt]
    const playlist = /\.m3u8(?:[?#]|$)/i.test(url)
    const nativeHls = playlist && !forceHls && media.canPlayType('application/vnd.apple.mpegurl')
    function fail(error) {
      if (active !== session) return
      if (error?.name === 'NotAllowedError') {
        stop()
        return onStatus('blocked')
      }
      // Some browsers return "maybe" for HLS even if they cannot decode this manifest.
      if (nativeHls && window.MediaSource) return play(item,position,attempt,true)
      if (item.urls?.[attempt+1]) return play(item,position,attempt+1)
      stop()
      onStatus('error')
    }
    if (!url) return fail()
    function wait() {
      if (active !== session) return
      clearTimeout(timer)
      timer = setTimeout(fail,13000)
      onStatus(attempt || forceHls ? 'retry' : 'loading')
    }
    wait()
    media.onerror = fail
    media.onwaiting = wait
    media.onplaying = ()=>{
      if (active !== session) return
      clearTimeout(timer)
      onStatus('playing')
    }
    media.onended = ()=>live ? fail() : onEnd()
    media.onloadedmetadata = ()=>{
      if (position && !live && Number.isFinite(media.duration)) media.currentTime = Math.min(media.duration,position)
    }
    function start() {
      if (active === session) media.play().catch(fail)
    }
    if (playlist && !nativeHls) {
      loadHls().then(Hls=>{
        if (active !== session) return
        if (!Hls?.isSupported()) return fail()
        hls = new Hls({maxBufferLength:12,backBufferLength:0,enableWorker:false})
        hls.on(Hls.Events.ERROR,(_,data)=>{ if (data.fatal) fail() })
        hls.on(Hls.Events.MANIFEST_PARSED,start)
        hls.loadSource(url)
        hls.attachMedia(media)
      }).catch(fail)
    } else {
      media.src = url
      start()
    }
  }
  return {play,stop,screen}
}
