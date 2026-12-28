// Files stay in this browser. No media or Google access token is stored in Firebase.
const MusicLibrary = (() => {
  let db, pickerScript
  function database() {
    if (!db) db=new Promise((resolve,reject)=>{
      const request=indexedDB.open('radio-stream-files',1)
      request.onupgradeneeded=()=>request.result.createObjectStore('tracks',{keyPath:'id'})
      request.onsuccess=()=>resolve(request.result)
      request.onerror=()=>reject(request.error)
    })
    return db
  }
  async function store(action,value) {
    const connection=await database()
    return new Promise((resolve,reject)=>{
      const tx=connection.transaction('tracks',action==='getAll'?'readonly':'readwrite')
      const table=tx.objectStore('tracks')
      const req=action==='getAll'?table.getAll():table[action](value)
      tx.oncomplete=()=>resolve(req.result)
      tx.onabort=()=>reject(tx.error)
    })
  }
  // Read just the text frames in the first part of an MP3. Never decode the entire album.
  async function tags(file) {
    if (!/\.mp3$/i.test(file.name)) return {}
    const data=new Uint8Array(await file.slice(0,128*1024).arrayBuffer())
    const word=(p,n)=>String.fromCharCode(...data.subarray(p,p+n))
    if (word(0,3)!=='ID3' || ![3,4].includes(data[3])) return {}
    const number=(p,base)=>data.subarray(p,p+4).reduce((a,b)=>a*base+b,0)
    const end=Math.min(data.length,10+number(6,128)), result={}
    for (let p=10;p+10<end;) {
      const field=word(p,4)
      const length=number(p+4,data[3]===4?128:256)
      p+=10
      if (!length || p+length>end) break
      if (['TIT2','TPE1','TALB','TCON'].includes(field)) {
        const decoder=['windows-1252','utf-16','utf-16be','utf-8'][data[p]]
        if (decoder) result[field]=new TextDecoder(decoder).decode(data.subarray(p+1,p+length)).replace(/\0/g,' ').trim().slice(0,150)
      }
      p+=length
    }
    return result
  }
  function supported(file) {
    return /^(audio|video)\//.test(file.type)||/\.(mp3|wav|flac|m4a|ogg|opus|aac|mp4|mov|webm|mkv|oga|m4v)$/i.test(file.name)
  }
  async function describe(file) {
    const id='file-'+file.size+'-'+file.lastModified+'-'+[...file.name].reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,0)
    const kind=file.type.startsWith('video/')||/\.(mkv|mp4|mov|webm|avi|m4v)$/i.test(file.name)?'video':'song'
    const fields=await tags(file).catch(()=>({}))
    const base=file.name.replace(/\.\w+$/,'').replace(/_/g,' ').replace(/^\d{1,3}[. -]+/,'')||file.name
    const parts=base.split(/\s+[-–—]\s+/)
    const artist=fields.TPE1||(parts.length>1?parts[0]:'')
    const name=fields.TIT2||(parts.length>1?parts.slice(1).join(' - '):base)
    const genre=Catalog.genres.findIndex(g=>new RegExp(g[1]).test(Catalog.fold(fields.TCON||'')))
    return {id,name,kind,sub:[artist,fields.TALB].filter(Boolean).join(' · ')||'Archivo local',genre,art:genre>=0?genre:file.name.length%9,file}
  }

  function loadPicker() {
    if (!pickerScript) pickerScript=new Promise((resolve,reject)=>{
      const script=document.createElement('script')
      const timer=setTimeout(()=>reject(Error('Google Picker no responde.')),15000)
      script.src='https://apis.google.com/js/api.js'
      script.onload=()=>window.gapi.load('picker',{callback:()=>{clearTimeout(timer);resolve()},onerror:reject})
      script.onerror=reject
      document.head.append(script)
    }).catch(e=>{pickerScript=null;throw e})
    return pickerScript
  }
  async function drivePicker(token,config,metadataOnly=false) {
    await loadPicker()
    const picker=window.google.picker
    const view=new picker.DocsView(picker.ViewId.DOCS)
      .setIncludeFolders(true).setSelectFolderEnabled(false)
      .setMimeTypes('audio/mpeg,audio/mp3,audio/wav,audio/x-wav,audio/flac,audio/x-flac,audio/mp4,audio/ogg,audio/aac,audio/x-m4a')
    const docs=await new Promise((resolve,reject)=>{
      const widget=new picker.PickerBuilder().addView(view)
        .setTitle('Elige tus canciones de Google Drive')
        .enableFeature(picker.Feature.MULTISELECT_ENABLED)
        .setDeveloperKey(config.apiKey).setAppId(config.messagingSenderId).setOAuthToken(token)
        .setCallback(data=>{
          if (data.action===picker.Action.PICKED) resolve(data.docs)
          else if (data.action===picker.Action.CANCEL) resolve([])
          else if (data.action==='error') reject(Error('Google Picker no disponible'))
        }).build()
      widget.setVisible(true)
    })
    const audio=docs.filter(d=>d.mimeType?.startsWith('audio/'))
    if (metadataOnly) return audio
    return audio.map(doc=>async()=>{
      const headers={Authorization:'Bearer '+token}
      if (doc.resourceKey) headers['X-Goog-Drive-Resource-Keys']=doc.id+'/'+doc.resourceKey
      const response=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(doc.id)+'?alt=media&supportsAllDrives=true',{headers})
      if (!response.ok) throw Error('No se pudo leer el archivo de Drive')
      return new File([await response.blob()],doc.name,{type:doc.mimeType,lastModified:Number(doc.lastEditedUtc)||0})
    })
  }
  return {supported,describe,drivePicker,all:()=>store('getAll'),save:t=>store('put',t),remove:id=>store('delete',id)}
})()
