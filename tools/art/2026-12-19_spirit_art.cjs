// Run from the project root with @napi-rs/canvas on NODE_PATH.
// Keep the W1-1 screenshots under the output directory's source/ folder.
const fs=require('node:fs'),path=require('node:path');
const {createCanvas,loadImage,Path2D,GifEncoder}=require('@napi-rs/canvas');
const root=process.cwd(), out=process.argv[2]||path.join(root,'art/previews/2026-12-19_living_spirits_v4');
const file=n=>path.join(out,'2026-12-19_'+n);
const palette=fs.readFileSync('art/palette/master_palette.hex','utf8').trim().split(/\s+/)
const colors=palette.map(p=>[...Buffer.from(p.slice(1),'hex'),255])
const {sin,cos,PI,round,max,min,abs}=Math, tau=2*PI
function ctx(w,h){let c=createCanvas(w,h).getContext('2d');c.imageSmoothingEnabled=false;return c}
function emit(c,name){fs.writeFileSync(file(name),c.canvas.toBuffer('image/png'))}

const family=['fire','water','wind','earth'],labels=['Burnil','Wata','Valvaliz','Eathy']
const src=n=>path.join(out,'source','2026-12-19_'+n)
fs.mkdirSync(out,{recursive:true})
function pen(){

  // Each cel is rasterized afresh at the final density. Composite hard-edged colour masks.
  const c=ctx(96,96),g=ctx(96,96),img=c.createImageData(96,96),pix=new Uint32Array(img.data.buffer)
  const p=colors.map(([r,g,b])=>r|(g<<8)|(b<<16)|(255<<24))

  function paint(col,shape,w=0){
    g.save();g.resetTransform();g.clearRect(0,0,96,96);g.restore()
    let z=new Path2D(shape);g.fillStyle=g.strokeStyle='white';g.lineWidth=w||1;g.lineJoin='round';g.lineCap='round'
    if(w)g.stroke(z);else g.fill(z);
    const m=g.getImageData(0,0,96,96).data
    for(let i=0,j=3;i<9216;i++,j+=4)if(m[j]>=110)pix[i]=p[col]
  }
  const fill=(col,s)=>paint(col,s), line=(col,s,w=1.7)=>paint(col,s,w)
  function oval(col,x,y,a,b){fill(col,`M${x-a} ${y}a${a} ${b} 0 1 0 ${a*2} 0a${a} ${b} 0 1 0 ${-a*2} 0`)}

  function shape(color,s,stroke=0,w=1.65){fill(color,s);line(stroke,s,w)}
  const dot=(color,x,y,r)=>oval(color,x,y,r,r)
  const turn=(x,y,deg)=>{g.translate(x,y);g.rotate(deg*PI/180);g.translate(-x,-y)}
  const done=()=>{c.putImageData(img,0,0);return c.canvas}
  function stamp(layer,dx,dy){g.save();g.resetTransform();g.clearRect(0,0,96,96);g.restore();g.drawImage(layer,dx,dy);const data=g.getImageData(0,0,96,96).data, raw=new Uint32Array(data.buffer);for(let i=0;i<9216;i++)if(data[i*4+3]>128)pix[i]=raw[i]}
  return {stamp,g,oval,dot,fill,line,shape,turn,done}
}
function water({d=1,tilt=0,press=0,tip=0,lag=0,blink=0,smile=0,down=0,shock=0,glance=0}){
  const {g,oval,dot,fill,line,shape,turn,done}=pen()
  turn(48,54,tilt)
  const t=press
  g.save();g.translate(48,77);g.scale(1+t*.13,1-t*.175);g.translate(-48,-77)
  const body='M14 60C14 43 29 29 47 29C65 29 82 41 82 60Q82 73 72 75Q46 81 23 75Q14 73 14 60Z'
  fill(16,body)
  fill(17,'M15 58Q18 33 45 30Q70 29 80 52L81 61Q80 77 57 76L39 76Q13 75 15 58Z')
  fill(18,'M16 58Q19 33 45 30Q68 29 77 49Q82 66 71 70Q56 76 31 72Q15 70 16 58Z')
  fill(19,'M19 52Q26 33 43 32L53 33Q29 36 25 51Z')
  line(15,body,2.2)
  // Joined crest bends independently, the detached drop follows several poses later.
  g.save();g.translate(43,32);g.rotate(tip*.42);g.scale(1+.09*lag,.86+.08*lag)
  shape(18,'M-5 0Q-15 -10 -3 -12Q9 -13 12 -4L12 -1',15,2)
  fill(18,'M-5 -4L9 -4L13 4L-6 5Z')
  line(19,'M-6 -7Q-5 -10 -1 -10',2.4);g.restore()
  g.save();g.translate(49+4.5*d,54+3*down)
  for(let a of [-1,1]){
    g.save();g.translate(12*a,0);g.scale(1-a*d*.09,1)
    oval(34,a*5,7,5.1+smile,2.65)
    line(33,'M'+(a*5-2)+' 6l1.2 2m1 -2l1.2 2',.9)
    if(blink>.7){line(15,'M-5 0 Q0 -7 5 0',2.35)}
    else{
      g.translate(.9*d,-2);g.scale(1+shock*.08,1+.14*shock-blink)
      oval(0,0,0,5.4,8.25)
      oval(16,.2,1,4.25,6.4);oval(0,.35*d+glance,-1,3.95,5.25)
      fill(17,'M-3 3Q0 5 3 3Q0 9 -3 3Z')
      oval(5,-1.25+glance,-4.25,2.2,2.45);dot(19,2.2+glance,-.5,1.15);dot(19,-1.5,4.3,1.2)
    }
    g.restore()
  }
  if(shock>.55){oval(15,0,8,2.6,3.3);oval(33,0,9,1.4,1.3)}
  else{
    if(smile>.42){shape(32,'M-4 7Q0 9 4 7Q4 15 0 15Q-4 15 -4 7Z',15,1.2);fill(34,'M-2 12Q0 10 2 12Q1 15 -2 13Z')}
    line(15,'M-7 6Q-6 12 0 7Q6 12 7 6',1.8)
  }
  g.restore()
  oval(5,25,45,2.2,3.5);dot(19,21.5,51,1.5)
  line(19,'M73 43Q77 48 77 53',1.55);dot(5,76,58,1.5)
  g.restore()
  const cy=max(12,14-lag*3.7+4*press)+max(0,tilt)*.39
  g.save();g.translate(30+tip*6,cy);g.rotate(-.32+tip*.3)
  const r=4.8+lag*.4
  oval(15,0,0,r+1,4.65);oval(17,0,0,r-.65,3.15);oval(18,0,-.7,r-1,2.3);oval(5,-1.2,-1,1.4,1);g.restore()
  return done()
}

