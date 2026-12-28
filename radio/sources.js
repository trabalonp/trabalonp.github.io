// Only indexed files belonging to this authenticated session can reach a player.
// Never persist the access token, resource keys or a playable Google URL.
const MySources=(()=>{
  const indexes=new Map()
  const pending=new Map()
  const labels={drive:'Google Drive',youtube:'YouTube'}
  const sourceOf=id=>id?.startsWith('drv-')?'drive':id?.startsWith('yt-')?'youtube':''
  const has=id=>!!indexes.get(sourceOf(id))?.has(id)
  const items=source=>[...(indexes.get(source)?.values()||[])].map(({read,...track})=>track)
  const connected=source=>indexes.has(source)
  function clear(source) {
    for (const key of source?[source]:Object.keys(labels)) {
      pending.get(key)?.abort()
      pending.delete(key)
      indexes.delete(key)
    }
  }
  async function google(path,token,signal,params={},resourceKey='') {
    signal.throwIfAborted()
    const headers={Authorization:'Bearer '+token}
    if (resourceKey) headers['X-Goog-Drive-Resource-Keys']=resourceKey
    const response=await fetch('https://www.googleapis.com/'+path+'?'+new URLSearchParams(params),{
      signal,headers,credentials:'omit',referrerPolicy:'strict-origin-when-cross-origin'
    })
    if (!response.ok) {
      if (response.status===401) throw Error('Permiso caducado. Vuelve a conectar la biblioteca.')
      if (response.status===403) throw Error('Google ha rechazado el acceso. Comprueba los permisos y las API habilitadas en tu proyecto.')
      throw Error('No se pudo consultar la biblioteca ('+response.status+').')
    }
    return response
  }
  async function driveIndex(token,signal,pick) {
    const index=new Map()
    const files=[]
    let pageToken=''
    do {
      const response=await google('drive/v3/files',token,signal,{
        q:"trashed = false and mimeType contains 'audio/'",pageSize:1000,
        fields:'nextPageToken,files(id,name,mimeType,resourceKey,capabilities(canDownload))',
        ...(pageToken?{pageToken}:{})
      })
      const data=await response.json()
      files.push(...(data.files||[]))
      pageToken=data.nextPageToken
    } while (pageToken)
    if (pick||!files.length) {
      const chosen=await MusicLibrary.drivePicker(token,firebaseConfig,true)
      signal.throwIfAborted()
      files.push(...chosen)
    }
    for (const file of files) {
      if (!/^[\w-]{1,76}$/.test(file.id)||!file.mimeType?.startsWith('audio/')||file.capabilities?.canDownload===false) continue
      const id='drv-'+file.id
      const name=file.name.replace(/\.\w+$/,'').replace(/_/g,' ').replace(/^\d{1,3}[. -]+/,'')||file.name
      const split=name.split(/\s+[-–—]\s+/)
      const row={id,name:split.length>1?split.slice(1).join(' - '):name,
        sub:split.length>1?split[0]:'Google Drive',kind:'song',source:'drive',art:name.length%9}
      const key=file.resourceKey?file.id+'/'+file.resourceKey:''
      row.read=async abort=>{
        const response=await google('drive/v3/files/'+encodeURIComponent(file.id),token,abort,
          {alt:'media',supportsAllDrives:'true'},key)
        if (response.headers.get('Content-Type')?.startsWith('text/')) throw Error('Formato de audio no compatible.')
        return response.blob()
      }
      index.set(id,row)
    }
    return index
  }
  async function youtubeIndex(token,signal) {
    const index=new Map()
    const list=async(method,params)=>(await google('youtube/v3/'+method,token,signal,params)).json()
    const channels=await list('channels',{mine:'true',part:'contentDetails',fields:'items(id,contentDetails/relatedPlaylists/uploads)'})
    for (const channel of channels.items||[]) {
      const playlistId=channel.contentDetails?.relatedPlaylists?.uploads
      if (!playlistId) continue
      let pageToken=''
      do {
        const batch=await list('playlistItems',{playlistId,part:'contentDetails',maxResults:50,
          fields:'nextPageToken,items(contentDetails/videoId)',...(pageToken?{pageToken}:{})})
        pageToken=batch.nextPageToken
        const ids=(batch.items||[]).map(t=>t.contentDetails.videoId).filter(Boolean)
        if (!ids.length) continue
        const data=await list('videos',{part:'snippet,status',id:ids.join(','),
          fields:'items(id,snippet(title,channelTitle,channelId,thumbnails/medium/url),status(embeddable,privacyStatus,uploadStatus))'})
        for (const v of data.items||[]) {
          if (v.snippet?.channelId!==channel.id || v.status?.embeddable!==true ||
            v.status.uploadStatus!=='processed' || !['public','unlisted'].includes(v.status.privacyStatus) ||
            !/^[\w-]{11}$/.test(v.id)) continue
          const id='yt-'+v.id
          index.set(id,{id,name:v.snippet.title,sub:v.snippet.channelTitle||'Mi canal',kind:'video',source:'youtube',
            cover:Catalog.https(v.snippet.thumbnails?.medium?.url),art:1})
        }
      } while (pageToken)
    }
    return index
  }
  async function connect(source,client,pick=false) {
    const controller=new AbortController()
    pending.get(source)?.abort()
    pending.set(source,controller)
    try {
      const token=await client.authorize(source)
      controller.signal.throwIfAborted()
      const index=source==='drive'?await driveIndex(token,controller.signal,pick):await youtubeIndex(token,controller.signal)
      controller.signal.throwIfAborted()
      indexes.set(source,index)
      return items(source)
    } finally {
      if (pending.get(source)===controller) pending.delete(source)
    }
  }
  async function read(id,signal) {
    const entry=indexes.get('drive')?.get(id)
    if (!entry) throw Error('Vuelve a conectar Google Drive.')
    return entry.read(signal)
  }
  return {labels,sourceOf,has,connected,clear,connect,read}
})()

