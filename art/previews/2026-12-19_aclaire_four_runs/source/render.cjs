// Aclaire • four run studies. Design coordinates in a right-facing view, ground at y = 0.
const runs=[
 {id:'A',name:'Light jog',ms:720,lean:5,mean:211,bob:10,stride:510,contact:.39,reach:54,push:48,heel:-9,arm:38,elbow:79,lag:-.07,offset:7,
 flight:[[-106,-103,76],[-96,-140,89],[-62,-122,69],[-8,-95,38],[42,-63,6],[65,-46,-11]]},
 {id:'B',name:'Adventure',ms:600,lean:17,mean:204,bob:21,stride:810,contact:.32,reach:82,push:51,heel:-6,arm:63,elbow:71,lag:0.03,offset:19,
 flight:[[-152,-106,67],[-143,-160,97],[-77,-133,88],[-17,-112,61],[53,-107,36],[106,-66,4]]},
 {id:'C',name:'Airy stride',ms:7200/11,lean:11,mean:208,bob:30,stride:960,contact:.29,reach:101,push:56,heel:-14,arm:62,elbow:57,lag:.015,offset:0,
 flight:[[-147,-123,68],[-160,-158,87],[-91,-132,79],[-28,-116,51],[85,-120,5],[154,-105,-31]]},
 {id:'D',name:'Sprint',ms:480,lean:33,mean:177,bob:16,stride:1060,contact:.265,reach:76,push:61,heel:2,arm:76,elbow:71,lag:.02,offset:46,
 flight:[[-182,-99,65],[-160,-148,94],[-80,-119,95],[-23,-87,70],[29,-106,60],[105,-73,16]]}
]
const {PI,sin,cos,atan2,sqrt,min,max,round,floor}=Math,rad=PI/180,tau=PI*2
const mix=(a,b,t)=>a+(b-a)*t,clamp=t=>min(1,max(0,t)),fract=t=>t-floor(t)
function smooth(t){t=clamp(t);return t*t*(3-2*t)}
function hermite(p,q,u,v,t){return mix(p,q,smooth(t))+t*(1-t)*(u*(1-t)-v*t)}
function plant(s,p){
 const q=p/s.contact, a=(s.heel*(1-smooth(q/.28))+s.push*smooth((q-.52)/.57))*rad
 const pivot=a<0?-22:60
 return [s.reach-s.stride*p+pivot*(1-cos(a))+31*sin(a),-pivot*sin(a)-31*cos(a),a/rad]
}
function foot(s,p){
 if(p<=s.contact)return plant(s,p)
 const track=[plant(s,s.contact),...s.flight,plant(s,0)]
 const t=(p-s.contact)/(1-s.contact)*7,j=min(6,floor(t)),f=t-j
 return track[j].map((n,i)=>{
   const v=track[j+1][i]
   const m0=j===0?(n-plant(s,s.contact-.001)[i])*(1-s.contact)/.007:(v-track[j-1][i])*.5
   const m1=j===6?(plant(s,.001)[i]-v)*(1-s.contact)/.007:(track[j+2][i]-n)*.5
   return hermite(n,v,m0,m1,f)
 })
}
function joints(s,p){
 const angle=p*tau,twist=cos(angle+.45),step=2*angle
 const rise=-cos(step-1.46)
 const hip=-(s.mean+s.bob*rise),lean=(s.lean+1.5*sin(step-.35))*rad
 const sx=115*sin(lean),sy=hip-115*cos(lean)-.13*s.bob*rise
 const hx=sx+26+30*sin(lean),hy=sy-33+6*sin(lean)+s.bob*.22*rise
 function leg(t){
  const [x,y,a]=foot(s,t),u=5*cos(t*tau+.55),v=hip+2*sin(t*tau),dx=x-u,dy=y-v
  const r=Math.hypot(dx,dy),len=104
  const bend=sqrt(max(1,len*len-r*r*.25))
  const kx=(x+u)/2+dy*bend/r,ky=(y+v)/2-dx*bend/r
  return {u,v,x,y,a:a*rad,kx,ky,r}
 }
 function arm(t,near){
  const wave=t*tau+tau*s.lag+.61,back=cos(wave),amount=(1+back)*.5
  const upper=((s.id==='D'?-24:s.id==='A'?-14:-18)-s.arm*back)*rad
  const fold=s.elbow+(s.id==='C'?38:s.id==='D'?8:s.id==='A'?24:17)*(1-2*amount)+6*sin(wave-.75)
  const fore=upper+fold*rad
  const x=sx+(near?-8:8)-13*back,y=sy+6+2*back
  const ex=x+70*sin(upper),ey=y+70*cos(upper),wx=ex+66*sin(fore),wy=ey+66*cos(fore)
  return {x,y,ex,ey,wx,wy,dir: -fore,amount}
 }
 return {angle,step,hip,lean,sx,sy,hx,hy,twist,near:leg(p),far:leg(fract(p+.5)),front:arm(p,true),back:arm(fract(p+.5),false)}
}