const {PNG}=require('pngjs')
const olddir='art/previews/2026-12-19_living_spirits_v4/source/spirits/hd/spirits'
const oldImage=PNG.sync.read(fs.readFileSync(olddir+'.png')),oldMap=JSON.parse(fs.readFileSync(olddir+'.json')).frames
function oldColor(name,x,y){
 const f=oldMap['valvaliz_'+name].frame,j=4*((y+f.y)*oldImage.width+x+f.x)
 if(!oldImage.data[j+3])return -1
 return palette.indexOf('#'+oldImage.data.subarray(j,j+3).toString('hex'))
}

// Reuse the shipped head as a rigid, centred layer. Keep the original eyes, bangs,
// cheeks and outline. New gestures are separate from this layer.
const heads={}
for(const [n,name] of ['idle_000','idle_001','idle_002'].entries()){
 const layer=ctx(64,64),im=layer.createImageData(64,64)
 const cuts=[
   [[13,50],[14,48],[15,48],[16,47],[17,47],[17,46],[18,45],[21,43],[23,40],[26,37]],
   [[14,50],[15,50],[16,49],[17,48],[18,48],[18,47],[18,47],[19,46],[21,43],[25,39],[26,38]],
   [[15,49],[15,49],[15,49],[16,49],[17,48],[17,48],[18,47],[20,45],[21,43],[24,39],[27,38]]
 ][n]
 const start=[33,31,30][n]
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
   const iy=y,ix=x
   if(iy>=start){
      let range=cuts[iy-start]
      if(!range||ix<range[0]||ix>range[1])continue
   }
   const col=oldColor(name,ix,iy)
   if(col>=0)im.data.set(colors[col],(64*y+x)*4)
 }
 layer.putImageData(im,0,0)
 const physical=ctx(96,96);physical.drawImage(layer.canvas,0,0,96,96);heads[n]=physical.canvas
}

