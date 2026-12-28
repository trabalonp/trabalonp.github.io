const {chromium}=require(process.env.APPDATA+'/npm/node_modules/openclaw/node_modules/playwright-core')
const path=require('path')
const assert=require('node:assert/strict')
const fs=require('fs')
;(async()=>{
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
try {
const p=await browser.newPage({viewport:{width:1366,height:830}})
p.setDefaultTimeout(5500)
const errors=[]
p.on('pageerror',err=>{errors.push(err);console.log(String(err))})
const hit=sel=>p.locator(sel).first().click()
const wait=sel=>p.locator(sel).first().waitFor({state:'visible'})
const wav=fs.readFileSync(__dirname+'/test.mp3')
p.on('requestfailed',r=>console.log('failed',r.url(),r.failure()));await p.context().route('https://**/*',async r=>{
  const u=r.request().url(),headers={'access-control-allow-origin':'*'}
  if (u.includes('itunes.apple.com')) {
    if (u.includes('Fallo'))return r.abort()
    const album=u.includes('lookup')
    const results=[{trackName:'Nubes',trackId:100},{trackName:'Horizonte',trackId:101},{trackName:'Luz de noche',trackId:102}]
      .map(t=>({...t,kind:'song',artistName:'Garcia',collectionId:42,collectionName:'Demo',trackTimeMillis:135000,
        trackViewUrl:'https://music.apple.com/es/album/demo/42?i='+t.trackId,previewUrl:'https://unused.invalid/never.mp3'}))
    return r.fulfill({contentType:'application/javascript',body:'receive('+JSON.stringify({results:album?results.slice(0,2):results})+');'})
  }
  if (u.includes('musicbrainz.org'))return r.fulfill({json:{recordings:[{id:'00000000-1111-2222-3333-444444444444',title:'Libre al fin',length:180000,'artist-credit':[{name:'Garcia'}],releases:[{title:'Luces'}]}]},headers})
  if (u.includes('unused.invalid'))throw Error('preview request')
  if (u.includes('radio-browser'))return r.fulfill({json:[],headers})
  if (u.includes('openverse'))return r.fulfill({json:{results:[{license:'cc0',title:'Tema Uno',creator:'Test',url:'https://test.es/silence',id:'77777777-2222-3333-4444-123456789014'},{license:'by',title:'omit',url:'https://test.es/omit',id:'11111111-2222-3333-4444-123456789014'}]},headers})
  if (u.includes('w/api'))return r.fulfill({json:{query:{pages:[{pageid:11,title:'File:Prueba - Tema Dos.ogg',imageinfo:[{extmetadata:{LicenseShortName:{value:'CC0'}},size:1222000,url:'https://test.es/silence2.ogg'}]}]}},headers})
  return r.fulfill({body:wav,contentType:'audio/mpeg'})
})
await p.route('http://localhost:4132/**',route=>route.fulfill({path:path.resolve('.'+new URL(route.request().url()).pathname)}))
await p.addInitScript(()=>{
  const prop=Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype,'srcdoc')
  Object.defineProperty(HTMLIFrameElement.prototype,'srcdoc',{...prop,set(src){
   if (src.includes('itunes.apple.com')) {
    const u=src
    
    const album=u.includes('lookup')
    const results=[{trackName:'Nubes',trackId:100},{trackName:'Horizonte',trackId:101},{trackName:'Luz de noche',trackId:102}]
      .map(t=>({...t,kind:'song',artistName:'Garcia',collectionId:42,collectionName:'Demo',trackTimeMillis:135000,
        trackViewUrl:'https://music.apple.com/es/album/demo/42?i='+t.trackId,previewUrl:'https://unused.invalid/never.mp3'}))
    
    const fixture=u.includes('Fallo')?null:{results:album?results.slice(0,2):results}
    src=src.replace('document.head.append(script)','receive('+JSON.stringify(fixture)+')')
   }
   prop.set.call(this,src)
  }})
})
await p.goto('http://localhost:4132/radio-stream.html')

let reads=0
await p.route('https://www.googleapis.com/**',r=>{
 const u=new URL(r.request().url()),headers={'access-control-allow-origin':'*'}
 if(u.pathname.endsWith('/files'))return r.fulfill({headers,json:{files:[
   {id:'abc',name:'Garcia - Nubes.mp3',mimeType:'audio/mpeg',resourceKey:'private-key'},
   {id:'hidden',name:'blocked',mimeType:'audio/mpeg',capabilities:{canDownload:false}},
   {id:'non',name:'image',mimeType:'image/png'}
 ]}})
 if(u.pathname.endsWith('/files/abc')){reads++;return r.fulfill({headers,contentType:'audio/mpeg',body:wav})}
 if(u.pathname.endsWith('channels'))return r.fulfill({headers,json:{items:[{id:'one',contentDetails:{relatedPlaylists:{uploads:'uploads'}}}]}})
 const vids=['abcdefghijk','01234567890','123456789ab','ABCDEFGHIJK']
 if(u.pathname.endsWith('playlistItems'))return r.fulfill({headers,json:{items:vids.map(videoId=>({contentDetails:{videoId}}))}})
 if(u.pathname.endsWith('videos'))return r.fulfill({headers,json:{items:vids.map((id,i)=>({id,snippet:{title:'Mi vídeo '+i,channelTitle:'Canal',channelId:i===1?'two':'one'},status:{uploadStatus:'processed',embeddable:i!==2,privacyStatus:i===3?'private':'public'}}))}})
 return r.abort()
})
await p.evaluate(()=>{
 user={uid:'fake',displayName:'Mock'}
 window.writes=[]
 cloud={authorize:async()=> 'dummy-token',id:'test',write(...data){writes.push(data)}}
 window.YT={PlayerState:{PLAYING:1,PAUSED:2,BUFFERING:3,ENDED:0},Player:class {
   constructor(slot,opts){
      this.events=opts.events;this.pos=0
      const iframe=document.createElement('iframe');slot.replaceWith(iframe)
      window.stub=this
      setTimeout(()=>opts.events.onReady({target:this}),10)
   }
   playVideo(){this.events.onStateChange({data:1})}
   pauseVideo(){this.events.onStateChange({data:2})}
   seekTo(n){this.pos=n}
   setVolume(n){this.level=n} mute(){} unMute(){} destroy(){}
   getCurrentTime(){return this.pos}
   getDuration(){return 100}
 }}
 render()
})
await hit('[href="#sources"]')
await hit('[data-do="connectSource"][data-id="drive"]')
await wait('.rowMain[data-id=drv-abc]')
await hit('[data-do="connectSource"][data-id="youtube"]')
await wait('.rowMain[data-id^="yt-"]')
assert.equal(await p.locator('.rowMain').count(),2)
assert.equal(reads,0)
assert.equal(await p.locator('a[target="_blank"]').count(),0)
await p.screenshot({path:__dirname+'/sources.png'})
console.log('Indexing and filtering OK')
await p.fill('#query','Garcia')
await wait('.rowMain[data-id=drv-abc]')
await hit('.rowMain[data-id=drv-abc]')
await p.waitForFunction(()=>media.currentTime>0.1)
await hit('#controls [data-do=toggle]')
await hit('#controls [data-do=toggle]')
await p.waitForFunction(()=>status==='playing')
assert.equal(reads,1)
await hit('#controls [data-do=toggle]')
await hit('[data-id=external]')
await wait('.recordRow [data-id="apple-101"]')
assert.equal(await p.locator('a[target="_blank"]').count(),0)
assert.equal(await p.locator('.recordRow [data-do=start][data-id="drv-abc"]').count(),2)
await hit('[href="#sources"]')
await hit('[data-do=addTo][data-id=drv-abc]')
await hit('[data-do=createWith]')
await p.fill('#editForm input','Mi lista')
await hit('#editForm button[type=submit]')
await hit('.row [data-do=like][data-id=drv-abc]')
assert.ok(await p.evaluate(()=>personal().cards.some(m=>m.items.some(t=>t.id==='drv-abc'))))
console.log('Playback, pause, mix and playlist OK')
await hit('.rowMain[data-id^=yt-]')
await p.waitForFunction(()=>status==='playing'&&player.screen.isOpen())
await hit('#controls [data-do=toggle]')
assert.equal(await p.evaluate(()=>status),'paused')
await hit('#controls [data-do=toggle]')
await p.evaluate(()=>{seek(30);updateVolume(48)})
assert.deepEqual(await p.evaluate(()=>[status,stub.pos,stub.level]),['playing',30,48])
for(const [width,height] of [[1366,800],[390,844],[320,568],[844,390]]){
 await p.setViewportSize({width,height})
 const rect=await p.locator('#youtubeMount iframe').boundingBox()
 console.log(width,height,rect)
 assert.ok(rect.height>=200&&rect.width>=200&&rect.y+rect.height<=height)
 assert.ok(await p.evaluate(()=>main.scrollWidth<=main.clientWidth+1))
 if(width===390)await p.screenshot({path:__dirname+'/sm.png'})
}
await p.setViewportSize({width:1366,height:830})
await hit('[data-do=closeScreen]')
assert.equal(await p.locator('#screen iframe').count(),0)
await hit('[data-do=all]')
await p.waitForFunction(()=>status==='playing'&&player.screen.isOpen())
await hit('[data-do=disconnectSource][data-id=youtube]')
assert.equal(await p.locator('#screen iframe').count(),0)
await p.route('https://www.googleapis.com/drive/v3/files/abc**',async r=>{
  await new Promise(resolve=>setTimeout(resolve,500))
  await r.fulfill({body:wav,contentType:'audio/mpeg',headers:{'access-control-allow-origin':'*'}}).catch(()=>{})
})
await hit('.rowMain[data-id=drv-abc]')
await hit('[data-do=disconnectSource][data-id=drive]')
await p.waitForTimeout(800)
assert.ok(await p.evaluate(()=>!media.src&&status==='paused'&&current.id!=='drv-abc'))
assert.equal(await p.locator('.rowMain').count(),0)
assert.ok(await p.evaluate(()=>!JSON.stringify(localStorage).match(/private-key|dummy-token/)&&!JSON.stringify(writes).match(/drv-|yt-/)))
assert.equal(await p.evaluate(()=>playable(get('drv-abc'))),null)
assert.ok(await p.evaluate(()=>!personal().cards.some(m=>m.items.some(t=>t.id==='drv-abc'))))
await hit('[data-do=connectSource][data-id=drive]')
await wait('.rowMain[data-id=drv-abc]')
assert.ok(await p.evaluate(()=>playable(get('drv-abc'))&&favorites.includes('drv-abc')))
console.log('Video controls, continuous queue, disconnect and reconnect OK')
await p.evaluate(()=>{
 for (const id of ['one','two','three']) library.set('file-'+id,{id:'file-'+id,kind:'song',sub:'Garcia',name:id,file:new File([],'x')})
 updateFileIndex()
})
await p.fill('#query','Garcia')
await wait('[data-do=saveResults]')
await hit('[data-do=saveResults]')
assert.equal(await p.inputValue('#editForm input'),'Garcia')
await hit('#editForm button[type=submit]')
await wait('.move')
assert.ok(await p.evaluate(()=>Object.values(lists).some(l=>l.name==='Garcia'&&l.items.length>=4)))
assert.equal(await p.evaluate(()=>currentMix('artist').items.length),4)
console.log('Full results playlist and artist mix OK')
assert.deepEqual(errors,[])
}finally{await browser.close()}
})()