function runner(g,img,i,phase,X,Y,size){
 const s=runs[i],{hip,lean,sx,sy,hx,hy,angle,step,twist,near,far,front,back}=joints(s,fract(phase))
 const edge='#48201b',ink='#301a1d',skin='#ffdfbf',shadow='#f6a787',pink='#fb499d',gold='#ffbf20',white='#fffafa'
 g.save();g.translate(X-size*s.offset,Y);g.scale(size,size)
 g.lineCap='round';g.lineJoin='round'
 const at=(x,y,r,f)=>{g.save();g.translate(x,y);g.rotate(r);f();g.restore()}
 function shape(fill,path,stroke=edge,w=3.25){
  const p=new Path2D(path)
  if(fill){g.fillStyle=fill;g.fill(p)}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(p)}
 }
 const tint=(c,d)=>shape(c,d,null),line=(c,d,w=2)=>shape(null,d,c,w)
 function oval(c,x,y,w,h,b=edge,r=3.2){
   g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fillStyle=c;g.fill()
   if(b){g.strokeStyle=b;g.lineWidth=r;g.stroke()}
 }
 function grad(a,b,...c){
  const k=g.createLinearGradient(a,0,b,0)
  c.forEach((z,n)=>k.addColorStop(n/(c.length-1),z));return k
 }
 function tube(x,y,u,v,w,c){
  g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
 }
 function axis(x,y,u,v,f){at(x,y,atan2(x-u,v-y),f)}
 function leg(L,n){
  const {x,y,u,v,kx,ky,a}=L,cloth=n?'#ffab46':'#d5752d',sock=n?'#423941':'#342b32',boot=n?'#332e32':'#25212a'
  axis(u,v,kx,ky,()=>{
   shape(n?skin:'#efac85','M-33 -5 Q-36 41 -22 99 Q-18 121 0 122 Q23 120 23 100 Q31 49 33 -5Z')
   tint(n?'#fab593':'#d88862','M-31 19 Q-32 59 -20 85 L-10 93 Q-25 57 -6 39 L28 34 L28 19Z')
   shape(sock,'M-28 59 Q-2 52 28 60 L23 106 Q21 126 0 126 Q-23 126 -24 104Z',ink)
   tint(n?'#574952':'#413740','M-4 59 Q10 57 22 61 L19 100 L10 109 Q14 76 -4 59Z')
  })
  axis(kx,ky,x,y,()=>{
   shape(boot,'M-22 7 Q-26 38 -21 62 L-21 106 L22 106 L20 72 Q26 42 22 6',ink)
   tint(n?'#494044':'#363037','M-16 26 L15 24 Q14 40 6 65 L-10 85 L-17 76Z')
   line(ink,'M-19 76 Q-13 80 -6 80 M20 63 L10 74 M18 57 L12 63',2.2)
   shape(n?white:'#ded5d6','M-25 15 Q0 20 25 15 Q30 20 28 40 Q3 46 -27 40 Q-30 26 -25 9Z',ink)
   tint(n?'#e1d6d6':'#b9adaf','M-24 17 L-12 20 L-9 40 L-25 38Z')
  })
  oval(sock,kx,ky,21.7,21.7,null)
  at(x,y,a,()=>{
   shape(boot,'M-22 -15 Q-26 1 -22 19 L61 20 Q64 1 47 -8 Q40 -13 27 -13 L17 -21 Q0 -27 -22 -15Z',ink)
   tint(n?'#52494e':'#40363e','M-16 -12 Q-10 -21 13 -20 L22 -13 L12 0 Q8 -6 -16 -4Z')
   line(ink,'M33 -12 Q12 -10 13 17 M-21 2 Q-6 1 13 12',2.2)
   tint('#62575a','M28 -5 Q39 -13 49 -4 Q39 -5 31 1Z')
   shape(n?white:'#e3d8dc','M-23 14 Q-9 18 17 17 Q46 18 60 14 Q66 22 60 30 Q25 33 -22 30 Q-26 25 -23 14Z',ink)
   tint('#c5b7bb','M-20 18 L-7 19 L-6 29 L-19 28Z')
  })
 }
 function shorts(L,n){
  axis(L.u,L.v,L.kx,L.ky,()=>{
   shape(n?grad(-37,37,'#e08b32','#ffb651','#f6a140'):'#dc8537','M-36 36 Q-50 0 -27 -25 Q-12 -45 15 -32 Q35 -24 36 1 L35 36Z')
   line('#994b20','M-28 -12 Q-13 3 7 4 M-9 4 L-8 25 M25 -2 L23 25',2)
   shape(n?'#ffb44a':'#de8630','M-38 24 Q-6 14 36 23 L39 40 Q0 32 -38 42Z')
   tint('#ffda88','M-32 26 Q-10 20 10 22 L-31 30Z')
  })
 }
 function arm(q,n){
  const {x,y,ex,ey,wx,wy,dir,amount}=q
  const c=n?skin:'#ffcca5'
  tube(x,y,ex,ey,39,edge);tube(ex,ey,wx,wy,35,edge)
  tube(x,y,ex,ey,33,c);tube(ex,ey,wx,wy,29,c)
  axis(x,y,ex,ey,()=>{
   tint(n?'#ffc39d':'#ed9d76','M-14 -3 Q-12 -14 -5 -15 Q-10 -6 -9 5 L-11 48 L-15 62 Z')
   line('#ffefda','M10 4 L10 31',3)
  })
  at(wx,wy,dir,()=>{
   if(i===3||i===2&&n){
    shape(c,'M-13 -5 L-17 12 L-27 31 Q-28 39 -20 36 L-13 27 L-14 49 Q-12 56 -6 50 L-4 44 L-3 55 Q1 60 5 55 L7 45 L10 49 Q17 51 16 42 L17 34 Q24 39 22 29 L15 6 L12 -6Z',edge,2.8)
    line('#ec9877','M-13 27 Q-10 20 -5 22 M6 44 L5 34 M16 34 L13 26',2)
   }else{
    shape(c,'M-12 -6 Q-23 1 -21 16 Q-19 32 -10 32 Q-7 37 1 34 Q7 37 11 31 Q22 30 21 17 L14 1 L12 -8Z')
    line('#b45c41','M-10 31 L-10 24 M0 33 L-1 26 M11 30 L9 23',1.8)
    tint(shadow,'M-18 4 Q-20 26 -12 28 L-13 14 L-9 2Z')
   }
   shape(grad(-18,18,'#dc7407','#ffe950','#ffbf00'),'M-17 -18 Q-6 -22 17 -18 L18 -4 Q0 -8 -18 -3Z')
   line('#fff4ae','M-8 -17 L-8 -8',4)
  })
 }
 function torso(){
  at(0,hip,lean,()=>{
   shape(pink,'M-38 -27 Q-31 -48 -42 -86 L-36 -117 L-8 -136 L31 -119 L45 -94 L33 -42 L41 -26Z')
   tint('#c8206e','M-34 -98 L-20 -78 L-18 -36 L-34 -39Z')
   shape(pink,'M-13 -109 L-15 -151 L29 -151 L34 -115 Q14 -112 -13 -109Z')
   oval(ink,24,-123,2.6,2.6,null);oval(ink,24,-132,2.6,2.6,null)
   shape('#e3dce0','M-9 -105 Q1 -122 36 -109 Q61 -85 41 -76 Q6 -72 -14 -88Z',ink)
   tint('#fff','M-5 -104 Q2 -111 14 -108 L10 -95 L-5 -97Z')
   shape('#362d31','M-39 -63 Q-12 -69 15 -94 L26 -112 L42 -98 L34 -77 Q8 -56 -37 -43Z',ink)
   shape('#e7dddc','M13 -91 L29 -110 L48 -94 L32 -74Z',ink)
   tint('#382e32','M20 -91 L30 -103 L41 -94 L31 -81Z')
   shape('#eca044','M-38 -39 Q-50 -23 -41 12 L26 28 Q49 13 39 -35Z')
  })
 }
 function belt(){
  at(0,hip,lean*.67,()=>{
   shape('#82432c','M-39 -44 Q1 -38 38 -45 L40 -31 Q6 -26 -39 -30Z')
   shape('#e9e2db','M15 -46 L37 -47 L38 -28 L16 -27Z',ink,2.5)
   tint('#543125','M20 -42 L33 -42 L33 -32 L21 -32Z')
   shape('#ffb13f','M-11 -42 H-4 V-25 H-11Z',edge,2)
  })
 }

 function sword(){
  tube(sx-58-45*lean,sy+33,sx-20,sy+31,20,ink);tube(sx-58-45*lean,sy+33,sx-20,sy+31,14,'#42363a')
  at(sx-65-49*lean,sy+11,-.22+lean*.88+.035*sin(step-1.2),()=>{
   shape('#292227','M-17 -24 L18 -24 L17 127 Q16 161 2 163 Q-15 163 -16 132Z',ink)
   tint('#423a3b','M-14 -18 H-6 L-6 149 Q-16 147 -14 123Z')
   shape(grad(-11,12,'#e08900','#fff068','#f8b500'),'M-12 -86 L11 -86 L11 -18 H-11Z',ink)
   line('#71350d','M-10 -70 L11 -75 M-10 -58 L11 -63 M-10 -46 L11 -51 M-10 -34 L11 -39',2.5)
   oval('#e01a36',0,-88,18,18)
   oval('#ff747d',-3,-93,9,7,null);oval('white',-4,-94,4,3,null)
   shape(gold,'M-27 -25 Q-23 -33 0 -33 Q24 -33 28 -25 V-14 H-27Z')
   line('#fffaaa','M-20 -25 L5 -28',3)
  })
 }
 const pitch=[0,-.055,.01,-.045][i]+.023*sin(step-1.16)
 function head(hair){
  at(hx,hy,pitch,()=>{
    if(!hair){
      g.drawImage(img,543*i,106,543,488,-135,-207,262,235)
      return
    }
    const b=sin(step-2.56),d=sin(step-3.38)
    at(-45,-148,[-.48,-.03,-.15,.20][i]+[.14,.137,.195,.106][i]*b,()=>{
     const end=[-158,-206,-203,-237][i],z=[125,95,103,68][i]+d*22
     if(i===0||i===2){
     shape('#ff7622',`M4 3 Q-107 -71 ${end+4} 38 Q${end+35} 7 ${end+52} 13 Q${end-6} 94 ${end+68} ${z+36} Q${end+42} ${z} ${end+95} ${z-11} L32 40Z`,'#771e10',3.4)
     tint('#ffbc36',`M-52 -4 Q${end+45} -19 ${end+27} 18 Q${end+41} 6 -52 -4Z`)
    }
    const orange=g.createLinearGradient(0,-65,0,139)
     orange.addColorStop(0,'#ffb732');orange.addColorStop(.45,'#ff7820');orange.addColorStop(1,'#d13e14')
     shape(orange,`M15 7 C-18 -78 -130 -88 ${end+18} -19 Q${end+60} -34 -82 -18 C${end+26} -20 ${end+62} ${z-4} ${end} ${z-22} Q${end+17} ${z+17} ${end+77} ${z-4} Q${end+53} ${z+32} ${end+31} ${z+15} C${end+88} ${z+86} -49 24 -6 71 L22 33Z`,'#721d0e',3.7)
     tint('#ff9e26',`M-7 -3 Q-72 -55 ${end+44} ${z-31} Q${end+85} ${z-59} -103 -4 Q-53 -21 -7 -3Z`)
     tint('#ffe273',`M-28 -27 Q-94 -68 ${end+46} -30 Q${end+65} -43 -94 -39 L-105 -43 Q-78 -48 -28 -27Z`)
     tint('#ffc134',`M-50 -12 Q-93 -23 ${end+58} ${z-45} L${end+86} ${z-57} L${end+77} ${z-46} Q-78 -5 -50 -12Z`)
     line('#aa3413',`M-15 9 Q-54 -15 ${end+77} ${z-4} M-26 -7 Q-56 -16 -82 -18`,2.6)
     tint('#ec5518',`M-28 13 C-101 23 ${end+94} ${z+21} ${end+55} ${z+29} Q${end+85} ${z+36} -70 43 Q-43 16 -28 13Z`)
    })
  })
 }
 head(true);sword();arm(back,false);leg(far,false);shorts(far,false);torso();leg(near,true);shorts(near,true);belt();arm(front,true);head(false)
 g.restore()
}


