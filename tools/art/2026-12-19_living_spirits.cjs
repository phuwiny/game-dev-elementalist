// node tools/art/2026-12-19_living_spirits.cjs [previewDir] [--gif all|water|wind|earth]
// Without --gif, export the self-contained HTML and PNG boards. Use one invocation per GIF.

const {ctx,emit,src,file,fs,path,loadImage,check,frames,keys,family,labels,out,root,GifEncoder}=require('./2026-12-19_spirit_art.cjs')
const {min,max,round}=Math,F=Math.floor

function render(c,assets,t,opt={},area=[300,282,560,348]){
  const {round:R,min,max,cos,sin,PI,floor:F}=Math
  const {long=false,version=1,left=false,fx=true,id='fire',arc=true}=opt
  const run=885,stop=1350,rest=1590,look=rest+(long?5000:1100), b=t-stop,q=t-look
  const dir=left?-1:1
  const clamp=n=>min(1,max(0,n)),ease=n=>(1-cos(PI*clamp(n)))/2
  const start=left?722:500
  function px(time){
    const z=max(0,time-run),a=107.14,r=83.33,v=.45
    if(z<=a)return start+dir*v*z*z/(2*a)
    const k=min(r,max(0,time-stop))
    return start+dir*v*(min(z,stop-run)-a/2+k-k*k/(2*r))
  }
  let x=px(t),y=576
  c.save(); c.imageSmoothingEnabled=false
  const [ax,ay,aw,ah]=area
  c.beginPath();c.rect(0,0,aw,ah);c.clip()
  c.translate(-ax,-ay);c.drawImage(assets.bg[id],0,0)
  function draw(key,x,y,flip=false,feet=false,opacity=1){
    let [i,w,h,scale]=assets.index[key]
    c.save();c.translate(R(x),R(y));if(flip)c.scale(-1,1);c.globalAlpha=opacity
    c.drawImage(assets.atlas,i%10*144,F(i/10)*128,w,h,-w*scale/2,feet?-h*scale:-h*scale/2,w*scale,h*scale);c.restore()
  }
  let pose=t<run?'idle'+F(t/125):t<stop?'run'+F((t-run)*.032)%16:t<rest?'stop'+min(7,F(b/30)):q<0?'idle'+F((t-rest)/125):'idle'+(40+F(q/125))
  if(fx&&b>=0&&b<300)draw('skid'+F(b/30),x-dir*15,y+4,left,true,1-b/300)
  draw(pose,x,y,left,true)
  // Same exponential follow as main sampled at 60 Hz, including natural vertical lag.
  let sx=start-dir*72,sy=y-144,last=0
  for(let time=1000/60;last<t;time+=1000/60){
    const now=min(t,time), k=1-Math.pow(.001,(now-last)/1000)
    sx+=(px(now)-dir*72-sx)*k;sy+=(y-144+sin(now/280)*6-sy)*k;last=now
  }
  let idle='fire_idle'+F(t/125)%8,key=idle,flip=left
  if(!version){
    key=q>=0&&q<1250?id+'_old_curious'+min(5,F(q*.012)):id+'_old_idle'+(q>=1250?F((q-1250)/125):F(t/125))%6
  }else if(id!=='fire'){
    const w=id==='water',v=id==='wind',e=id==='earth'
    const len=w?560:v?580:640
    const launch=w?-500:v?-520:-510,arrive=w?125:v?190:165,leave=w?850:v?895:845
    const play=(track,i)=>id+'_'+track+i
    // Ease the last quarter orbit into four aligned stones before a pose starts.
    const idleTime=t<run?t:t<look?max(0,b-len):max(0,q-1250)
    const cycles=t<run?run:q<launch?look+launch-stop-len:800
    const ix=e?F(12*idleTime/cycles*max(1,R(cycles/1120)))%12:F(t/(v?83:98))%12
    key=play('idle',ix)
    if(e)sy=y-151+(sy-y+144)*.21
    if(!e&&t>rest&&q< -560&&F((t-rest)/100)%24===13)key=play('blink','')
    if(t>=run&&b<0){
      key=play('fly',min(7,F((t-run)/(stop-run)*8)))
      sy-=(w?4:v?12:2)*ease((t-run)/190)
    }
    if(b>=0&&b<len){
      const z=b/len
      key=play('brake',min(11,F(z*12)))
      if(w){
        const a=ease(b/155),r=ease((b-166)/355)
        sx=sx*(1-a)+(x-dir*(60+12*r+4*sin(PI*r)))*a
        sy-=4*(1-a)+6*a*(1-r)+11*ease((b-118)/132)*(1-ease((b-257)/181))
      }else if(v){
        const a=ease(b/144),r=ease((b-205)/315)
        sx=sx*(1-a)+(x-dir*(63+9*r+7*sin(PI*r)))*a
        sy-=12*(1-a)+5*a*(1-r)+9*ease((b-119)/84)*(1-ease((b-204)/103))+15*ease((b-300)/95)*(1-ease((b-395)/185))
      }else{
        const a=ease(b/228)
        sx=sx*(1-a)+(x-dir*72)*a
        sy-=2*(1-a)
      }
    }
    if(q>=launch&&q<1250){
      const going=q<leave,p=going?ease((q-launch)/(arrive-launch)):1-ease((q-leave)/(1250-leave))
      const answer=w?ease((q-105)/300)*(1-ease((q-600)/248)):0
      const reach=(w?151:v?149:153)-answer*10
      sx+=dir*reach*p
      sy-=sin(PI*p)*(w?55:v?68:50)+(w?7:v?12:6)*p
      if(w)sy+=answer*4
      if(v)sy+=7*ease((q-160)/132)*(1-ease((q-292)/157))
      flip=p>.5?!left:left
      key=play('turn',R(6*(1-Math.abs(p*2-1))))
      const from=w?70:v?105:80,to=w?910:v?975:900
      if(q>=from&&q<to)key=play('reply',min(15,F(16*(q-from)/(to-from))))
    }
    if(fx&&((b>-385&&b<235)||(q>-420&&q<1110))){
      const prior=q>-420&&q<1110
      for(let i=0;i<3;i++){
        const z=((t+i*134)%402)/402,side=(prior&&q>leave?-1:1)*dir
        const xx=R(sx-side*(36+z*25)),yy=R(sy-3+(i-1)*13+z*(w?-23:v?-11:20))
        c.fillStyle=w?'#d4f4ff':v?'#a8f0cf':'#d9a94a'
        if(w){c.fillRect(xx-1,yy,3,1);c.fillRect(xx,yy-1,1,3)}
        if(v){c.fillRect(xx,yy,4,1);c.fillRect(xx-side*3,yy+1,3,1)}
        if(e)c.fillRect(xx,yy,2,2)
      }
    }
  }else{
    if(t>=run&&b<0){
      const amt=ease((t-run)/195)
      if(amt>.2)key='fire_fly'+F((t-run)/75)%8
      sy-=10*amt
    }else if(b>=0&&b<420){
      const a=ease(b/166),r=ease((b-229)/156)
      sx=sx*(1-a)+(x-dir*(48+24*r+5*sin(PI*r)))*a
      sy=sy*(1-a)+(y-163+19*r-6*sin(PI*r))*a-10*(1-a)+a*r*(sy-(y-144))
      key='fire_brake'+[24,50,80,110,145,180,230,282,337,420].filter(n=>b>=n).length
    }else if(t>rest&&q< -540&&F((t-rest)/100)%24===12)key='fire_blink'
    if(q>=-520&&q<1250){
      const going=q<810,prog=going?ease((q+520)/720):1-ease((q-810)/440)
      if(arc){
        sx+=dir*150*prog
        sy-=sin(PI*prog)*55+6*prog
        flip=prog>.5?!left:left
        if(prog>0&&prog<1)key='fire_turn'+R(4*(1-Math.abs(prog*2-1)))
      }else{
        sx+=dir*10*prog;sy-=prog*13
      }
      if(q>=80&&q<920){
        key='fire_reply'+min(11,F((q-80)/70))
        sy-=ease((q-325)/180)*7*(1-ease((q-720)/180))
      }
    }
    if(fx && ((b>=-480&&b<350)||(q>=-450&&q<1150))){
      for(let i=0;i<4;i++){
        let dt=(t+i*90)%360,z=dt/360
        const prior=q>=-450&&q<1150
        const side=(prior&&q>810?-1:1)*dir
        const size=dt<110?3:dt<245?2:1
        let ex=R(sx-side*(32+z*(prior?24:45))),ey=R(sy-13-z*20+sin(i*9+z*2)*10)
        c.fillStyle=z<.48?'#ffd36b':'#ff9a3c';c.fillRect(ex,ey,size,size)
      }
    }
  }
  draw(key,sx,sy,flip)
  c.restore()
  return {x,y,sx,sy,key,pose,flip,look,phase:t<run?'ยืนพัก':t<stop?'วิ่ง':b<640?'เบรก':q< -520?'ตั้งหลัก':q<80?'หันมอง':q<920?'ตอบรับ':q<1250?'ถอยกลับ':'ยืนพัก'}
}

