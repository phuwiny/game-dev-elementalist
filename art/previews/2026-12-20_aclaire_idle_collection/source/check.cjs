const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),sharp=require('sharp')
const out=n=>path.join(path.dirname(__dirname),'2026-12-20_'+n)
async function main(){
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--enable-unsafe-swiftshader','--enable-webgl']})
 try{
 const page=await browser.newPage({viewport:{width:1240,height:956},offline:true})
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(4500)
 await page.goto(require('node:url').pathToFileURL(out('aclaire_idle.html')).href)
 await page.waitForFunction(()=>document.querySelector('#frame').textContent)
 await page.click('#play')
 await page.click('#next');await page.click('#prev')
 await page.selectOption('#rate','.25')
 await page.click('#flip');await page.click('#flip')
 await page.selectOption('#back','bg')
 await page.selectOption('#zoom','4')
 await page.click('nav button:nth-child(4)')
 await page.click('#poses button:nth-child(2)')
 await page.screenshot({path:out('interface.png'),fullPage:true})
 await page.selectOption('#zoom','2');await page.selectOption('#back','gray')
 const stats=await page.evaluate(()=>{
  const seen=[]
  for(let c of data){
   const nav=[...document.querySelectorAll('nav button')][c.cat]
   nav.click()
   const option=[...document.querySelectorAll('#poses button')].find(b=>b.textContent===c.title)
   option.click()
   if(active!==c || Math.abs(total-c.times.reduce((s,v)=>s+v,0))>.01)throw Error(c.key)
   seek(c.count-1);$('#next').click();if(idx!==0)throw Error(c.key)
   $('#prev').click();if(idx!==c.count-1)throw Error(c.key)
   for(let j=0;j<c.count;j++){
    seek(j)
    if($('#frame').textContent!==(j+1)+' / '+c.count)throw Error(c.key+' scrub')
   }
   seen.push(c.count)
  }
  return [seen.length,seen.slice(2,32).reduce((a,b)=>a+b,0)]
 })
 assert.deepEqual(stats,[34,268])
 const decode=s=>Buffer.from(s.split(',')[1],'base64')
 for(let group=0;group<7;group++){
 const buf=await page.evaluate(group=>{
  const items=group?data.slice(2,32).filter(c=>c.cat===group):[10,14,3,21].map(i=>data[i])
  const board=document.createElement('canvas'),g=board.getContext('2d')
  board.width=1336;board.height=168+items.length*268+22
  const fill=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)}
  const txt=(s,x,y,size,col='#f5f3ed',bold=true,align='left')=>{
   g.fillStyle=col;g.font=(bold?'bold ':'')+size+'px Tahoma, Arial';g.textAlign=align;g.fillText(s,x,y)
  }
  const orange='#ffb36d',muted='#aab9cb'
  fill(0,0,board.width,board.height,'#151b24')
  txt('ELEMENTAL SPIRIT    /    ACLAIRE',30,38,17,orange)
  txt(group?groups[group]:'เทียบลายเส้นกับ Idle',30,84,32)
  txt(group?items.length+' ท่า   /   จากทั้งหมด 30 ท่า':'ตัวอย่าง 4 จาก 30 ท่า',32,113,17,muted,false)
  txt('Idle',830,57,25,orange);txt('ภาพอ้างอิง',830,84,16,muted,false)
  const crop=(c,i,mode,z,xx,yy,ww,hh)=>{
   const [x,y,w,h,cx,cy]=c.frames[i]
   let dx=z===2||z===1?w/2:cx,dy=z===2||z===1?h/2:cy
   if(z===2&&hh===128){dx=cx;dy=cy}
   if(z===2&&hh>128){
    const tmp=document.createElement('canvas');tmp.width=w;tmp.height=h
    const a=tmp.getContext('2d');a.drawImage(images[c.bank+mode],x,y,w,h,0,0,w,h)
    const raw=a.getImageData(0,0,w,h).data;let l=w,r=0
    for(let k=0;k<w*h;k++)if(raw[4*k+3]){l=Math.min(l,k%w);r=Math.max(r,k%w)}
    if(r-l+1>ww/2)throw Error(c.key+' crop '+(r-l+1))
    dx=Math.round((l+r+1)/2)
   }
   g.save();g.beginPath();g.rect(xx,yy,ww,hh);g.clip()
   g.imageSmoothingEnabled=false;g.drawImage(images[c.bank+mode],x,y,w,h,xx+ww/2-dx*z,yy+hh/2-dy*z,w*z,h*z);g.restore()
  }
  crop(data[0],0,0,1,954,0,120,128);crop(data[0],0,0,2,1080,0,246,128)
  const xs=[182,466,750,1034],ww=282
  ;['เดิม   ·   2×','ปรับตาม Idle   ·   2×','เดิม   ·   3×','ปรับตาม Idle   ·   3×'].forEach((s,i)=>txt(s,xs[i]+141,152,19,i%2?orange:'#d2dcea',true,'center'))
  items.forEach((c,row)=>{
   const y=168+row*268
   fill(20,y,160,260,'#242c38')
   txt(c.title,32,y+104,c.title.length>14?15:18);txt(c.key,32,y+130,15,muted,false)
   txt('เฟรม '+(c.pose+1)+' / '+c.count,32,y+168,15,orange,false)
   xs.forEach((x,i)=>{
    fill(x,y,ww,260,i<2?'#465163':'#394555')
    crop(c,c.pose,i%2,i<2?2:3,x,y,ww,260)
   })
  })
  return board.toDataURL()
 },group)
 fs.writeFileSync(out(group?'set_'+group+'.png':'overview.png'),decode(buf))
 }
 const frames=await page.evaluate(()=>{
  const c=data[10];choose(c)
  return c.frames.map((f,i)=>{
   seek(i);const b=document.createElement('canvas'),g=b.getContext('2d')
   b.width=1152;b.height=346
   g.fillStyle='#151b24';g.fillRect(0,0,b.width,b.height)
   canvases.forEach((a,j)=>{
    g.fillStyle=j===2?'#ffb36d':'#f2f4fb';g.textAlign='center';g.font='bold 22px Tahoma'
    g.fillText(['Idle อ้างอิง','ร่อน  /  เดิม','ร่อน  /  ปรับตาม Idle'][j],192+384*j,37)
    g.drawImage(a,j*384,58)
    if(j){g.fillStyle='#151b24';g.fillRect(j*384-1,58,2,288)}
   })
   return b.toDataURL()
  })
 })
 const raw=await Promise.all(frames.map(a=>sharp(decode(a)).removeAlpha().raw().toBuffer()))
 await sharp(Buffer.concat(raw),{raw:{width:1152,height:346*8,channels:3,pageHeight:346}}).gif({delay:frames.map(()=>150),loop:0,effort:5,dither:0,keepDuplicateFrames:true}).toFile(out('glide.gif'))
 const meta=await sharp(out('glide.gif'),{animated:true}).metadata()
 assert.equal(meta.pages,8);assert.equal(meta.delay.reduce((s,v)=>s+v,0),1200)
 assert.deepEqual(errors,[])
 console.log('Offline preview, navigation, all 34 sequences, stepping and timing checks passed. Glide GIF 8 frames / 1200 ms.')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
