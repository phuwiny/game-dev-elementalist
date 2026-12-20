const fs=require('node:fs'),path=require('node:path');
const {createCanvas,loadImage,Path2D,GifEncoder}=require('@napi-rs/canvas');
const root=process.cwd(), out=process.argv[2]||path.join(root,'art/previews/2026-12-19_burnil');
const file=n=>path.join(out,'2026-12-19_'+n);
const palette=fs.readFileSync('art/palette/master_palette.hex','utf8').trim().split(/\s+/)
const colors=palette.map(p=>[...Buffer.from(p.slice(1),'hex'),255])
const {sin,cos,PI,round,max,min,abs}=Math, tau=2*PI
function ctx(w,h){let c=createCanvas(w,h).getContext('2d');c.imageSmoothingEnabled=false;return c}
function emit(c,name){fs.writeFileSync(file(name),c.canvas.toBuffer('image/png'))}
function sprite({wave=0,lean=0,turn=1,blink=0,wide=0,grin=0,down=0,tilt=0,press=0,jet=0}){
  // Each cel is rasterized afresh at the final density. Composite hard-edged colour masks.
  const c=ctx(96,96),g=ctx(96,96),img=c.createImageData(96,96),pix=new Uint32Array(img.data.buffer)
  const p=colors.map(([r,g,b])=>r|(g<<8)|(b<<16)|(255<<24))
  g.translate(48,51);g.rotate(tilt*PI/180);g.scale(1+press*.065,1-press*.08);g.translate(-48,-51)
  function paint(col,shape,w=0){
    g.save();g.resetTransform();g.clearRect(0,0,96,96);g.restore()
    let z=new Path2D(shape);g.fillStyle=g.strokeStyle='white';g.lineWidth=w||1;g.lineJoin='round';g.lineCap='round'
    if(w)g.stroke(z);else g.fill(z);
    const m=g.getImageData(0,0,96,96).data
    for(let i=0,j=3;i<9216;i++,j+=4)if(m[j]>=110)pix[i]=p[col]
  }
  const fill=(col,s)=>paint(col,s), line=(col,s,w=1.7)=>paint(col,s,w)
  function oval(col,x,y,a,b){fill(col,`M${x-a} ${y}a${a} ${b} 0 1 0 ${a*2} 0a${a} ${b} 0 1 0 ${-a*2} 0`)}
  const u=sin(wave),v=cos(wave),l=lean,d=turn
  // The crown and two counter-flames have independent tips. Preserve the 72 px silhouette.
  function fire(x,y,osc=0){
    const k=max(0,(47-y)/35),tail=max(0,(42-x)/32)
    let fx=x-6*k*d + k*(l*15+osc*4.8) -jet*tail*5
    let fy=y+osc*3.4*k+jet*tail*7+min(1,k)*abs(l)*2
    return min(91,max(6+jet*6+(jet>0?osc*1.5:0),fx)).toFixed(2)+' '+max(14+max(0,tilt)*.51+down*1.4,fy+max(0,tilt)*k*.51).toFixed(2)
  }
  let f=fire
  const edge=`M50 83 Q35 83 26 75 L16 70 L21 69 Q16 64 10 55 L16 58 Q16 53 ${f(8,42,u)} L${f(20,47)} Q${f(19,39)} ${f(12,31,v)} L${f(26,37)} Q${f(26,27)} ${f(18,15,u)} Q${f(31,18)} ${f(41,28)} Q${f(42,23)} ${f(39,13,-v)} Q${f(53,21)} ${f(57,33)} Q${f(62,30)} ${f(62,21,v)} Q${f(70,28)} ${f(70,40)} Q${f(76,39)} ${f(78,32,-u)} Q81 41 79 48 Q82 49 85 43 Q85 60 76 71 Q67 83 50 83Z`
  fill(11,edge);line(10,edge,2.5)
  fill(12,`M50 81 Q33 80 23 70 L27 70 L15 59 L21 62 L${f(14,48)} L${f(25,53)} L${f(19,38)} L${f(32,43)} Q${f(28,26)} ${f(24,21,u)} Q${f(40,30)} ${f(44,34)} L${f(44,20,-v)} Q${f(52,28)} ${f(55,38)} Q${f(62,35)} ${f(64,28,v)} L${f(68,45)} L${f(76,39)} L77 53 L82 50 Q79 73 60 79 L62 77Z`)
  fill(13,`M32 74 L24 65 L30 67 L${f(20,54)} L${f(29,57)} L${f(25,44)} L${f(38,48)} Q${f(31,35)} ${f(30,28,u)} L${f(47,39)} L${f(47,27,-v)} L${f(55,43)} L${f(63,35,v)} L${f(66,46)} L74 42 L74 56 L80 53 Q77 69 64 75 L65 73 Q47 83 32 74Z`)
  fill(14,`M34 70 Q29 66 27 61 L34 64 L${f(29,51)} L${f(40,55)} L${f(35,39,u)} L${f(46,46)} L${f(49,36,v)} L${f(55,45)} L${f(62,40)} L64 49 L71 45 L72 57 L77 56 Q72 71 60 72 L62 70 Q49 79 34 70Z`)
  // Small warm rim on the inner tongues, distinct from optional FX.
  line(14,`M${f(29,44)} L${f(33,46)}`,1.5)
  line(13,`M${f(49,28)} L${f(51,32)}`,1.5)
  g.save();g.translate(50+5.5*d,54+down*3.3-grin*2.6);g.rotate(.045*d)
  // Cheek highlights
  line(13,'M-19 6l3 1 M-15 7l1 0 M15 6l2 -1',1.6)
  for(const side of [-1,1]){
    g.save();g.translate(10.8*side,0);g.scale(side*(1-.135*side*d),1)
    if(blink>.72){
      line(0,'M-6 1Q0 -4 7 -3',2.3)
    }else{
      g.scale(1,1-blink)
      const s=wide>.5?'M-6 0 Q-8 -12 0 -12 Q8 -12 7 -2 Q6 6 0 6 Q-5 6 -6 0Z':grin>.72?'M-7 0L9 -6Q7 7 -3 4Z':'M-7 -1 Q2 -5 9 -10 Q8 6 -3 4 Q-6 3 -7 -1Z'
      fill(5,s);line(0,s,1.9)
      if(wide>.5){
        oval(0,-1+side*d*1.6,-2+down,4,6)
        oval(5,-2+side*d*1.6,-5+down,1.5,1.5)
        line(10,'M-5 -15 Q1 -18 5 -16',1.5)
      }else{
        fill(0,grin>.72?'M-7 0L3 -3 Q6 3 0 4 L-4 4Z':'M-7 -1 L3 -5 Q6 3 0 4 L-4 3 Z')
        fill(5,'M-4 0l3 -1v2l-2 1Z')
      }
    }
    g.restore()
  }
  if(wide>.5){oval(0,0,10,3.1,3.6);oval(12,0,11,1.6,1.3)}
  else{
    g.translate(-.7,1.1+grin*.6);const m=8.6+grin*1.5
    let s=`M${-m} 8 Q-1 ${13.5+grin*4} ${m} ${7-grin}`
    if(grin>.32){
      const smile=s+`Q3 ${19+grin*3} -4 15 Q-8 14 ${-m} 8Z`
      fill(0,smile);line(0,smile,1.25);fill(12,'M-5 14 Q0 12 4 14 Q0 17 -5 14Z')
    }else line(0,s,1.6)
    for(let a of [-1,1]){
      let x=a*m,y=a<0?8:7-grin
      const fang=`M${x} ${y} l${-a*5.0} 2 l${a*3.4} ${3+grin} Z`
      fill(5,fang);line(0,fang,1.35)
    }
  }
  g.restore();c.putImageData(img,0,0);return c.canvas
}


