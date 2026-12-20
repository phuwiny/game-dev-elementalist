// Run from repo root with @napi-rs/canvas and pngjs on NODE_PATH.
// Two authored joint tracks. The far side follows twelve cels later. Right-facing, pivot (64,128).
const fs=require('node:fs'),path=require('node:path')
const {createCanvas,Path2D,GifEncoder}=require('@napi-rs/canvas')
const {PNG}=require('pngjs')
const root=process.argv[2]||'art/previews/2026-12-19_aclaire_gait'
const prefix='2026-12-19_',file=name=>path.join(root,prefix+name)
const png=file=>PNG.sync.read(fs.readFileSync(file))
const colors=fs.readFileSync('art/palette/2026-10-24_aclaire_v4_palette.hex','utf8').trim().split(/\s+/).map(c=>[...Buffer.from(c.slice(1),'hex'),255])
const cache=new Map()
const {PI,sin,cos,sqrt,atan2,round,floor,max,min}=Math,rad=PI/180
function nearest(r,g,b){
 const k=r*65536+g*256+b
 if(cache.has(k))return cache.get(k)
 let best=Infinity,color
 for(const c of colors){
  const d=(c[0]-r)**2+(c[1]-g)**2+(c[2]-b)**2
  if(d<best){best=d;color=c}
 }
 cache.set(k,color);return color
}
function ctx(w,h){let c=createCanvas(w,h).getContext('2d');c.imageSmoothingEnabled=false;return c}
function save(c,f){fs.writeFileSync(file(f+'.png'),c.canvas.toBuffer('image/png'))}
function readFrame(p){
 const c=ctx(p.width,p.height),d=c.createImageData(p.width,p.height)
 d.data.set(p.data);c.putImageData(d,0,0);return c.canvas
}
const ink='#0a090f',deep='#201f1e',steel='#434345',white='#ffffff',light='#fee5ca',gold='#fdb73e'
// Render both 24-pose right-facing tracks, shared bottom centre (64,128).
// Source of truth for rates is world distance per second; poses run independently of display refresh.
const stride = {
  run:{speed:135, seconds:5/9, hip:[81,83,84.5,85,84.5,83,81,80,79,78.5,79,80],
    roll:[-7,0,0,0,4,15,33,49,65,77,86,91,92,90,85,76,61,47,32,19,7,-3,-9,-11],
    swing:[[30,107],[29,102],[29,98],[30,95],[32,93],[35,93],[39,94],[44,97],[49,100],[54,103],[59,105],[65,107],[71,108],[77,109],[82,110],[85,112],[86,115]]},
  walk:{speed:48,seconds:.8,hip:[80.7,81.6,82,81.5,80.7,79.9,79.1,78.9,79.2,79.6,79.9,80.1],
    roll:[-15,-7,0,0,0,0,0,0,0,4,12,23,36,49,53,50,41,29,16,4,-5,-12,-17,-18],
    swing:[[36,108],[40,107],[46,107],[53,109],[61,111],[69,113],[77,115],[83,116],[87,116.5],[87,117]]}
}
const source=readFrame(png('art/frames/motion/run_stop_001.png'))
// The nose, ears, eyes and tie are registered in the same V4 sprite coordinates.
function part(path){
 const c=ctx(128,128);c.clip(new Path2D(path));c.drawImage(source,0,0);return c.canvas
}
const tail=part('M20 3H71V20L65 30L59 37H45L41 54H20Z')
const face=part('M60 34L63 26L69 21L78 17H104V54H92L85 59L77 59L75 61L70 59L68 56L63 52L60 46Z')
function frame(i,mode){
 const g=ctx(384,384);g.scale(3,3)
 const fill=(col,d)=>{g.fillStyle=col;g.fill(new Path2D(d))}
 const line=(col,d,w=1.25)=>{g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.stroke(new Path2D(d))}
 const shape=(col,d,w=1.5)=>{fill(col,d);line(ink,d,w)}
 const oval=(col,x,y,rx,ry,w=0)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,2*PI);g.fillStyle=col;g.fill();if(w){g.strokeStyle=ink;g.lineWidth=w;g.stroke()}}
 const joint=(x,y,angle,fn)=>{g.save();g.translate(x,y);g.rotate(angle);fn();g.restore()}
 const walking=mode==='walk',s=stride[mode],cycle=i*PI/12,step=2*cycle
 const hip=s.hip[i%12],hx=63,body=hip-83,twist=cos(cycle+.38)
 const lean=walking?.055:.20
 // The hips absorb the landing. The head rides at a smaller amplitude and the ponytail trails.
 const headY=round(body*.55+sin(step-.95)*.32+(walking?-1:0))
 const headX=(walking?-9:-5)+0
 const shoulderX=hx+lean*21-3.2*twist,shoulderY=62+body*.86
 function leg(j,near){
   const a=s.roll[j]*rad,px=hx+(near?-.6:.6)+cos(j*PI/12)*1.5,py=hip
   let ax,ay
   // Hold the heel during landing, the toe while pushing off. Contact follows the scene's scroll.
   const travel=j*s.speed*s.seconds*3/24
   if(j<24-s.swing.length){
     const pivot=a<0?-6:15
     ax=(walking?86.5:82.5)-travel+pivot*(1-cos(a))+8*sin(a)
     ay=127.4-max(-6*sin(a)+8*cos(a),12.5*sin(a)+8*cos(a),15.5*sin(a)+7.3*cos(a))
   }else [ax,ay]=s.swing[j-24+s.swing.length]
   const dx=ax-px,dy=ay-py,dist=Math.hypot(dx,dy),bend=sqrt(max(.7,22**2-dist**2/4))
   const kx=(px+ax)/2+dy*bend/dist,ky=(py+ay)/2-dx*bend/dist
   if(near&&process.argv.includes('--metrics')) console.log(mode,i,...[px,py,kx,ky,ax,ay,dist].map(n=>n.toFixed(1)))
   const sock=near?'#434345':'#2b2a2a',rim=near?white:'#c8c6cb'
   // Thigh, knee, calf and turned boot are separate rigid segments.
   joint(px,py,atan2(py-ky,kx-px)*-1-PI/2,()=>{
     shape(sock,'M-6 -1L-6.8 11L-6 22Q0 29 6.3 22L7 8L6 -1Z')
     fill(near?'#323031':'#201f1e','M2 10L6 9L5.6 22Q3 25 .3 25L2 22Z')
     if(near)line('#655e62','M-4 14L-4 20',1.3)
     shape(near?'#fec9ad':'#d49255','M-6 2L-6.8 13Q0 15 6.8 13L7 1Z',1.1)
     fill(near?light:'#f1c1a7','M-5.8 8L-6 12.6L2 13.4L3 9Z')
     shape(near?'#de993f':'#ad7236','M-7 -4Q-9 1 -8 8Q1 11 8 8L7 -4Z')
     fill(near?'#f4a93b':'#bd7b2d','M-6 -2Q-8 0 -7 6L-2 6L-5 4L1 4L-1 0L-4 2Z')
     line(near?'#ad7236':'#825520','M5 -1L3 2L5 4',1.2)
     shape(near?'#e59638':'#a36625','M-8.6 5.5Q-3 7 8 5.3L8.4 9Q0 11 -8.4 9Z',1.2)
     line('#fdb73e','M-7 6.8L-2 7.4',1)
   })
   joint(kx,ky,atan2(ay-ky,ax-kx)-PI/2,()=>{
     oval(sock,0,.2,5.6,5.6)
     shape(near?'#2c2b2b':'#1a1918','M-6 4L-6.3 10L-5.3 22L5.3 22L6.4 9L6 3Z')
     fill(near?'#3e3d3e':'#272626','M-5 6H-2L-1.5 18L-4 19Z')
     line(ink,'M4 8L3 16',1.25)
     shape(rim,'M-7 1.2Q0 3 7 1L6.5 7Q0 9 -6.6 6.7Z')
     fill(near?'#c8c6cb':'#868487','M2 2.8L6 2.1L5.6 6.5L2 7Z')
   })
   joint(ax,ay,a,()=>{
     shape(near?'#272626':'#191718','M-5.5 -5Q-6 -2 -6 4L-5 6H15Q16 0 10 -1L5 -3L3 -5',1.45)
     fill(near?'#424042':'#2b2a2a','M-4 -4L2 -4L7 0L11 0L14 3L3 3Z')
     if(near)line('#666466','M7 0L11 1',1.2)
     line(ink,'M-4 -2L.5 1M2 -2L5 -3',1)
     shape(rim,'M-6 4L15.6 3.7L15.5 7.3L12.5 8L-6 8Z',1.2)
     line(near?'#b0b3b7':'#868487','M-4 6H1',1)
   })
 }
 function arm(j,near){
   const t=j*PI/12
   // Shoulders lead wrists. Keep the elbow bent and the trailing hand beside the belt.
   const a=(walking?-7-30*cos(t+.09):-17-49*cos(t+.19))*rad
   const bend=walking?22-13*cos(t-.33):80-22*cos(t-.15)
   const b=(90-bend)*rad-a+.085*sin(t-.6)
   const x=near?shoulderX:shoulderX+5+twist*5,y=shoulderY+(near?0:1)
   const ex=x+15.6*sin(a),ey=y+15.6*cos(a),fx=ex+15.7*cos(b),fy=ey+15.7*sin(b)
   const skin=near?'#ffe9cc':'#fec9ad',shadow=near?'#fd916e':'#c17963'
   const path='M'+x+' '+y+'L'+ex+' '+ey+'L'+fx+' '+fy
   line(ink,path,10.1);line(shadow,path,7.35);g.save();g.translate(0,-.9);line(skin,path,5.85);g.restore()
   joint(fx,fy,b,()=>{
     shape(skin,'M-3 -3L0 -4.7L4 -4L5.3 -1L5 1L3.3 4L-.5 4.6L-3.8 3Z',1.35)
     line(shadow,'M.4 -3L2.4 -.6L.7 1M4 2L2.4 1.4',1.05)
     shape('#de993f','M-7 -4.2Q-5 -5 -2.6 -4.6L-2.8 4.2Q-5 5 -7 4Z',1.15)
     fill('#feea53','M-6 -3H-3.4V1H-6Z');line('#ffffcf','M-5 -2L-4 -2',1)
   })
 }
 // Rigid scabbard and hilt share a single local axis.
 function sword(){
   joint(walking?48:50,54+body*.8,lean+.055+sin(step-.4)*.023,()=>{
     shape('#262424','M-5 0H5L5 30Q5 39 -2 42Q-5.6 40 -5.4 30Z')
     fill('#3e3c3e','M-4 3H-1L-1 35L-3 38Z')
     line('#666466','M-4 6L-4 23',1)
     shape('#d8bb5b','M-2.6 0L-2.6 -16H2.6V0Z')
     for(let k=1;k<5;k++)line('#825520','M-2 '+(-3*k+1)+'l4 -2',1.1)
     shape(gold,'M-8 1Q-7 -3 7 -2L8 1Z')
     line('#ffffcf','M-5 -.5L1 -.9',1.2)
     oval('#e0494b',0,-16,4.6,4.6,1.5);oval(white,-1.3,-17,1.4,1.15)
   })
 }
 function torso(){
   joint(63,hip-6,lean+.035*twist,()=>{
     shape('#cc5ca3','M-9 1L-9 -15Q-8 -22 1 -22L6 -25L10 -17Q15 -13 11 -7L10 -1Z')
     fill('#fe7b9e','M-7 -16L0 -20L8 -16L6 -2L-5 -2Z')
     shape('#b0b3b7','M2 -16L9 -17L14 -12L12 -6L7 -4L1 -7Z')
     fill('#eae7ea','M3 -15L9 -16L12 -11L9 -9L2 -10Z')
     line(white,'M5 -14L8 -14',1.5)
     line(ink,'M-8 -4L10 -12',5);line('#333132','M-8 -4L10 -12',2.5)
     line('#dfdce0','M5 -12L8 -9L6 -7',1)
     shape('#c78732','M-9 -1L9 -2L10 6Q6 12 -5 11Q-12 9 -9 -1Z')
     fill('#de993f','M-6 0L4 0L6 6L2 9L-6 7Z')
     shape('#825520','M-10 -4L10 -4V.7L-10 1Z',1.4)
     line('#d49255','M-7 -2.4L3 -2.4',1)
     shape('#dfdce0','M4 -4H10V1H4Z',1)
     line('#40251d','M6 -2H9',1.5)
   })
 }
 function pony(){
   // The ponytail is hinged at the tie, with the root always beneath the forehead layer.
   const swing=(walking?-.06:.11)+(walking?.082:.155)*sin(step-2.42)
   joint(65+headX,28+headY,swing,()=>g.drawImage(tail,-65,-28))
 }
 pony();sword()
 arm((i+12)%24,false);leg((i+12)%24,false)
 torso();leg(i,true);arm(i,true)
 g.save();g.translate(headX,headY);g.drawImage(face,0,0)
 function pixels(col,points){g.fillStyle=col;for(const [x,y,w=1,h=1] of points)g.fillRect(x,y,w,h)}
 // A steady gaze. The upper lid is relaxed, the mouth closed with one softly raised corner.
 pixels('#11224f',[[79,46],[80,47],[87,47],[87,48]])
 pixels('#ffffff',[[79,47],[86,47]])
 pixels('#fee3c8',[[81,47],[80,54,6],[80,55,5],[81,56,3]])
 pixels('#8d4549',[[81,55,3]])
 pixels('#c17963',[[84,54]])
 pixels('#fec9ad',[[76,51,2],[76,52,3]])
 g.restore()
 const d=g.getImageData(0,0,384,384).data,c=ctx(128,128),q=c.createImageData(128,128)
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
   let r=0,v=0,b=0,a=0
   for(let k=0;k<9;k++){
     const j=4*((y*3+floor(k/3))*384+3*x+k%3),z=d[j+3]*(k===4?3:1)
     r+=z*d[j];v+=z*d[j+1];b+=z*d[j+2];a+=z
   }
   if(a<1300)continue
   q.data.set(nearest(round(r/a),round(v/a),round(b/a)),(y*128+x)*4)
 }
 c.putImageData(q,0,0)
 return c.canvas
}
const tracks={}
for(const mode of ['run','walk']){
 const frames=tracks[mode]=Array.from({length:24},(_,i)=>frame(i,mode))
 const board=ctx(1536,1024)
 const strip=ctx(3072,128)
 for(let [i,p] of frames.entries()){
   let x=i%6*256,y=floor(i/6)*256
   board.fillStyle='#403d54';board.fillRect(x,y,256,256)
   board.fillStyle='#8b8197';board.fillRect(x,y+254,256,2)
   board.drawImage(p,x,y,256,256)
   board.fillStyle='#ffeece';board.font='14px Consolas';board.fillText(String(i),x+10,y+24)
   strip.drawImage(p,128*i,0)
 }
 save(board,mode+'_grid');save(strip,mode+'_strip')
}

