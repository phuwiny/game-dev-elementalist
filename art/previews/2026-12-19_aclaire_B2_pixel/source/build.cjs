// One-file preview. The Vite build runs in memory, all loader requests resolve locally.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const project=process.argv[2]||process.cwd()
const out=path.dirname(__dirname)
async function buildPreview(){
 const {build}=await import(pathToFileURL(path.join(project,'node_modules/vite/dist/node/index.js')).href)
 const pack=await build({root:project,publicDir:false,configFile:false,build:{write:false,target:'es2022',chunkSizeWarningLimit:2500,rollupOptions:{input:path.join(project,'src/main.ts')}}})
 const js=pack.output.filter(p=>p.type==='chunk')
 if(js.length!==1)throw Error('Expected one bundled game entry')
 const files={}
 const dir=path.join(project,'public')
 const local=new Set(['assets/sprites/player/player.png','assets/sprites/player/player.json','assets/animations.json'])
 for(const item of fs.readdirSync(dir,{recursive:true})){
  const key=item.replaceAll('\\','/')
  if(!/\.(png|json|xml)$/.test(key))continue
  const p=local.has(key)?path.join(__dirname,path.basename(key)):path.join(dir,key)
  files[key]=fs.readFileSync(p).toString('base64')
 }
 function offline(embedded){
  const sceneFiles=new Map()
  for(const [id,encoded] of Object.entries(embedded)){
   const type=id.endsWith('.png')?'image/png':id.endsWith('.xml')?'application/xml':'application/json'
   const data=Uint8Array.from(atob(encoded),s=>s.charCodeAt(0))
   sceneFiles.set(id,URL.createObjectURL(new Blob([data],{type})))
  }
  const id=url=>String(url).match(/(?:^|\/)(assets\/[^?#]*)/)?.[1]
  const get=window.fetch.bind(window)
  window.fetch=(url,options)=>{
   const key=id(url)
   if(!key)return get(url,options)
   return sceneFiles.has(key)?get(sceneFiles.get(key)):Promise.resolve(new Response('',{status:404}))
  }
  const open=XMLHttpRequest.prototype.open
  XMLHttpRequest.prototype.open=function(method,url,...args){
   return open.call(this,method,sceneFiles.get(id(url))||url,...args)
  }
  const memo=new Map()
  Object.defineProperty(window,'localStorage',{value:{getItem:k=>memo.get(k)??null,setItem:(k,v)=>memo.set(k,String(v)),removeItem:k=>memo.delete(k),clear:()=>memo.clear()}})
  const launch=()=>{
   const scenes=window.__game?.scene
   if(scenes?.isActive('TitleScene')){
     scenes.getScene('TitleScene').scene.start('GameScene',{level:'w1_1'})
   }else requestAnimationFrame(launch)
  }
  requestAnimationFrame(launch)
 }
 const html=fs.readFileSync(path.join(project,'index.html'),'utf8')
  .replace('<title>Elemental Spirit</title>','<title>Elemental Spirit • B2 | W1-1</title>')
  .replace('<script type="module" src="/src/main.ts"></script>',()=>'<script>('+offline.toString()+')('+JSON.stringify(files)+')</script>\n<script type="module">'+js[0].code.replace(/<\/script/gi,'<\\/script')+'</script>')
 fs.writeFileSync(path.join(out,'2026-12-19_play_B2.html'),html)
 console.log('offline game',html.length,Object.keys(files).length)
}
buildPreview().catch(e=>{console.error(e);process.exitCode=1})