const poses={}
const series=(name,n,fn)=>{for(let i=0;i<n;i++)poses[name+i]=fn(i)}
series('idle',8,i=>({wave:tau*i/8,lean:[0,.08,.13,.06,0,-.09,-.13,-.08][i],tilt:[0,1,2,1,0,-1,-2,-1][i]}))
series('fly',8,i=>({wave:tau*i/8,lean:-.48+.11*sin(tau*i/8),tilt:-11+2*sin(tau*i/8),jet:1,press:.32}))
series('brake',10,i=>({wave:i*.89,lean:[-.5,-.46,-.33,-.06,.35,.8,1,.65,.24,-.24][i],jet:[1,.94,.69,.47,.18,0,0,0,0,0][i],
  tilt:[-10,-8,-6,-2,3,5,8,5,-4,-2][i],press:[.4,.25,.12,0,.2,.82,1,.5,-.22,0][i],
  wide:+(i>=2&&i<=7),blink:i===8?1:0}))
series('turn',5,i=>({turn:1-i/4,lean:-.16+i*.24,tilt:[-5,-3,0,0,0][i],wave:i,blink:i===4?1:0,down:.25*i}))
series('reply',12,i=>({wave:i*.71,down:[.8,1,1,1,.8,.7,.45,.4,.4,.4,.55,.8][i],
  tilt:[9,11,12,12,9,6,4,3,4,5,7,8][i],wide:+(i===1||i===2),
  blink:[0,0,0,.9,.45,0,0,0,0,0,0,0][i],grin:[0,0,0,0,.32,.62,.84,1,1,1,.8,.4][i]}))