function wind({d=1,tilt=0,flap=0,hair=0,blink=0,smile=0,down=0,wave=0,lift=0,shock=0,shy=0}){
 const {stamp,g,oval,dot,fill,line,shape,turn,done}=pen()
 // Small, pillowy wing pairs behind the locks.
 turn(48,48,tilt*.54)
 for(const a of [-1,1]){
   g.save();g.translate(48+19*a,63);g.scale(a*(.89-.06*lift),1)
   g.rotate(-flap*.37+.07)
   shape(19,'M0 -1C6 -9 20 -18 23 -12Q25 -6 16 -1C25 -4 23 5 13 8Q14 14 4 10L-2 6Z',0,1.9)
   fill(18,'M0 1L11 -5L7 1L17 0L10 5L13 6L6 9L0 6Z')
   fill(5,'M5 0Q10 -8 20 -11Q19 -6 5 0M8 5L19 1Q17 5 8 5')
   line(15,'M13 -2L16 -1',1.45);g.restore()
 }
 // Two curling clumps on either side of the blue dress.
 g.save();g.translate(48,49);g.transform(1,0,hair*.26,1,0,0);g.translate(-48,-49)
 shape(28,'M22 34H74C67 56 83 65 77 76Q75 81 69 82L70 77Q66 83 59 81L36 82Q30 83 26 78Q26 81 27 83C10 78 24 56 22 34Z',0,2.2)
 for(let a of [-1,1]){
   g.save();g.translate(48,0);g.scale(a,1)
   fill(29,'M12 48L23 46Q22 56 28 67Q31 76 23 80L24 74L18 79Q10 72 12 48')
   fill(30,'M17 50L22 52C23 61 32 72 24 77Q27 71 19 65L16 74Q13 64 17 50')
   line(28,'M21 66Q25 71 21 76',1.5);g.restore()
 }g.restore()
 // Little feet, held close together.
 for(const a of [-1,1]){
   g.save();g.translate(48+4.1*a,79);g.rotate(-.19*hair-.05*a-.52*shock*a+(a>0?lift*.36:0))
   shape(9,'M-3.7 -3L3.7 -3V7Q3 11 0 11Q-4 11 -3.7 7Z',0,1.65)
   fill(1,'M-3 5H3V8Q0 12 -3 8Z');line(5,'M-2 5H2',1.3);g.restore()
 }
 g.save();g.translate(48,59);g.rotate(-hair*.14)
 shape(17,'M-8 0L8 0Q9 11 13 19Q1 24 -13 19Q-10 12 -8 0Z',0,1.95)
 fill(18,'M-7 2L6 2L10 18Q1 21 -10 18Z');line(19,'M-8 17Q-5 18 -2 18',1.7);g.restore()

 const h=blink>.67?2:smile>.48?1:0
 g.save();g.translate(0,round(down*1.7)+h)
 turn(48,45,shy*4.3*d-1.3*lift)
 stamp(heads[h],0,0)
 // The outside of each brow sits just below its inner end.
 if(h===0){
   line(6,'M32 38.8Q36 36.7 40.5 36.2M56.5 36.2Q60.3 36.7 63 38.8',1.35)
 }else if(h===1){
   line(6,'M33 37Q36 35.2 41 34.5M56 34.4Q60 34.8 63 37',1.4)
 }else{
   line(6,'M32 39L39 36.8M56 37L63 39',1.5)
 }
 g.restore()
 // Palm stays at cheek height, elbow tucked in.
 for(let a of [-1,1]){
  g.save();g.translate(48+8*a,65);g.scale(a,1)
  const fold=a<0?min(1,shy*.8+lift*.95):shy*.66
  const u=a>0?lift:0,x=5+12*u-12*fold+7*shock,y=9-12*u-6*fold-10*shock
  let s='M1 0 Q'+(7+4*u+2*shock)+' '+(9-3*u-6*shock)+' '+x+' '+y
  line(0,s,8.5);line(9,s,5.1)
  g.translate(x,y);g.rotate(wave*.48)
  if(u>.46){
    shape(9,'M-3 2L-5 -2Q-6 -5 -3 -4L-2 -3L-2 -7Q0 -10 3 -8Q6 -6 4 0Q4 4 0 4Z',0,1.65)
    line(8,'M-1 -1L1 -2',1.15)
  }else{dot(0,0,0,4.05);dot(9,0,0,2.6)}
  g.restore()
 }
 return done()
}