const assert=require('node:assert/strict')
const allowed=new Set(colors.map(c=>c.join(',')))
for(const [mode,frames] of Object.entries(tracks)){
 const spec=stride[mode],dir=path.join(root,mode)
 fs.mkdirSync(dir,{recursive:true})
 const gif=new GifEncoder(352,300,{repeat:0,quality:4})
 let footholds=0
 for(const [i,p] of frames.entries()){
  const bytes=p.toBuffer('image/png')
  const {width,height,data}=PNG.sync.read(bytes)
  assert.equal(width,128);assert.equal(height,128)
  const palette=new Set()
  for(let k=0;k<data.length;k+=4){
   if(!data[k+3])continue
   palette.add(data.subarray(k,k+4).join(','))
   const x=k/4%128,y=floor(k/512)
   assert(x>0&&x<127&&y>0,mode+' frame '+i+' touches image edge at '+x+','+y)
  }
  assert(palette.size>30)
  for(const c of palette)assert(allowed.has(c),c)
  let down=false
  for(let k=data.length-509;k<data.length;k+=4)if(data[k])down=true
  assert.equal(down,mode==='walk'||i%12<7)
  if(down)footholds++
  fs.writeFileSync(path.join(dir,mode+'_'+String(i).padStart(3,'0')+'.png'),bytes)
  const c=ctx(352,300),stepSize=mode==='walk'?46:45
  c.fillStyle='#262c40';c.fillRect(0,0,352,300)
  c.fillStyle='#38405a';c.fillRect(0,272,352,28)
  c.fillStyle='#8188a0';c.fillRect(0,272,352,2)
  c.fillStyle='#59617a'
  for(let x=-round(6*i*spec.speed*spec.seconds/24)%stepSize;x<352;x+=stepSize)c.fillRect(x,274,3,9)
  c.fillStyle='#181d30';c.beginPath();c.ellipse(176,272,mode==='walk'?58:58-9*sin(i*PI/12)**2,5,0,0,PI*2);c.fill()
  c.drawImage(p,48,16,256,256)
  const time=n=>round(n*spec.seconds*100/24)*10
  gif.addFrame(new Uint8Array(c.getImageData(0,0,352,300).data.buffer),352,300,{delay:time(i+1)-time(i)})
 }
 fs.writeFileSync(file(mode+'.gif'),gif.finish())
 console.log(mode,frames.length,'frames;',footholds,'with ground contact')
}

const html=fs.readFileSync(path.join(root,'source',prefix+'gait.template.html'),'utf8')
const url=p=>'data:image/png;base64,'+fs.readFileSync(p).toString('base64')
fs.writeFileSync(file('aclaire_gait.html'), html.replace('@@RUN@@',url(file('run_strip.png'))).replace('@@WALK@@',url(file('walk_strip.png'))).replace('@@OLD@@',url('art/previews/2026-12-19_aclaire_run_redraw/2026-12-19_run_strip.png')).replace('@@BG@@',url('art/previews/2026-12-19_living_spirits_v4/source/2026-12-19_w1_wind.png')))