poses.blink={blink:1,wave:1}
let names=Object.keys(poses),frames={},strip=ctx(8*96,Math.ceil(names.length/8)*96)
for(let [i,key] of names.entries()){
  const c=sprite(poses[key]);frames[key]=c;strip.drawImage(c,i%8*96,Math.floor(i/8)*96)
  let l=96,t=96,r=0,b=0,count=0
  let data=c.getContext('2d').getImageData(0,0,96,96).data
  for(let k=0;k<data.length;k+=4)if(data[k+3]){
    if(data[k+3]!=255||!colors.some(col=>col[0]===data[k]&&col[1]===data[k+1]&&col[2]===data[k+2])) throw Error('palette '+key)
    let x=k/4%96,y=Math.floor(k/384);l=min(l,x);t=min(t,y);r=max(r,x);b=max(b,y);count++
  }
  if(l<2||t<2||r>93||b>93||b-t>=72||!count)console.warn(key,l,t,r,b,'size',r-l+1,b-t+1)
}
console.log(names.length+' cels')
emit(strip,'burnil_sheet.png')

function render(c,assets,t,opt={},area=[300,282,560,348]){
  const {round:R,min,max,cos,sin,PI,floor:F}=Math
  const {long=false,version=1,left=false,fx=true,arc=true}=opt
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
  c.translate(-ax,-ay);c.drawImage(assets.bg,0,0)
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
    key=q>=0&&q<1250?'old_curious'+min(5,F(q*.012)):'old_idle'+(q>=1250?F((q-1250)/125):F(t/125))%6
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
  return {x,y,sx,sy,key,pose,flip,look,phase:t<run?'ยืนพัก':t<stop?'วิ่ง':b<420?'เบรก':q< -520?'ตั้งหลัก':q<80?'หันมอง':q<920?'ตอบรับ':q<1250?'ถอยกลับ':'ยืนพัก'}
}

