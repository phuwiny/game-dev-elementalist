const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),sharp=require('sharp')
const out=n=>path.join(path.dirname(__dirname),'2026-12-20_'+n)
async function main(){
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--enable-unsafe-swiftshader','--enable-webgl']})
 try{
 const page=await browser.newPage({viewport:{width:1240,height:956},offline:true})
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(4500)
 await page.goto(require('node:url').pathToFileURL(out('B2_idle.html')).href)
 await page.waitForFunction(()=>document.querySelector('#count').textContent)
 await page.evaluate(()=>{seek(7);document.body.classList.add('still')})
 await page.locator('main').screenshot({path:out('B2_compare.png')})
 await page.evaluate(()=>{bg=2;seek(1)})
 await page.locator('main').screenshot({path:out('B2_scene.png')})
 await page.evaluate(()=>{document.body.classList.remove('still');bg=0;seek(25)})
 await page.click('#next');assert.equal(await page.inputValue('#scrub'),'0')
 await page.click('#prev');assert.equal(await page.inputValue('#scrub'),'25')
 await page.click('#freeze');await page.click('#flip');await page.click('[data-bg="1"]');await page.click('[data-rate=".5"]')
 await page.click('#play');await page.waitForTimeout(460)
 assert.deepEqual(await page.evaluate(()=>[playing,speed,bg,freeze,mirror,idleTime>100]),[true,.5,1,false,true,true])
 await page.setViewportSize({width:390,height:812});assert(await page.evaluate(()=>document.body.scrollWidth<=390))
 await page.evaluate(()=>{bg=0;freeze=true;mirror=false;seek(0)})
 const parts=await page.evaluate(()=>{
  const c=document.createElement('canvas');c.width=864;c.height=344
  const g=c.getContext('2d');g.imageSmoothingEnabled=false
  return Array.from({length:26},(_,k)=>{
   const frame=(7+k)%26
   seek(frame)
   g.fillStyle='#16202e';g.fillRect(0,0,864,344)
   for(let i=0;i<3;i++){
    const x=i*288
    g.fillStyle=i===2?'#ffb16c':'#f5f2eb';g.font='bold 18px Tahoma';g.textAlign='center'
    g.fillText(names[i],x+144,32)
    g.drawImage(cards[i].canv[0],52,0,280,288,x+4,48,280,288)
   }
   return c.toDataURL().split(',')[1]
  })
 })
 const raw=Buffer.concat(await Promise.all(parts.map(s=>sharp(Buffer.from(s,'base64')).removeAlpha().raw().toBuffer())))
 await sharp(raw,{raw:{width:864,height:344*26,channels:3,pageHeight:344}}).gif({loop:0,delay:parts.map((_,i)=>i%2?30:20),effort:5,dither:.15,keepDuplicateFrames:true}).toFile(out('B2_compare.gif'))
 const info=await sharp(out('B2_compare.gif'),{animated:true}).metadata()
 assert.equal(info.pages,26);assert.equal(info.delay.reduce((a,b)=>a+b),650);assert.deepEqual(errors,[])
 console.log('Offline preview controls OK. GIF 26 frames, 650ms.')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
