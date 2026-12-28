const firebaseConfig = { apiKey: "AIzaSyDCm1pFZLRXk34UIGU3UY0ltLkyHkElsIg", authDomain: "onelife-cec55.firebaseapp.com", databaseURL: "https://onelife-cec55-default-rtdb.europe-west1.firebasedatabase.app", projectId: "onelife-cec55", storageBucket: "onelife-cec55.firebasestorage.app", messagingSenderId: "599128086819", appId: "1:599128086819:web:af149214fe5b68a12ad496" };

// Each tab owns its presence entry. Firebase is optional for guest playback.
async function connectCloud(events) {
  const sdk = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-'
  const [{initializeApp},authSDK,dbSDK] = await Promise.all(['app','auth','database'].map(name=>import(sdk+name+'.js')))
  const app = initializeApp(firebaseConfig)
  const auth = authSDK.getAuth(app)
  const db = dbSDK.getDatabase(app)
  const {ref,set,onValue,remove,onDisconnect,serverTimestamp} = dbSDK
  const id = 'rs_' + crypto.randomUUID()
  const ua = navigator.userAgent
  const name = (ua.match(/Android|iPhone|iPad|Windows|Macintosh|Linux/)?.[0] || 'Web')
    + ' · ' + (ua.match(/Edg|Firefox|Chrome|Safari/)?.[0] || 'Navegador')
  let base, presence, subscriptions = [], online = false
  const error = ()=>events.error('No se pudo sincronizar. Revisa la conexión y los permisos de Firebase.')
  function write(path,value) {
    if (base && online) set(ref(db,base+path),value).catch(error)
    else if (base) events.error('Sin conexión. El cambio se conserva en este navegador.')
  }
  function leave() {
    subscriptions.forEach(unsubscribe=>unsubscribe())
    subscriptions = []
    if (presence) remove(presence).catch(()=>{})
    presence = base = null
    online = false
  }
  authSDK.onAuthStateChanged(auth,user=>{
    leave()
    events.account(user)
    if (!user) return
    base = 'users/'+user.uid+'/'
    presence = ref(db,base+'devices/'+id)
    const here = presence
    subscriptions.push(onValue(ref(db,'.info/connected'),async snap=>{
      online = snap.val() === true
      events.connection(online)
      if (!online) return
      try {
        await onDisconnect(here).remove()
        if (presence === here) await set(here,{name,lastSeen:serverTimestamp()})
      } catch { error() }
    }))
    for (const [path,callback] of Object.entries({
      favorites:events.favorites, radioLists:events.lists, devices:events.devices, playback:events.playback
    })) {
      subscriptions.push(onValue(ref(db,base+path),snap=>callback(snap.val()||{}),error))
    }
  })
  return {
    id,name,write,
    login:()=>authSDK.signInWithPopup(auth,new authSDK.GoogleAuthProvider()),
    async authorize(source) {
      const provider = new authSDK.GoogleAuthProvider()
      provider.addScope('https://www.googleapis.com/auth/'+(source==='youtube'?'youtube.readonly':'drive.file'))
      const result = await authSDK.reauthenticateWithPopup(auth.currentUser,provider)
      const token = authSDK.GoogleAuthProvider.credentialFromResult(result)?.accessToken
      if (!token) throw Error('No se pudo obtener permiso para esta biblioteca.')
      return token
    },
    async selectDrive() {
      return MusicLibrary.drivePicker(await this.authorize('drive'),firebaseConfig)
    },
    logout:async()=>{ leave(); await authSDK.signOut(auth) }
  }
}