// Keep the official player visible and allow only this account's own uploads.
function createVideoScreen(status,ended,progress) {
  const panel=document.querySelector('#screen')
  const mount=document.querySelector('#youtubeMount')
  let sdk,instance,generation=0,clock,watchdog
  function ready() {
    if (window.YT?.Player) return Promise.resolve(window.YT)
    if (!sdk) sdk=new Promise((resolve,reject)=>{
      const script=document.createElement('script')
      const timer=setTimeout(()=>reject(Error('YouTube no responde.')),13000)
      window.onYouTubeIframeAPIReady=()=>{ clearTimeout(timer);resolve(window.YT) }
      script.onerror=()=>{clearTimeout(timer);reject(Error('No se pudo cargar YouTube.'))}
      script.src='https://www.youtube.com/iframe_api'
      document.head.append(script)
    }).catch(e=>{sdk=null;throw e})
    return sdk
  }
  function stop() {
    generation++
    clearInterval(clock)
    clearTimeout(watchdog)
    instance?.destroy?.()
    instance=null
    mount.replaceChildren()
    panel.hidden=true
  }
  function volume(n) {
    if (!instance?.setVolume) return
    if (n) instance.unMute()
    else instance.mute()
    instance.setVolume(n)
  }
  function seek(value) { instance?.seekTo?.(value,true) }
  function pause() { instance?.pauseVideo?.() }
  function resume() { instance?.playVideo?.() }
  document.addEventListener('visibilitychange',()=>{if (document.hidden) pause()})
  async function play(id,offset) {
    stop()
    if (!MySources.has(id)||MySources.sourceOf(id)!=='youtube') return status('error')
    const watch=generation
    panel.hidden=false
    status('loading')
    function fail() {
      if (watch!==generation) return
      stop()
      status('error')
    }
    try {
      const yt=await ready()
      if (watch!==generation||!MySources.has(id)) return
      const slot=document.createElement('div')
      mount.replaceChildren(slot)
      watchdog=setTimeout(fail,18000)
      instance=new yt.Player(slot,{
        videoId:id.slice(3),width:'100%',height:'100%',
        playerVars:{playsinline:1,controls:1,start:Math.floor(offset),origin:location.origin},
        events:{
          onReady(event) {
            if (watch!==generation) return
            volume(Number(document.querySelector('#volume').value))
            if (!document.hidden) event.target.playVideo()
            else {clearTimeout(watchdog);status('paused')}
          },
          onAutoplayBlocked() { if (watch===generation) {clearTimeout(watchdog);status('blocked')} },
          onError:fail,
          onStateChange({data}) {
            if (watch!==generation) return
            clearInterval(clock)
            if (data!==yt.PlayerState.UNSTARTED) clearTimeout(watchdog)
            const tick=()=>progress(instance.getCurrentTime()||0,instance.getDuration()||0)
            if (data===yt.PlayerState.PLAYING) {
              if (document.hidden||document.querySelector('dialog[open]')) return pause()
              status('playing')
              tick()
              clock=setInterval(tick,500)
            } else if (data===yt.PlayerState.PAUSED) { tick();status('paused') }
            else if (data===yt.PlayerState.BUFFERING) {watchdog=setTimeout(fail,18000);status('loading')}
            else if (data===yt.PlayerState.ENDED) ended()
          }
        }
      })
    } catch { fail() }
  }
  return {play,stop,pause,resume,seek,volume,isOpen:()=>!panel.hidden,canResume:()=>!!instance?.playVideo}
}