function earth({d=1,tilt=0,orbit=0,slots,blink=0,smile=0,down=0,nod=0,glance=0}){
 const {g,oval,dot,fill,line,shape,turn,done}=pen()
 function stone(i){
   const a=PI/4+i*PI/2+ (slots?slots[i]:orbit)
   const x=round(48+(37.5+3.7*sin(2*a)**2)*cos(a)),y=round(48+(37+4*sin(2*a)**2)*sin(a))
   g.save();g.translate(x,y)
   shape(2,'M-7 -2L-4 -6L2 -7L6 -4L7 1L4 6L-2 7L-7 3Z',0,1.8)
   fill(1,'M-6 2L0 3L5 0L5 -3L6 1L3 5L-2 6Z')
   fill(3,'M-6 -1L-3 -5L2 -6L4 -4L2 0L-2 3L-6 1Z')
   fill(4,'M-5 -2L-3 -5L1 -5L1 -2L-2 0L-4 0Z');line(5,'M-3 -3L-1 -4',1.6)
   g.restore()
 }
 for(let i of [2,3])stone(i)
 g.save()
 // A broad, rounded face with a slight taper only at the chin.
 const face='M13 49C13 29 28 16 48 16C69 16 83 30 83 49C83 68 67 81 48 81C28 81 13 68 13 49Z'
 fill(8,face)
 fill(9,'M15 47C16 29 33 18 49 18Q78 19 81 46Q81 75 50 78C31 78 15 66 15 47Z')
 line(0,face,2.25)
 // Face stays level. Only the brow and a corner of the closed mouth respond.
 g.save();g.translate(48+d*2,55)
 for(const a of [-1,1]){
   g.save();g.translate(a*13,1);g.scale(a,1)
   oval(34,5.25,9.4,4.25,1.95)
   line(8,'M2 10l2 -3M6 11l2 -3',1.25)
   if(blink>.6)line(0,'M-5 2Q-1 3 5 2',2)
   else{
    fill(5,'M-6 -4L6 -6Q7 7 0 7Q-6 6 -6 -4Z')
    g.save();g.translate(.65*a*d,0)
    fill(0,'M-5 -4L5 -6V2Q5 8 0 8Q-5 8 -5 2Z')
    fill(6,'M-4 -3L4 -4V2Q4 6 0 6Q-4 6 -4 2Z')
    fill(7,'M-3 2Q0 4 3 2Q2 6 0 6Q-3 5 -3 2Z')
    oval(5,-1.6*a,-1.2,1.75,2.25)
    g.restore()
   }
   const brow=nod*1.5+a*.3*smile
   line(0,'M-8 '+(-3.5-brow)+' Q-2 -5 8 '+(-7.4+.8*smile),2.35)
   g.restore()
 }
 if(smile<.18){
   shape(12,'M0 10.4L4.2 17H-4.2Z',0,1.65)
   line(13,'M-1 15.2H1',1.15)
 }else line(6,'M-3.1 13.2Q.4 13.3 2 13.1L3.6 '+(13-smile*1.5),1.85)
 g.restore()
 // Cocoa cap, narrow white band and square buckle.
 shape(6,'M14 41C19 20 35 15 48 15C66 15 79 26 82 40Q52 48 14 41Z',0,2)
 fill(7,'M17 36C24 13 62 10 76 33Q54 39 17 36Z')
 fill(8,'M24 31Q26 24 37 22L38 25L32 27L30 31Z')
 line(9,'M27 29L30 26L34 25',2.55);dot(9,40,24,1.25)
 shape(4,'M15 32Q43 40 81 32L83 41Q50 50 13 41Z',0,1.95)
 fill(5,'M16 34Q49 42 80 34L81 39Q51 46 15 39Z')
 g.translate(48+2*d,40)
 shape(5,'M-8.4 -6H8.4V6H-8.4Z',0,2)
 fill(4,'M-7 3L7 4L7 5L-7 5Z')
 g.restore()
 for(let i of [0,1])stone(i)
 return done()
}