async function build(){
const assets={index:{},bg:await loadImage(file('w1_plate.png'))}
const atlas=ctx(1440,128*17)
let i=0
function add(n,img,x,y,w,h,scale=1){assets.index[n]=[i,w,h,scale];atlas.drawImage(img,x,y,w,h,i%10*144,Math.floor(i/10)*128,w,h);i++}
for(let [nm,list] of Object.entries({
 'player/player':[['idle_cycle','idle',58],['run','run',16]],'player/motion':[['run_stop','stop',8]],'fx/sword':[['skid','skid',10]],'spirits/spirits':[['burnil_idle','old_idle',6],['burnil_curious','old_curious',6]]
})){
 let base=(nm.startsWith('spirits/')?'art/previews/2026-12-19_living_spirits_v4/source/':'public/assets/sprites/')+nm,img=await loadImage(base+'.png'),j=JSON.parse(fs.readFileSync(base+'.json'))
 for(let [prefix,k,n] of list)for(let ix=0;ix<n;ix++){
   const {x,y,w,h}=j.frames[prefix+'_'+('00'+ix).slice(-3)].frame;add(k+ix,img,x,y,w,h,nm==='spirits/spirits'?3:1)
 }
}
for(let k of names)add('fire_'+k,frames[k],0,0,96,96)
assets.atlas=atlas.canvas
const scene=(t,opt)=>{let s=ctx(560,348);render(s,assets,t,opt);return s.canvas}


const ui=fs.readFileSync(path.join(__dirname,'2026-12-19_burnil_review.template.html'),'utf8')
fs.writeFileSync(file('burnil_review.html'),ui.replace('@@RENDER@@',render.toString()).replace('@@INDEX@@',JSON.stringify(assets.index)).replace('@@SEQ@@',JSON.stringify(names)).replace('@@BG@@',fs.readFileSync(file('w1_plate.png')).toString('base64')).replace('@@ATLAS@@',atlas.canvas.toBuffer('image/png').toString('base64')))
const bg='#171923',gold='#ffc187',soft='#c1c2d3',light='#fff3de'
function txt(c,str,x,y,size,col=light,font='Consolas'){c.font='bold '+size+'px "'+font+'"';c.fillStyle=col;c.fillText(str,x,y)}
function base(w,h){let c=ctx(w,h);c.fillStyle=bg;c.fillRect(0,0,w,h);return c}
const board=base(1016,648)
txt(board,'ELEMENTAL SPIRIT   /   LIVING SPIRITS                                    01    BURNIL',24,32,19,gold)
txt(board,'A    MAIN    /    32 × 32',28,77,19,soft);txt(board,'B    NEW    /    96 × 96',530,77,19,gold)
function tile(c,k,x,y,size){
 const [i,w,h]=assets.index[k];c.fillStyle='#282b3c';c.fillRect(x,y,size,size)
 c.drawImage(assets.atlas,i%10*144,F(i/10)*128,w,h,x,y,size,size)
}
function F(x){return Math.floor(x)}
for(let v of [0,1]){
 let x=24+v*496
 tile(board,v?'fire_idle0':'old_idle0',x,96,288)
 tile(board,v?'fire_idle0':'old_idle0',x+318,142,96)
 txt(board,'1×   96 px',x+320,265,16,soft)
 txt(board,'3×',x+10,370,17,soft)
 let stage=scene(3275,{version:v,fx:false})
 board.drawImage(stage,226,69,334,234,x,402,334,234)
 tile(board,v?'fire_brake6':'old_idle1',x+355,402,96)
 tile(board,v?'fire_reply8':'old_curious4',x+355,532,96)
}
emit(board,'burnil_lines.png')
let full=ctx(1280,720);render(full,assets,3275,{},[0,0,1280,720]);emit(full,'burnil_stage.png')
if(process.argv.includes('--gif')){
  const gif=new GifEncoder(1024,348,{repeat:0,quality:6})
  const g=base(1024,348)
  for(let t=0;t<4740;t+=30){
    g.fillStyle=bg;g.fillRect(0,0,1024,348)
    txt(g,'A    MAIN   /   32 × 32',16,28,17,soft)
    txt(g,'B    BURNIL   /   96 × 96',520,28,17,gold)
    const caption=t<885?'IDLE':t<1350?'RUN':t<1770?'BRAKE':t<2170?'REST':t<2770?'LOOK':t<3610?'REPLY':t<3940?'RETURN':'IDLE'
    txt(g,caption,920,28,16,gold)
    for(let version=0;version<2;version++){
      g.save();g.translate(8+version*508,44);render(g,assets,t,{version},[350,310,500,296]);g.restore()
    }
    gif.addFrame(new Uint8Array(g.getImageData(0,0,1024,348).data.buffer),1024,348,{delay:30})
  }
  fs.writeFileSync(file('burnil_compare.gif'),gif.finish())
}
}
build().catch(e=>{console.error(e);process.exitCode=1})