async function build(){
const approved=await loadImage(path.join(root,'art/previews/2026-12-19_burnil/2026-12-19_burnil_sheet.png'))
const burnil={}
let n=0
for(const [group,count] of Object.entries({idle:8,fly:8,brake:10,turn:5,reply:12,blink:1})){
 for(let i=0;i<count;i++){
  let g=ctx(96,96);g.drawImage(approved,n%8*96,F(n/8)*96,96,96,0,0,96,96)
  burnil[group+(group==='blink'?'':i)]=g.canvas;n++
 }
}
check('fire',burnil)
const assets={index:{},bg:{}},bgdata={}
for(const id of family){
 let p=src('w1_'+id+'.png')
 assets.bg[id]=await loadImage(p);bgdata[id]=fs.readFileSync(p).toString('base64')
}
const atlas=ctx(1440,128*36)
let i=0
function add(n,img,x,y,w,h,scale=1){
 if(i>=360)throw Error('Atlas overflow')
 assets.index[n]=[i,w,h,scale];atlas.drawImage(img,x,y,w,h,i%10*144,F(i/10)*128,w,h);i++
}
const old=id=>['idle','curious'].map(k=>[labels[family.indexOf(id)].toLowerCase()+'_'+k,id+'_old_'+k,6])
for(let [nm,list] of Object.entries({
 'player/player':[['idle_cycle','idle',58],['run','run',16]],'player/motion':[['run_stop','stop',8]],'fx/sword':[['skid','skid',10]],
 'spirits/spirits':[...old('fire'),...old('water')],'spirits/hd/spirits':[...old('wind'),...old('earth')]
})){
 const base=(nm.startsWith('spirits/')?'art/previews/2026-12-19_living_spirits_v4/source/':'public/assets/sprites/')+nm,img=await loadImage(base+'.png'),j=JSON.parse(fs.readFileSync(base+'.json'))
 for(let [prefix,k,n] of list)for(let ix=0;ix<n;ix++){
   const {x,y,w,h}=j.frames[prefix+'_'+('00'+ix).slice(-3)].frame
   add(k+ix,img,x,y,w,h,nm.startsWith('spirits/')?96/w:1)
 }
}
for(const [k,sp] of Object.entries(frames))add(k,sp,0,0,96,96)
assets.atlas=atlas.canvas

const opaque={};for(const [key,[i,w,h,scale]] of Object.entries(assets.index)){
 const buf=atlas.getImageData(i%10*144,F(i/10)*128,w,h).data
 opaque[key]={w,h,scale,buf}
}
let count=0,bad=[],clipping=0,worst=0,obstacle=0
const fake={save(){},restore(){},drawImage(){},translate(){},scale(){},fillRect(){},beginPath(){},rect(){},clip(){}}
for(let long of [false,true])for(let id of family)for(let left of [false,true]){
 let prev
 for(let m=0;m<= (long?8640:4740);m+=1000/60){
   let {pose,key,x,y,sx,sy,flip}=render(fake,assets,m,{long,id,left,fx:false})
   const a=opaque[pose],f=opaque[key]; if(prev)worst=max(worst,Math.hypot(prev.sx-sx,prev.sy-sy));prev={sx,sy}
   function overlap(){
     for(let i=0;i<96;i++)for(let j=0;j<96;j++){
       if(!f.buf[(i*96+j)*4+3])continue
       const X=round(sx)+(flip?47-j:j-48),Y=round(sy)+i-48
       if(X<350||X>=850||Y<300||Y>=606)clipping++
       if((X>=865&&Y>=302)||(X<=382&&Y>=446&&Y<=462))obstacle++
       const u=(left?round(x)-1-X:X-round(x))+a.w/2,v=Y-(y-a.h)
       if(u>=0&&u<a.w&&v>=0&&v<a.h&&a.buf[(v*a.w+u)*4+3])return true
     }return false
   }
   if(overlap())bad.push([m,key,pose,id,left,long])
   count++
 }
}
console.log({count,bad:bad.length,examples:bad.slice(0,4),clipping,worst,obstacle})

if(bad.length||clipping||obstacle)throw Error('Preview overlap or clipping detected')

const colors=['#ffad73','#82dafa','#ace27b','#edbd92'],ink='#151622'
function txt(c,s,x,y,size=18,col='#f3e9d7'){c.fillStyle=col;c.font='bold '+size+'px Consolas';c.fillText(s,x,y)}
function canvas(w,h){
 const c=ctx(w,h);c.fillStyle=ink;c.fillRect(0,0,w,h);return c
}
function tile(c,k,x,y,s,flip=false){
 const [index,w,h]=assets.index[k];c.save();c.translate(x+(flip?s:0),y);if(flip)c.scale(-1,1)
 c.drawImage(assets.atlas,index%10*144,F(index/10)*128,w,h,0,0,s,s);c.restore()
}
const contact=canvas(1060,704)
txt(contact,'ELEMENTAL SPIRIT   /   LIVING SPIRITS     •     96 × 96 px',24,34,21)
;['MAIN  1×','NEW  1×','NEW  1.5×','BRAKE','REPLY','W1-1    /    1×'].forEach((t,k)=>txt(contact,t,[24,133,266,460,587,735][k],67,15,'#bcc7dd'))
const full=canvas(1020,700)
for(const [j,id] of family.entries()){
 const y=82+j*154,x=6+(j%2)*508,b=4+F(j/2)*346
 contact.fillStyle='#232634';contact.fillRect(16,y,1028,148)
 tile(contact,id+'_old_idle0',20,y+12,96);tile(contact,id+'_idle0',127,y+12,96)
 txt(contact,labels[j],29,y+133,19,colors[j])
 tile(contact,id+'_idle0',242,y+2,144)
 tile(contact,id+'_brake'+[6,3,3,4][j],433,y+4,134)
 tile(contact,id+'_reply'+[8,9,9,8][j],572,y+4,134,true)
 let when=[3275,3220,3295,3220][j]
 let stage=canvas(1280,720)
 render(stage,assets,when,{id,fx:false},[0,0,1280,720]);emit(stage,labels[j].toLowerCase()+'_stage.png')
 contact.drawImage(stage.canvas,601,366,246,146,740,y+1,246,146)

 full.save();full.translate(x,b);txt(full,labels[j],8,26,22,colors[j]);txt(full,'W1-1   /   1×',360,25,16,'#bcc7dd')
 full.translate(0,36);render(full,assets,3275,{id,fx:false},[350,300,500,306]);full.restore()
}
emit(contact,'living_spirits_lines.png');emit(full,'living_spirits_reply.png')

const expressions=canvas(1064,553)
txt(expressions,'LIVING SPIRITS   /   EXPRESSION REVIEW    04',20,34,22)
;['MAIN   /   64 px','NEW IDLE','ANTICIPATION','REPLY','SETTLE'].forEach((s,k)=>txt(expressions,s,24+206*k,72,17,'#c8c3d7'))
for(let j=0;j<2;j++){
 const id=j?'earth':'wind',y=88+228*j
 expressions.fillStyle='#26283b';expressions.fillRect(16,y,1032,197)
 const list=[id+'_old_idle0',id+'_idle0',id+'_reply2',id+'_reply9',id+'_reply14']
 list.forEach((k,i)=>tile(expressions,k,20+i*206,y+2,192))
 txt(expressions,labels[j+2],24,y+217,19,colors[j+2])
 txt(expressions,j?'Upright triangle   /   corner lift':'Original face   /   gentle brows',232,y+217,17,'#ccc5df')
}
emit(expressions,'valvaliz_eathy_expressions.png')
if(!process.argv.includes('--gif')){
 const g=canvas(708,362),gif=new GifEncoder(708,362,{repeat:0,quality:5})
 for(let i=0;i<22;i++){
   g.fillStyle=ink;g.fillRect(0,0,708,362)
   for(let j=0;j<2;j++){
     let id=j?'earth':'wind',x=10+350*j
     g.fillStyle='#232634';g.fillRect(x,48,338,304)
     txt(g,labels[j+2],x+16,33,22,colors[j+2])
     txt(g,'3×   /   0.5×',x+192,33,16,'#c6c2d4')
     tile(g,id+(i<3||i>18?'_idle0':'_reply'+(i-3)),x+25,56,288)
   }
   gif.addFrame(new Uint8Array(g.getImageData(0,0,708,362).data.buffer),708,362,{delay:i===0||i===21?240:100})
 }
 fs.writeFileSync(file('valvaliz_eathy_closeup.gif'),gif.finish())
const html=fs.readFileSync(path.join(__dirname,'2026-12-19_living_spirits.template.html'),'utf8')
fs.writeFileSync(file('living_spirits.html'),html.replace('@@RENDER@@',render.toString()).replace('@@INDEX@@',JSON.stringify(assets.index)).replace('@@KEYS@@',JSON.stringify(keys)).replace('@@BG@@',JSON.stringify(bgdata)).replace('@@ATLAS@@',atlas.canvas.toBuffer('image/png').toString('base64')))
}
if(process.argv.includes('--gif')){
 const mode=process.argv[process.argv.indexOf('--gif')+1]||'all'
 if(!['all','water','wind','earth'].includes(mode))throw Error('GIF mode')
 {
  const all=mode==='all',w=1020,h=all?700:354,g=canvas(w,h),gif=new GifEncoder(w,h,{repeat:0,quality:6})
  for(let t=0;t<4740;t+=30){
    g.fillStyle=ink;g.fillRect(0,0,w,h)
    const phase=t<885?'IDLE':t<1350?'RUN':t<1990?'BRAKE':t<2170?'REST':t<2770?'LOOK':t<3610?'REPLY':t<3940?'RETURN':'IDLE'
    for(let j=0;j<(all?4:2);j++){
      const id=all?family[j]:mode,ix=family.indexOf(id)
      g.save();g.translate(6+(j%2)*508,4+F(j/2)*346)
      txt(g,all?labels[ix]:j?'B   '+labels[ix]+'    /   96 × 96':'A   MAIN    /   '+(ix>1?'64 × 64':'32 × 32'),8,25,20,all||j?colors[ix]:'#bcc7dd')
      txt(g,phase,409,25,16,'#cec7e4')
      g.translate(0,36);render(g,assets,t,{id,version:all?1:j},[350,300,500,306]);g.restore()
    }
    gif.addFrame(new Uint8Array(g.getImageData(0,0,w,h).data.buffer),w,h,{delay:30})
  }
  fs.writeFileSync(file(all?'living_spirits.gif':labels[family.indexOf(mode)].toLowerCase()+'_compare.gif'),gif.finish())
  console.log('GIF',mode)
 }
}
}
build().catch(e=>{console.error(e);process.exitCode=1})
