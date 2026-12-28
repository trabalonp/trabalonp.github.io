/* Spanish broadcast endpoints. Source directory: https://www.tdtchannels.com/lists/radio.json */
const Catalog = (() => {
  const prisa = id => ['.mp3', 'AAC.aac'].map(ext =>
    'https://playerservices.streamtheworld.com/api/livestream-redirect/' + id + ext)
  const cope = id => 'https://' + id + '-cope.flumotion.com/playlist.m3u8'
  const atres = id => 'https://radio-atres-live.ondacero.es/api/livestream-redirect/' + id + 'AAC.aac'
  const rne = n => 'https://rtvelivestream.rtve.es/rtvesec/rne/rne_r' + n + '_main.m3u8'
  const selection = [
    ['los40','LOS40','Pop · Éxitos',prisa('LOS40'),'los40.com'],
    ['dial','Cadena Dial','Pop en español',prisa('CADENADIAL'),'www.cadenadial.com'],
    ['europa','Europa FM','Pop · Dance',atres('EFM'),'www.europafm.com'],
    ['rock','Rock FM','Rock · Clásicos',cope('rockfm'),'www.rockfm.fm'],
    ['c100','Cadena 100','Pop · Variados',cope('cadena100'),'www.cadena100.es'],
    ['kiss','KISS FM','Éxitos · 80 y 90','https://kissfm.kissfmradio.cires21.com/kissfm.mp3','www.kissfm.es'],
    ['urban','LOS40 Urban','Urbano · Reguetón',prisa('LOS40_URBAN'),'los40.com/los40_urban/'],
    ['dance','LOS40 Dance','Electrónica · Dance',prisa('LOS40_DANCE'),'los40.com/los40_dance/'],
    ['r3','Radio 3','Indie · Alternativa',rne(3),'www.rtve.es/play/radio/radio-3/'],
    ['classic','LOS40 Classic','Clásicos · Pop rock',prisa('LOS40_CLASSIC'),'los40.com/los40_classic/'],
    ['loca','Loca FM','Electrónica · Dance','https://s3.we4stream.com:2020/stream/locafm','www.locafm.com'],
    ['latino','Dial Latino','Latino · Pop',prisa('CADENADIAL_02'),'www.cadenadial.com'],
    ['radiole','Radiolé','Flamenco · Latino',prisa('RADIOLE'),'www.radiole.com'],
    ['chill','Loca Chill Out','Chill · Relax','https://s2.we4stream.com/listen/loca_chill_out/live','www.locafm.com'],
    ['baladas','Dial Baladas','Baladas · Relax',prisa('CADENADIAL_03'),'www.cadenadial.com'],
    ['flaix','Flaix FM','Electrónica · Dance','https://stream.flaixfm.cat/icecast','www.flaixfm.cat'],
    ['hit','HIT FM','Pop · Urbano','https://kissfm.kissfmradio.cires21.com/hitfm.mp3','www.hitfm.es'],
    ['melodia','Melodía FM','Clásicos · Pop rock',atres('MELODIA_FM'),'www.melodia-fm.com'],
    ['r2','Radio Clásica','Clásica',rne(2),'www.rtve.es/play/radio/radio-clasica/'],
    ['orm','Onda Regional de Murcia','Murcia · Actualidad','https://crmlive.redctnet.es/liveedge/orm/orm/playlist.m3u8','www.orm.es/directo/orm/'],
    ['ormmusic','Onda Regional Música','Murcia · Variados','https://crmlive.redctnet.es/liveedge/orm/ormmusical/playlist.m3u8','www.orm.es/directo/or-musica/'],
    ['ser','Cadena SER','Noticias · Deportes',prisa('CADENASER'),'cadenaser.com'],
    ['cope','COPE','Noticias · Deportes',['https://flucast09-h-cloud.flumotion.com/cope/net1.mp3','https://flucast31-h-cloud.flumotion.com/cope/net2.mp3'],'www.cope.es'],
    ['oc','Onda Cero','Noticias · Deportes',atres('OC'),'www.ondacero.es'],
    ['marca','Radio MARCA','Deportes',prisa('RADIOMARCA_NACIONAL'),'www.marca.com/radio.html'],
    ['rne','Radio Nacional','Noticias · Cultura',rne(1),'www.rtve.es/play/radio/radio-nacional/']
  ].map(([id,name,sub,src,web])=>({id,name,sub,urls:[src].flat(),web:'https://'+web,kind:'radio',country:'ES'}))

  // CC0 recordings on Commons, with a permanent source page for each track.
  const picks = [
    ['I Feel You','Soft and Furious',0,'73','Soft_and_Furious_-_01_-_I_Feel_You.ogg'],
    ['Once More With You','Loyalty Freak Music',1,'4f','Loyalty_Freak_Music_-_01_-_Once_more_with_you.ogg'],
    ['Everyone','Loyalty Freak Music',2,'63','Loyalty_Freak_Music_-_06_-_Everyone.ogg'],
    ['One Cool Minute','Loyalty Freak Music',3,'4f','Loyalty_Freak_Music_-_02_-_One_Cool_Minute.ogg'],
    ['Friendly Evil Gangsta Synth Hip Hop','Mesostic',4,'10','Friendly_Evil_Gangsta_Synth_Hip_Hop.ogg'],
    ['Stay Calm','Frederic Lardon',5,'00','Frederic_Lardon_-_04_-_Stay_Calm.ogg'],
    ['Synth Pop with 4 on the Floor','Mesostic',0,'c2','Synth_pop_with_4_on_the_floor.ogg'],
    ['This Is Not a Rock Song','Monplaisir',2,'a9','Monplaisir_-_08_-_This_is_not_a_rock_song.ogg'],
    ['Nocturno Op. 9 n.º 2','Chopin · Peter Johnston',8,'04','Chopin_Nocturne_No._2_in_E_Flat_Major,_Op._9.ogg'],
    ['Nocturno Op. 48 n.º 1','Chopin · Luke Faulkner',8,'e7','Chopin_Nocturne_in_C_minor_Op._48_no._1_Luke_Faulkner.ogg'],
    ['Nocturno Op. 62 n.º 1','Chopin · Olga Gurevich',8,'1a','Frederic_Chopin_-_nocturne_no._1_in_b_major,_op._62.oga']
  ].map(([name,sub,art,path,file])=>({
    id:'cc-'+path+'-'+file.replace(/[^a-z0-9]/gi,'').slice(0,45),name,sub,art,kind:'song',license:'CC0',
    urls:['https://upload.wikimedia.org/wikipedia/commons/'+path[0]+'/'+path+'/'+file],
    web:'https://commons.wikimedia.org/wiki/File:'+file
  }))
  const genres = [
    ['Pop','pop','pop'],['Electrónica','electro|dance|house|techno','electronic'],
    ['Rock','rock|indie|metal','rock'],['Latino','latin|flamenco|regueton|salsa','latin'],
    ['Urbano','urban|hip hop|rap|regueton','hip hop'],['Chill','chill|relax|baladas|ambient','chill'],
    ['Jazz','jazz|blues|swing','jazz'],['Acústico','folk|acoustic|acustic','acoustic'],
    ['Clásica','clasica|classical|piano','piano']
  ]
  const fold = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()
  const key = s => fold(s).replace(/[^a-z0-9]/g,'')
  function https(s) {
    try {
      const u = new URL(s)
      return u.protocol === 'https:' && !u.username && !u.password ? u.href : ''
    } catch { return '' }
  }
  async function json(url, signal, ms=7000) {
    signal?.throwIfAborted()
    const controller = new AbortController()
    const timer = setTimeout(()=>controller.abort(),ms)
    const stop = ()=>controller.abort()
    signal?.addEventListener('abort',stop)
    try {
      const response = await fetch(url,{signal:controller.signal,credentials:'omit'})
      if (!response.ok) throw Error(response.status)
      return await response.json()
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener('abort',stop)
    }
  }
  function cleanStations(data, country) {
    const seen = new Map()
    for (const s of data) {
      if (+s.lastcheckok !== 1 || (country && s.countrycode !== country) || !/^[a-f\d-]{36}$/i.test(s.stationuuid)) continue
      const name = s.name?.trim().slice(0,90)
      const urls = [...new Set([s.url_resolved,s.url].map(https).filter(u=>u&&!/\.(pls|m3u)(\?|$)/i.test(u)))]
      if (!name || !urls.length) continue
      const k = s.countrycode + key(name)
      const old = seen.get(k)
      if (old) { old.urls = [...new Set(old.urls.concat(urls))].slice(0,4); continue }
      const sub = (s.tags||'').split(',').filter(Boolean).slice(0,3).join(' · ') || s.state || s.country
      seen.set(k,{id:s.stationuuid,name,urls,sub,web:https(s.homepage),kind:'radio',country:s.countrycode})
    }
    return [...seen.values()]
  }
  async function stations(country='ES', name='', ids='') {
    const path = ids ? 'byuuid?'+new URLSearchParams({uuids:ids}) :
      'search?'+new URLSearchParams({countrycode:country,name,hidebroken:true,order:'clickcount',reverse:true,limit:name?60:180})
    for (const server of ['de1','nl1','all']) {
      try {
        const data = await json('https://'+server+'.api.radio-browser.info/json/stations/'+path,null,4500)
        if (Array.isArray(data)) return cleanStations(data,country)
      } catch { /* try a different mirror */ }
    }
    throw Error('No se pudo actualizar el directorio de radios.')
  }
  function audioSources(sources) {
    const formats={mp3:'audio/mpeg',flac:'audio/flac',ogg:'audio/ogg',oga:'audio/ogg',wav:'audio/wav',m4a:'audio/mp4',opus:'audio/ogg; codecs="opus"'}
    const media=document.querySelector('#media')
    return [...new Set(sources.map(https).filter(url=>{
      if (!url) return false
      const ext=new URL(url).pathname.split('.').pop().toLowerCase()
      return !Object.hasOwn(formats,ext)||!media||!!media.canPlayType(formats[ext])
    }))]
  }
  async function openverse(query,signal,page) {
    const params = new URLSearchParams({q:query,license:'cc0,pdm',category:'music',page_size:20,page})
    const data = await json('https://api.openverse.org/v1/audio/?'+params,signal,11000)
    return data.results.filter(t=>['cc0','pdm'].includes(t.license) && https(t.url) && !t.mature &&
      /^[a-f\d-]{36}$/i.test(t.id) && (!t.duration || t.duration>=30000)).map((t,i)=>({
        id:'ov-'+t.id, kind:'song', name:t.title || 'Sin título', sub:t.creator || t.provider || 'Openverse',
        urls:audioSources([t.url,...(Array.isArray(t.alt_files)?t.alt_files.map(f=>f?.url):[])]).slice(0,3), web:https(t.foreign_landing_url), license:t.license.toUpperCase(),
        art:genres.findIndex(g=>g[2]===query) < 0 ? i%9 : genres.findIndex(g=>g[2]===query)
      }))
  }
  async function commons(query,signal,page) {
    const term = query.replace(/[^\p{L}\p{N} ]/gu,' ').trim()
    if (!term) return []
    const params = new URLSearchParams({
      action:'query',origin:'*',format:'json',formatversion:2,generator:'search',gsrnamespace:6,
      gsrsearch:'filetype:audio incategory:"CC-Zero" '+term+' music',
      gsrlimit:20,gsroffset:(page-1)*20,prop:'imageinfo',iiprop:'url|size|extmetadata',
      iiextmetadatafilter:'LicenseShortName|Artist'
    })
    const data = await json('https://commons.wikimedia.org/w/api.php?'+params,signal,8500)
    if (data.error) throw Error(data.error.code)
    return (data.query?.pages||[]).flatMap((record,i)=>{
      const info=record.imageinfo?.[0]
      if (!info || info.size<550000 || info.size>40000000 || !https(info.url) ||
        !/^CC0\b/i.test(info.extmetadata?.LicenseShortName?.value||'') ||
        !/\.(ogg|oga|mp3|flac|m4a)$/i.test(info.url)) return []
      const title=record.title.replace(/^File:/,'').replace(/\.\w+$/,'').split(' - ')
      const artist=info.extmetadata?.Artist?.value?.replace(/<[^>]+>/g,'').trim()
      return [{id:'wm-'+record.pageid,name:title.at(-1),sub:title.length>1?title[0]:artist?.slice(0,90)||'Wikimedia Commons',
        kind:'song',license:'CC0',urls:[info.url],web:https(info.descriptionurl),art:i%9}]
    })
  }
  async function tracks(query,signal,page=1) {
    const results=await Promise.allSettled([openverse(query,signal,page),commons(query,signal,page)])
    if (results.every(r=>r.status==='rejected')) throw Error('Catálogos no disponibles')
    const genre=genres.findIndex(g=>g[2]===fold(query)||fold(g[0])===fold(query))
    const tracks=results.flatMap(r=>r.value||[]).map(t=>({...t,genre,urls:audioSources(t.urls)})).filter(t=>t.urls.length)
    return [...new Map(tracks.map(t=>[t.urls[0],t])).values()]
  }
  function musicTerm(query) {
    return genres.find(g=>fold(g[0])===fold(query))?.[2]||query
  }
  const mixes=[
    {name:'Pulso electrónico',sub:'Electrónica y synth pop',query:'electronic',art:1,tracks:[1,6,0,3,2]},
    {name:'Guitarras al frente',sub:'Rock alternativo',query:'rock',art:2,tracks:[2,7,1]},
    {name:'Modo relax',sub:'Chill y ambient',query:'ambient',art:5,tracks:[5,9,10]},
    {name:'Ritmo urbano',sub:'Hip hop y beats',query:'hip hop',art:4,tracks:[4,3,6]},
    {name:'Piano de noche',sub:'Nocturnos y clásica',query:'piano',art:8,tracks:[8,9,10]},
    {name:'Pop independiente',sub:'Pop y electrónica',query:'pop',art:0,tracks:[0,1,6,3]}
  ]
  return {selection,picks,genres,mixes,fold,key,https,stations,tracks,cleanStations,musicTerm}
})()
