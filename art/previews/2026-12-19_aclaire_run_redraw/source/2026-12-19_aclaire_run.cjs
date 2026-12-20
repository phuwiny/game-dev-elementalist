// Run from repo root with @napi-rs/canvas and pngjs on NODE_PATH.
// One authored joint track; the far side follows eight cels later. Right-facing, pivot (64,128).
const fs=require('node:fs'),path=require('node:path')
const {createCanvas,Path2D,GifEncoder}=require('@napi-rs/canvas')
const {PNG}=require('pngjs')
const root=process.argv[2]||'art/previews/2026-12-19_aclaire_run_redraw'
const prefix='2026-12-19_',file=name=>path.join(root,prefix+name)
const png=file=>PNG.sync.read(fs.readFileSync(file))
const keys=png(path.join(root,'source',prefix+'aclaire_keys.png'))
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
// Normalize the smiling head key exactly once. No scale or face changes in the cycle.
function face(){
 const c=ctx(180,164)
 c.clip(new Path2D('M0 89L6 55L25 25L52 8L84 0H180V140H125L120 164H77L68 153L50 159L41 143L28 133L20 110Z'))
 c.drawImage(readFrame(keys),-420,-70)
 return c.canvas
}
const head=face()
const ink='#0a090f',deep='#201f1e',steel='#434345',white='#ffffff',light='#fee5ca',gold='#fdb73e'
const phase=[83,86,87,85,82,80,79,80]
const ankle=[85,71,57,42,32,27,26,28,32,38,44,50,58,69,82,89]
const sole=[128,128,128,128,126,121,116,112,110,110,112,117,117,114,113,122]
const roll=[-6,0,6,31,55,73,88,101,104,106,97,83,61,32,9,-9]
function frame(i){
 const g=ctx(384,384);g.scale(3,3)
 const fill=(col,d)=>{g.fillStyle=col;g.fill(new Path2D(d))}
 const line=(col,d,w=1.25)=>{g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.stroke(new Path2D(d))}
 const shape=(col,d,w=1.5)=>{fill(col,d);line(ink,d,w)}
 const oval=(col,x,y,rx,ry,w=0)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,2*PI);g.fillStyle=col;g.fill();if(w){g.strokeStyle=ink;g.lineWidth=w;g.stroke()}}
 const joint=(x,y,angle,fn)=>{g.save();g.translate(x,y);g.rotate(angle);fn();g.restore()}
 const hip=phase[i%8],hx=62,body=hip-83,step=i*PI/4,twist=cos(i*PI/8)
 const shoulderX=68-1.5*twist,shoulderY=62+body
 function leg(j,near){
   const a=roll[j]*rad,ax=ankle[j],px=hx+(near?-1:2),py=hip
   const ay=sole[j]-max(...[[-6,8],[15,8],[16,5],[14,0],[-6,-3]].map(([x,y])=>x*sin(a)+y*cos(a)))-.6
   const dx=ax-px,dy=ay-py,dist=Math.hypot(dx,dy),bend=sqrt(max(.5,22**2-dist**2/4))
   const kx=(px+ax)/2+dy*bend/dist,ky=(py+ay)/2-dx*bend/dist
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
   const a=[-92,-72,-46,-17,8,30,44,53,54,45,28,3,-24,-48,-72,-90][j]*rad
   const b=[151,126,80,39,6,-19,-32,-41,-44,-35,-17,10,56,101,130,146][j]*rad
   const x=near?shoulderX:77+twist,y=shoulderY+(near?1:2)
   const ex=x+16*sin(a),ey=y+16*cos(a),fx=ex+17*cos(b),fy=ey+17*sin(b)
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
   joint(49,54+body,0.265+sin(step)*.035,()=>{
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
   joint(62,hip-6,.34+.035*twist,()=>{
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
 // Animate the locks on separate delayed arcs, keeping the tie on the skull.
 function pony(){
   const wind=sin(step-1.5),follow=sin(step-2.15)
   joint(64,26+body,.144*wind+.018,()=>{
     const l=round(follow*4),m=round(wind*3)
     let hair=`M2 1Q-3 -17 -18 -17L-12 -13Q-28 -19 -40 -9L-32 -9Q-42 -6 -48 ${4+l}Q-53 ${10+l} -57 ${5+l}Q-56 ${17+l} -41 ${13+l}L-47 ${22+l}Q-37 ${20+l} -30 ${13+m}Q-35 ${19+m} -34 ${26+m}Q-23 ${19+m} -17 16L-20 20Q-6 16 2 7Z`
     shape('#b84816',hair,1.65)
     fill('#f55f1d',`M-1 2Q-4 -12 -16 -16L-9 -10Q-25 -18 -38 -10L-24 -10Q-38 -8 -45 ${3+l}Q-50 ${12+l} -55 ${9+l}Q-47 ${15+l} -36 8Q-40 13 -42 ${18+l}Q-31 ${8+m} -20 6Q-28 9 -32 ${22+m}Q-18 10 -8 11L-1 6Z`)
     fill('#fd8826',`M-4 0Q-18 -13 -34 -7L-25 -7Q-39 -3 -46 ${6+l}Q-33 1 -24 1L-29 6Q-15 0 -7 5Z`)
     fill('#feae39','M-6 -1L-15 -7L-28 -6L-24 -5L-31 -3L-17 -3L-14 -1Z')
     fill('#ffe9cc','M-19 -6L-15 -6L-13 -4L-18 -4Z')
     line('#912308','M-3 3Q-16 -1 -30 9',1.1)
     line('#ad360d','M-6 -1L-17 -10',1)
     oval('#fe7b9e',0,1,6,3.8,1.6);line('#fee3c8','M-3 0L1 -1',1.4)
   })
 }
 pony();sword()
 arm((i+8)%16,false);leg((i+8)%16,false)
 torso();leg(i,true);arm(i,true)
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
 g.drawImage(head,54,18+body,47,43)
 // Pin the eye accents, cheek and small open smile to the same pixel lattice on every cel.
 const detail=(x,y,s)=>{
   const swatches={K:'#0a090f',W:'#ffffff',N:'#11224f',B:'#50b3d1',P:'#fe7b9e',R:'#8d2612',L:'#fdd8bd',D:'#b14647',S:'#fee5ca'}
   for(const [i,row] of s.entries())for(let j=0;j<row.length;j++)if(swatches[row[j]]){
     g.fillStyle=swatches[row[j]];g.fillRect(x+j,y+i+body,1,1)
   }
 }
 detail(74,43,['.KKKKKK..','KKWWWNNK.','.KWWWNWK.','..WWNNNN.','..WWNNNN.','..WWNBBN.','...WWBB..','.....BW..'])
 detail(72,51,['.PPPL','..PL.'])
 detail(78,53,['LRLLLL','LRRRRRL','LLDPPDL','LLLPPL','LLLLL'])
 detail(86,49,['B','B'])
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
const all=Array.from({length:16},(_,i)=>frame(i))
const old=all.map((_,i)=>readFrame(png('art/frames/player/run_'+String(i).padStart(3,'0')+'.png')))
const board=ctx(1280,1280)
const strip=ctx(2048,128)
for(let [i,p] of all.entries()){
 let x=i%4*320,y=floor(i/4)*320
 board.fillStyle='#444058';board.fillRect(x,y,320,320)
 board.fillStyle='#897480';board.fillRect(x,y+289,320,2)
 board.drawImage(p,x+32,y+33,256,256)
 board.fillStyle='#ffeece';board.font='15px Consolas';board.fillText(String(i),x+10,y+26)
 strip.drawImage(p,128*i,0)
}
save(board,'grid');save(strip,'run_strip')
const stats=all.map((p,i)=>{const data=p.getContext('2d').getImageData(0,0,128,128).data;let l=128,r=0,t=128,b=0,count=0;for(let pos=0;pos<16384;pos++)if(data[pos*4+3]){const x=pos%128,y=floor(pos/128);l=min(l,x);r=max(r,x);b=max(b,y+1);t=min(t,y);count++}return [i,l,r,t,b,count]});console.log(stats)
const approval = require('node:assert/strict')
const pack=png('public/assets/sprites/player/player.png')
const atlas=JSON.parse(fs.readFileSync('public/assets/sprites/player/player.json')).frames
const before=ctx(2048,128)
fs.mkdirSync(path.join(root,'frames'),{recursive:true})
for(const [i,p] of all.entries()){
 const name='run_'+String(i).padStart(3,'0')
 const {frame:r,pivot}=atlas[name]
 approval.deepEqual([r.w,r.h,pivot.x,pivot.y],[128,128,.5,1])
 approval.equal(stats[i][4],[128,128,128,128,126,121,116,122][i%8])
 approval.ok(stats[i][1]>=2 && stats[i][2]<126 && stats[i][3]>=2)
 const out=p.toBuffer('image/png')
 fs.writeFileSync(path.join(root,'frames',name+'.png'),out)
 PNG.bitblt(PNG.sync.read(out),pack,0,0,128,128,r.x,r.y)
 before.drawImage(old[i],128*i,0)
}
fs.writeFileSync(path.join(root,'source','player.png'),PNG.sync.write(pack))
const bg='#171b29',cream='#fff3d9',yellow='#ffbf69'
function title(c,t,x,y,sz=20,col=cream){c.font='bold '+sz+'px Consolas';c.fillStyle=col;c.fillText(t,x,y)}
function ground(c,x,y,w,offset){
 c.fillStyle='#565367';c.fillRect(x,y,w,2)
 c.fillStyle='#353648';for(let j=0;j<w;j++)if((j+offset)%56<10)c.fillRect(x+j,y+4,1,4)
}
function cover(){
 const c=ctx(1312,726)
 c.fillStyle=bg;c.fillRect(0,0,1312,726)
 title(c,'ACLAIRE   /   RUN',26,39,26)
 title(c,'16 FRAMES    32 FPS    128 x 128',950,37,17,yellow)
 for(let [row,set] of [old,all].entries()){
   const y=61+row*328
   c.fillStyle=row?'#333345':'#242839';c.fillRect(16,y,1280,318)
   title(c,row?'02   NEW RUN':'01   AGILE SPRINT',34,y+27,17,row?yellow:'#c6c3df')
   for(let [k,i] of [0,2,6,8,14].entries()){
    const x=16+k*256
    ground(c,x+12,y+296,232,0)
    c.drawImage(set[i],0,0,128,128,x+3,y+40,256,256)
    title(c,'F'+String(i+1).padStart(2,'0'),x+208,y+27,15,'#acaabe')
   }
 }
 save(c,'run_comparison')
}
cover()
function movie(slow){
 const w=680,h=365,c=ctx(w,h),gif=new GifEncoder(w,h,{repeat:0,quality:4})
 for(let i=0;i<16;i++){
   c.fillStyle=bg;c.fillRect(0,0,w,h)
   for(const [j,set] of [old,all].entries()){
     const x=j*340
     c.fillStyle=j?'#333345':'#282b3f';c.fillRect(x+8,9,324,h-18)
     title(c,j?'02   NEW RUN':'01   AGILE SPRINT',x+27,44,21,j?yellow:cream)
     ground(c,x+26,320,286,round(i*28))
     c.drawImage(set[i],x+48,64,256,256)
     title(c,slow?'0.5x':'1.0x',x+265,44,17,'#b3b4ce')
   }
   const delay=10*(round((i+1)*3.125*(slow?2:1))-round(i*3.125*(slow?2:1)))
   gif.addFrame(new Uint8Array(c.getImageData(0,0,w,h).data.buffer),w,h,{delay})
 }
 fs.writeFileSync(file(slow?'run_slow.gif':'run_compare.gif'),gif.finish())
}
if(process.argv.includes('--gif')){movie(false);movie(true)}
const url=c=>'data:image/png;base64,'+c.canvas.toBuffer('image/png').toString('base64')
const template=path.join(root,'source',prefix+'run.template.html')
if(fs.existsSync(template))fs.writeFileSync(file('aclaire_run.html'),fs.readFileSync(template,'utf8').replace('@@BEFORE@@',url(before)).replace('@@AFTER@@',url(strip)))