const starts=[.025,.816,.909,.763]
function stage(g,img,i,p,w,h,label=true,flip=false){
 const scale=min(w,h)/734
 g.save()
 g.scale(w/734,h/734)
 g.fillStyle='#fff7eb';g.fillRect(0,0,734,734)
 g.strokeStyle='#e9d9c5';g.lineWidth=2;g.strokeRect(0,0,734,734)
 const s=runs[i],off=fract(p*8)*s.stride*.982/8,ground=654
 if(label){
  g.fillStyle='#ad4e29';g.font='bold 56px Georgia';g.fillText(s.id,30,74)
 }
 if(flip){g.translate(734,0);g.scale(-1,1)}
 g.fillStyle='#d3bba4';g.fillRect(32,ground,670,2.5)
 g.save();g.beginPath();g.rect(34,ground+3,666,18);g.clip()
 for(let x=34-off;x<702;x+=s.stride*.982/8)g.fillRect(x,ground+4,2.7,10)
 g.restore()
 const b=Math.cos(2*tau*p-1.46)
 g.beginPath();g.ellipse(367-s.offset,ground,109+14*b,7+1*b,0,0,tau)
 g.fillStyle='rgba(102,64,43,'+(.15+.049*b)+')';g.fill()
 runner(g,img,i,p,367,ground,.982)
 g.restore()
}
const fs=require('node:fs'),path=require('node:path'),{createCanvas,loadImage,Path2D,GifEncoder}=require('@napi-rs/canvas')
const root=path.dirname(__dirname),output=n=>path.join(root,'2026-12-19_'+n)
const save=(c,n)=>fs.writeFileSync(output(n+'.png'),c.toBuffer('image/png'))
async function main(){
const img=await loadImage(path.join(__dirname,'2026-12-19_heads.png'))
const make=(w,h)=>createCanvas(w,h).getContext('2d')
const grid=make(1400,1120)
grid.fillStyle='#fff6e8';grid.fillRect(0,0,1400,1120)
for(let i=0;i<4;i++){
 for(let j=0;j<5;j++){
 const x=j*280,y=i*280
 grid.fillStyle='#c5b5a3';grid.fillRect(x+8,y+262,264,1)
 runner(grid,img,i,fract([.09,.815,.903,.814][i]+j*.20),x+140,y+262,.39)
 }
}
save(grid.canvas,'poses')
const sharp=require('sharp')
async function animated(w,count,ms,name,draw){
 const buf=Buffer.allocUnsafe(w*w*4*count),g=make(w,w)
 for(let j=0;j<count;j++){
   draw(g,j,w)
   buf.set(g.getImageData(0,0,w,w).data,j*w*w*4)
   if(j===0)save(g.canvas,name+'_cover')
 }
 const meta=await sharp(buf,{raw:{width:w,height:w*count,channels:4,pageHeight:w}}).gif({effort:3,delay:Array(count).fill(ms),loop:0,dither:.36,colours:256}).toFile(output(name+'.gif'))
 const info=await sharp(output(name+'.gif'),{animated:true}).metadata()
 console.log(name,meta.size,info.pages,info.delay.reduce((a,b)=>a+b,0),info.loop)
 if(info.delay.some(t=>t!==ms)||info.pages!==count||info.loop!==0)throw new Error(name)
}
for(const [i,s] of runs.entries()){
 const count=round(s.ms/20)
 await animated(438,count,20,'run_'+s.id,(g,j,w)=>stage(g,img,i,starts[i]+j/count,w,w))
}
await animated(672,240,30,'aclaire_ABCD',(g,j,w)=>{
 for(let i=0;i<4;i++){
  g.save();g.translate(i%2*w/2,floor(i/2)*w/2)
  stage(g,img,i,starts[i]+j*30/runs[i].ms,w/2,w/2);g.restore()
 }
})
}
main().catch(e=>{console.error(e);process.exitCode=1})