const recipes={water,wind,earth},frames={},keys={}
function make(name){
 const list={}
 function track(prefix,n,recipe){for(let i=0;i<n;i++)list[prefix+i]=recipe(i,i/n*tau)}
 const k=(a,i)=>a[i]
 if(name==='water'){
  track('idle',12,(i,s)=>({press:.16*sin(s),tip:.21*cos(s),lag:sin(s-1.15)*.61}))
  track('fly',8,(i,s)=>({tilt:-5,press:.32+.08*sin(s),tip:-.96+.15*cos(s),lag:.5*sin(s)}))
  track('brake',12,i=>({
    press:k([.35,.64,1,.74,.26,-.28,-.35,-.1,.27,.36,.19,0],i),
    tilt:k([-5,-2,1,4,6,7,6,4,1,-1,-2,0],i),
    tip:k([-.88,-.57,-.31,.28,.78,1,.83,.57,.25,-.19,-.3,-.1],i),
    lag:k([.12,.63,.65,-.42,-1,-.27,.68,1,.93,.35,-.34,-.21],i),blink:i===2||i===3?1:0,shock:i>3&&i<8?1:0
  }))
  track('turn',7,i=>({d:1-i/6,tilt:-6+i,tip:(i-6)*.13,lag:sin(PI*i/6),press:.2*cos(i*.8)}))
  track('reply',16,(i,s)=>({tilt:3+6*sin(i*PI/15),tip:.57*sin(s-.82),lag:.65*sin(s*2-.34),press:.18*sin(s*2),down:1,smile:i>3&&i<14?1:0,blink:i>=8&&i<=10?1:0}))
  list.blink={blink:1}
 }
 if(name==='wind'){
  track('idle',12,(i,s)=>({flap:.68*sin(s),hair:.29*sin(s-1),tilt:2*cos(s)}))
  track('fly',8,(i,s)=>({flap:.77*sin(2*s),hair:-.94+.14*cos(s),tilt:7}))
  track('brake',12,i=>({
    tilt:k([7,10,13,14,11,6,1,-4,-6,-4,-1,1],i),
    hair:k([-.9,-.78,-.55,-.22,.26,.77,1,.8,.45,0,-.24,-.2],i),
    flap:k([-.6,-.94,.23,.94,-.7,-.95,-.27,.52,1,.73,.15,-.32],i),
    shock:k([0,.38,.87,1,1,.7,.6,.41,.17,0,0,0],i),blink:i===7?1:0}))
  track('turn',7,i=>({d:1-i/6,tilt:6-i,hair:-.13*(6-i),flap:.67*cos(i*1.2),down:i/8}))
  track('reply',16,(i,s)=>({
    tilt:k([4,5,7,8,6,4,2,-2,-4,-5,-4,-3,-2,-1,1,2],i),
    flap:.43*sin(s*1.6),hair:.54*cos(s-.9),shy:k([.33,.63,.9,1,1,.84,.3,.16,.16,.16,.16,.16,.19,.26,.45,.62],i),
    smile:i>=5&&i<=14?1:0,blink:i===4?1:0,down:i<6?1:.55,
    lift:k([0,0,0,0,.06,.31,.72,1,1,1,1,1,.86,.57,.23,0],i),
    wave:k([0,0,0,0,0,0,-.25,-.67,-.34,.45,1,.41,-.35,-.58,0,0],i)}))
  list.blink={blink:1}
 }
 if(name==='earth'){
  track('idle',12,i=>({orbit:i*PI/24}))
  track('fly',8,i=>({tilt:-2,d:1,orbit:i*PI/16}))
  track('brake',12,i=>{
    const settle=[7,9,7,11].map(n=>sin(min(1,i/n)*PI/2)*PI/2)
    return {slots:settle,glance:i>=5&&i<10?1.58:0,tilt:i<4?i-2:0,blink:0}
  })
  track('turn',7,i=>({d:1-i/6,orbit:sin(i*PI/6)*.14}))
  track('reply',16,(i,s)=>({down:.75,orbit:.08*sin(s),glance:i<3?.9:0,
   nod:k([0,0,0,0,0,.14,.48,.83,1,1,.7,.36,.04,-.12,-.05,0],i),
   smile:k([0,0,0,0,0,.2,.4,.7,1,1,1,.95,.88,.7,.4,.1],i),blink:0}))
  list.blink={blink:1}
 }
 return list
}
function check(name,group){
 const list=Object.keys(group)
 keys[name]=list
 const sheet=ctx(8*96,Math.ceil(list.length/8)*96)
 let mx=0,my=0,small=10000,big=0,margin=100
 for(const [ix,k] of list.entries()){
   const c=group[k];frames[name+'_'+k]=c
   sheet.drawImage(c,ix%8*96,Math.floor(ix/8)*96)
   let l=96,t=96,r=0,b=0,count=0
   const data=c.getContext('2d').getImageData(0,0,96,96).data
   for(let j=0;j<data.length;j+=4)if(data[j+3]){
     if(data[j+3]!==255||!colors.some(col=>col[0]===data[j]&&col[1]===data[j+1]&&col[2]===data[j+2]))throw Error('palette '+name+' '+k)
     const x=j/4%96,y=Math.floor(j/384)
     l=min(l,x);t=min(t,y);r=max(r,x);b=max(b,y);count++
   }
   margin=min(margin,l,t,95-r,95-b)
   mx=max(mx,r-l+1);my=max(my,b-t+1);small=min(small,count);big=max(big,count)
   if(l<2||t<2||r>93||b>93||!count||name==='water'&&b-t>=72)throw Error(name+' '+k+' violates silhouette limits')
 }
 console.log({name,frames:list.length,mx,my,margin,small,big})
 if(name!=='fire')emit(sheet,labels[family.indexOf(name)].toLowerCase()+'_sheet.png')
}
for(const [name,fn] of Object.entries(recipes)){
 let poses=make(name),group={}
 for(const [key,p] of Object.entries(poses))group[key]=fn(p)
 check(name,group)
}


module.exports={ctx,emit,src,file,fs,path,loadImage,check,frames,keys,family,labels,out,root,GifEncoder}
