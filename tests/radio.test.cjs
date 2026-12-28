// Run with node --test tests/radio.test.cjs. No network or Google account required.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const {runInNewContext}=require('node:vm')

function load(script,name,env={}) {
  const code=readFileSync(join(__dirname,'..','radio',script+'.js'),'utf8')
  return runInNewContext(code+'\n'+name,{AbortController,URLSearchParams,...env})
}
const client={authorize:async ()=>'temporary-token'}

test('Drive indexes metadata, reads only on demand and drops access on disconnect',async()=>{
  let reads=0
  const sources=load('sources','MySources',{fetch:async(url,{headers})=>{
    assert.equal(headers.Authorization,'Bearer temporary-token')
    if (url.includes('alt=media')) {
      reads++
      assert.equal(headers['X-Goog-Drive-Resource-Keys'],'demo/test-key')
      return new Response(new Blob(['test'],{type:'audio/mpeg'}))
    }
    return Response.json({files:[
      {id:'demo',name:'Artist - Song.mp3',mimeType:'audio/mpeg',resourceKey:'test-key'},
      {id:'excluded',name:'Picture',mimeType:'image/png'},
      {id:'blocked',name:'Blocked.mp3',mimeType:'audio/mpeg',capabilities:{canDownload:false}}
    ]})
  }})
  const tracks=await sources.connect('drive',client)
  assert.equal(tracks.length,1)
  assert.equal(tracks[0].name,'Song')
  assert.equal(tracks[0].sub,'Artist')
  assert.equal(tracks[0].read,undefined)
  assert.doesNotMatch(JSON.stringify(tracks),/test-key|temporary-token/)
  assert.equal(reads,0)
  const {signal}=new AbortController()
  await sources.read('drv-demo',signal)
  sources.clear()
  await assert.rejects(sources.read('drv-demo',signal))
  assert.equal(reads,1)
})

test('Closing a session cancels pending authorization',async()=>{
  let finish
  const sources=load('sources','MySources')
  const opening=sources.connect('drive',{authorize:()=>new Promise(resolve=>finish=resolve)})
  sources.clear()
  finish('expired')
  await assert.rejects(opening,{name:'AbortError'})
  assert.equal(sources.connected('drive'),false)
})

test('Only embeddable processed uploads owned by the connected channel are selectable',async()=>{
  const videos=['abcdefghijk','01234567890','123456789ab','ABCDEFGHIJK','klmnopqrstu'].map((id,i)=>({
    id,snippet:{title:'Demo',channelId:i===1?'other':'mine'},
    status:{embeddable:i!==2,privacyStatus:i===3?'private':'public',uploadStatus:i===4?'failed':'processed'}
  }))
  const sources=load('sources','MySources',{Catalog:{https:()=>''},fetch:async url=>{
    if (url.includes('/channels?')) {
      assert.equal(new URL(url).searchParams.get('mine'),'true')
      return Response.json({items:[{id:'mine',contentDetails:{relatedPlaylists:{uploads:'uploads'}}}]})
    }
    if (url.includes('/playlistItems?')) return Response.json({items:videos.map(v=>({contentDetails:{videoId:v.id}}))})
    return Response.json({items:videos})
  }})
  const tracks=await sources.connect('youtube',client)
  assert.deepEqual(Array.from(tracks,t=>t.id),['yt-abcdefghijk'])
  sources.clear('youtube')
  assert.equal(sources.has('yt-abcdefghijk'),false)
})

test('Artist mixes include connected audio, exclude hidden tracks and require three songs',()=>{
  const engine=load('recommendations','Recommendations',{Catalog:{genres:[],fold:s=>s.toLowerCase()}})
  const pool=['one','two','three','four'].map(name=>({id:'drv-'+name,sub:'Artist',kind:'song',source:'drive'}))
  const profile={plays:{},genres:[],rotation:0,hidden:['drv-four']}
  const mix=()=>engine.build({pool,likes:[pool[0]],history:[],profile}).cards.find(m=>m.key==='artist')
  assert.equal(mix().items.length,3)
  assert.ok(!mix().items.includes(pool[3]))
  profile.hidden.push('drv-one')
  assert.equal(mix(),undefined)
})
