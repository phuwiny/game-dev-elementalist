const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path')
const out=n=>path.join(path.dirname(__dirname),'2026-12-20_'+n)
async function main(){
 const vite=await import(require('node:url').pathToFileURL(path.resolve('node_modules/vite/dist/node/index.js')).href)
 const server=await vite.createServer({server:{host:'127.0.0.1',port:5194,strictPort:false,open:false}})
 await server.listen()
 let browser
 try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--enable-unsafe-swiftshader','--enable-webgl']})
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.text().includes('player')&&/placeholder|missing|expected/.test(m.text()))errors.push(m.text().slice(0,100))})
 page.setDefaultTimeout(18000)
 let swapped=0
 await page.route('**/assets/sprites/player/player.png*',route=>{swapped++;return route.fulfill({path:path.join(__dirname,'test-atlas.png'),contentType:'image/png'})})
 await page.goto(server.resolvedUrls.local[0]+'?unlock')
 await page.waitForFunction(()=>window.__game?.scene.isActive('TitleScene'))
 await page.evaluate(()=>{__game.scene.getScene('TitleScene').scene.start('GameScene',{level:'w1_1'})})
 await page.waitForFunction(()=>__game.scene.isActive('GameScene'))
 await page.waitForTimeout(560)
 const spec=await page.evaluate(()=>{
   window.g=__game.scene.getScene('GameScene')
   window.p=g.player
   const a=g.anims.get('player_run')
   __game.loop.sleep()
   window.t=__game.loop.time;window.trace=[];window.snaps={}
   window.advance=n=>{
     for(let i=0;i<n;i++){
       __game.step(t+=1000/60,1000/60)
       const key=p.anims.currentAnim.key
       const d=p.flipX?'left':'right',frame=p.frame.name
       trace.push({d,key,frame,v:p.body.velocity.x,texture:p.texture.key,origin:[p.originX,p.originY],size:[p.frame.width,p.frame.height]})
       const name=key+'_'+d
       if(!snaps[name]&&(key!=='player_run'||frame==='run_007'&&Math.abs(p.body.velocity.x)===150))snaps[name]=__game.canvas.toDataURL('image/png').split(',')[1]
     }
   }
   advance(6)
   return [a.frames.length,a.frameRate,a.duration,p.body.width,p.body.height]
 })
 assert.equal(swapped,1);console.log('frames, fps, ms, hitbox',spec)
 assert.deepEqual(spec,[26,40,650,11,31])
 const go=n=>page.evaluate(n=>advance(n),n)
 async function hold(key,n){await page.keyboard.down(key);await go(n);await page.keyboard.up(key)}
 await hold('ArrowRight',77);await go(38);await hold('ArrowLeft',77);await go(38)
 await hold('Space',12);await go(51)
  const stats=await page.evaluate(()=>({trace:Object.values(trace),names:Object.keys(snaps)}))
 console.log('clips',stats.names)
 for(const dir of ['left','right']){
  const moving=stats.trace.filter(o=>o.key==='player_run'&&o.d===dir)
  assert.equal(new Set(moving.map(x=>x.frame)).size,26)
  assert.equal(Math.max(...moving.map(x=>Math.abs(x.v))),150)
  assert(moving.every(x=>x.texture==='player'&&x.origin.join()==='0.5,1'&&x.size.join()==='128,128'))
 }
 for(const name of stats.names){
   if(!/^player_run_/.test(name)) continue
   fs.writeFileSync(out(name+'.png'),Buffer.from(await page.evaluate(k=>snaps[k],name),'base64'))
 }
 assert(stats.names.some(n=>n.startsWith('motion_run_stop')))
 assert(stats.names.some(n=>n.startsWith('player_jump_up')))
 assert.deepEqual(errors,[])
 console.log('verified both directions and 26 frames')
 }finally{if(browser)await browser.close();await server.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
