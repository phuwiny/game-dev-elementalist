// Aclaire B • right-facing motion preview.
const runs=[null,{id:'B',name:'Adventure',ms:600,lean:17,mean:204,bob:21,stride:150*3*.65/.208,contact:.19,reach:82,push:51,heel:-6,arm:63,elbow:71,lag:0.03,offset:19,
 flight:[[-155,-122,77],[-149,-156,96],[-94,-145,90],[-24,-115,65],[48,-101,36],[113,-74,2]]}]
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
 const hx=sx+23,hy=sy-28
 function leg(t){
  const [x,y,a]=foot(s,fract(t-.05)),u=5*cos(t*tau+.55),v=hip+2*sin(t*tau),dx=x-u,dy=y-v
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

// The same shoulders, contact and stride in all three studies.
// Positive pitch tips the nose down. The second harmonic shapes the compression and release.
const cycleMs=[600,650,650]
function neck(variant,angle,step){
 const base=-.055
 if(!variant)return {dx:0,dy:0,pitch:base+.023*sin(step-1.16),sway:.137*sin(step-2.56),lift:22*sin(step-3.38)}
 const weight=step-1.46
 if(variant===1){
  // A little head lag on impact, soft return, with a smaller once-per-stride shoulder accent.
  const nod=cos(weight-.56)
  return {dx:2.7*sin(weight-.63)-3.1*nod,dy:17*(cos(weight-.30)-cos(weight))+.9*cos(angle-.5),
    pitch:base+.056*nod+.007*sin(angle-.5),
    sway:.151*sin(step-2.96)-.038*nod,lift:25*sin(step-3.65)}
 }
 // Arcade variation: a quick dip, a high hold off the toe and a slower settle.
 const beat=weight-.27, low=cos(beat), spring=cos(2*beat+.5)
 const nod=cos(weight-.51)+.22*cos(2*(weight-.51))
 return {dx:-5.2*nod+3.7*sin(beat),dy:10*low+4*spring+3.9*sin(weight),
   pitch:base+.087*nod-.009,
   sway:.173*sin(step-2.91)-.074*nod,lift:32*sin(step-3.9)}
}

function runner(g,img,i,phase,X,Y,size,variant=0){
 const s=runs[i],{hip,lean,sx,sy,hx,hy,angle,step,twist,near,far,front,back}=joints(s,fract(phase))
 const edge='#200d0b',ink='#0d0d0e',skin='#ffdfbf',shadow='#f6a787',pink='#fb499d',gold='#ffbf20',white='#fffafa'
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
   shape(n?grad(-37,37,'#b86624','#ffb34c','#e99b38'):'#dc8537','M-36 36 Q-50 0 -27 -25 Q-12 -45 15 -32 Q35 -24 36 1 L35 36Z')
   line('#994b20','M-28 -12 Q-13 3 7 4 M-9 4 L-8 25 M25 -2 L23 25',2)
   shape(n?'#ffb44a':'#de8630','M-38 24 Q-6 14 36 23 L39 40 Q0 32 -38 42Z')
   tint('#ffda88','M-32 26 Q-10 20 10 22 L-31 30Z')
  })
 }
 function arm(q,n){
  const {x,y,ex,ey,wx,wy,dir,amount}=q
  const c=n?skin:'#fed8b7'
  tube(x,y,ex,ey,39,edge);tube(ex,ey,wx,wy,35,edge)
  tube(x,y,ex,ey,31,c);tube(ex,ey,wx,wy,27,c)
  axis(ex,ey,wx,wy,()=>{tint(n?'#f5b091':'#eb9677','M-12 5 Q-11 19 -8 26 L-9 51 L-12 53Z')})
  axis(x,y,ex,ey,()=>{
   tint(n?'#ffa787':'#eb9579','M-14 -3 Q-12 -14 -5 -15 Q-8 4 -9 18 L-10 56 L-15 63 Z')
   line('#ffefda','M10 4 L10 31',3)
  })
  at(wx,wy,dir,()=>{
   if(i===3||i===2&&n){
    shape(c,'M-13 -5 L-17 12 L-27 31 Q-28 39 -20 36 L-13 27 L-14 49 Q-12 56 -6 50 L-4 44 L-3 55 Q1 60 5 55 L7 45 L10 49 Q17 51 16 42 L17 34 Q24 39 22 29 L15 6 L12 -6Z',edge,2.8)
    line('#ec9877','M-13 27 Q-10 20 -5 22 M6 44 L5 34 M16 34 L13 26',2)
   }else{
    shape(c,'M-12 -6 Q-23 1 -21 16 Q-19 32 -10 32 Q-7 37 1 34 Q7 37 11 31 Q22 30 21 17 L14 1 L12 -8Z')
    line('#b45c41','M-10 31 L-10 24 M0 33 L-1 26 M11 30 L9 23',1.8)
    tint(shadow,'M-18 4 Q-20 26 -12 28 L-5 31 L12 27 L-6 24 L-12 16 L-9 2Z')
   }
   shape(grad(-18,18,'#dc7407','#ffe950','#ffbf00'),'M-17 -18 Q-6 -22 17 -18 L18 -4 Q0 -8 -18 -3Z')
   line('#fff4ae','M-8 -17 L-8 -8',4)
  })
 }
 function torso(){
  at(0,hip,lean,()=>{
   shape(pink,'M-38 -27 Q-31 -48 -42 -86 L-36 -117 L-8 -136 L31 -119 L45 -94 L33 -42 L41 -26Z')
   tint('#c8206e','M-34 -98 L-20 -78 L-18 -36 L-34 -39Z')
   shape('#e69071','M-11 -120 L-5 -169 L32 -168 L26 -122Z')
   shape('#cb1768','M-22 -112 L-18 -149 Q9 -153 34 -146 L36 -113 L18 -105Z')
   tint(pink,'M-13 -137 Q10 -130 32 -139 L32 -116 L-11 -114Z')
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
  at(sx-73-49*lean,sy+11,-.22+lean*.88+.035*sin(step-1.2),()=>{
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
 const {pitch,dx,dy,sway,lift}=neck(variant,angle,step)
 function head(hair){
  // Rotate around a point inside the collar. The jaw remains over the near shoulder.
  at(hx,hy+8,pitch,()=>{
    g.translate(dx*.16,-8+dy*.38)
    if(!hair){
      g.drawImage(img,543*i,106,543,488,-135,-207,262,235)
      return
    }

    at(-45,-148,-.03+sway,()=>{
     const end=-206,z=95+lift
     const orange=g.createLinearGradient(0,-65,0,139)
     orange.addColorStop(0,'#ff942a');orange.addColorStop(.45,'#fe7920');orange.addColorStop(1,'#bb3610')
     shape(orange,`M15 7 C-18 -78 -130 -88 ${end+18} -19 Q${end+60} -34 -82 -18 C${end+26} -20 ${end+62} ${z-4} ${end} ${z-22} Q${end+17} ${z+17} ${end+77} ${z-4} Q${end+53} ${z+32} ${end+31} ${z+15} C${end+88} ${z+86} -49 24 -6 71 L22 33Z`,'#280705',3.7)
     tint('#ff8925',`M-7 -3 Q-72 -55 ${end+44} ${z-31} Q${end+85} ${z-59} -103 -4 Q-53 -21 -7 -3Z`)
     tint('#fdae39',`M-28 -27 Q-94 -68 ${end+46} -30 Q${end+65} -43 -94 -39 L-105 -43 Q-78 -48 -28 -27Z`)
     tint('#fda838',`M-50 -12 Q-93 -23 ${end+58} ${z-45} L${end+86} ${z-57} L${end+77} ${z-46} Q-78 -5 -50 -12Z`)
     line('#8c1d08',`M-15 9 Q-54 -15 ${end+77} ${z-4} M-26 -7 Q-56 -16 -82 -18`,2.6)
     tint('#dc4612',`M-28 13 C-101 23 ${end+94} ${z+21} ${end+55} ${z+29} Q${end+85} ${z+36} -70 43 Q-43 16 -28 13Z`)
     // Broken glints travel with the ponytail, under the existing ink boundary.
     g.save()
     g.clip(new Path2D(`M15 7 C-18 -78 -130 -88 ${end+18} -19 Q${end+60} -34 -82 -18 C${end+26} -20 ${end+62} ${z-4} ${end} ${z-22} Q${end+17} ${z+17} ${end+77} ${z-4} Q${end+53} ${z+32} ${end+31} ${z+15} C${end+88} ${z+86} -49 24 -6 71 L22 33Z`))
     const lit=g.createLinearGradient(-164,5,-33,-16)
     lit.addColorStop(0,'#cd351000');lit.addColorStop(.35,'#ff902544');lit.addColorStop(.67,'#ffab3e96');lit.addColorStop(.91,'#fb5e14cc');lit.addColorStop(1,'#a7240acc')
     g.fillStyle=lit;g.fillRect(-216,-77,240,250)
     tint('#ffb641','M-123 -37 Q-98 -50 -60 -36 L-82 -37 L-70 -34 L-86 -32 L-69 -27 Q-101 -36 -123 -32Z')
     tint('#ffd961','M-104 -39 L-83 -40 L-93 -36 L-108 -36Z M-78 -34 L-66 -32 L-69 -29 L-78 -30Z')
     tint('#ffab39',`M-121 10 Q-89 -14 -50 -5 L-74 -1 L-63 1 L-81 5 L-70 6 L-86 10 L-80 12 Q-100 9 -116 ${z*.17} L-107 8Z`)
     tint('#ffdc60','M-105 5 L-93 0 L-88 2 L-97 6Z M-86 -2 L-72 -4 L-78 1 L-86 1Z M-96 11 L-84 9 L-90 14 L-99 15Z M-103 17 L-98 16 L-96 19 L-104 21Z M-114 12 L-111 10 L-105 13 L-111 15Z')
     tint('#bf3210',`M-20 1 Q-46 3 -71 46 Q-61 21 -44 9 L-56 11 Q-37 -3 -20 1Z`)
     tint('#982305',`M-135 ${z-2} Q-103 ${z-38} -83 ${z-53} Q-97 ${z-28} -112 ${z-21} L-106 ${z-21}Z`)
     line('#932705','M-45 -2 Q-66 -17 -113 -21 M-16 5 Q-35 -16 -50 -19',3)
     g.restore()
    })
  })
 }
 head(true);sword();arm(back,false);leg(far,false);shorts(far,false);torso();leg(near,true);shorts(near,true);belt();arm(front,true);head(false)
 g.restore()
}


// B2 game-scale animation preview. Use the original drawing rig at subpixel resolution.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {PNG}=require('pngjs'),{Path2D,createCanvas,loadImage}=require('@napi-rs/canvas')
const root=path.dirname(__dirname), project=process.argv[2]||process.cwd()
const save=(name,data)=>fs.writeFileSync(path.join(root,name),data)
const output=(name,data)=>save('2026-12-20_'+name,data)
const read=p=>fs.readFileSync(path.join(project,p))
const colors=read('art/palette/2026-10-24_aclaire_v4_palette.hex').toString().trim().split(/\s+/).map(c=>[...Buffer.from(c.slice(1),'hex'),255])
const cache=new Map()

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

const N=26,W=128,S=5,scale=.208
const allowed=new Set(colors.map(c=>c.join(','))),used=new Set()
function raster(img,n){
 const phase=fract((n+2)/N)
 const g=createCanvas(W*S,W*S).getContext('2d')
 g.scale(S,S)
 runner(g,img,1,phase,64,127.5,scale,2)
 const d=g.getImageData(0,0,W*S,W*S).data
 const png=new PNG({width:W,height:W})
 let x0=W,x1=-1,y0=W,y1=-1
 for(let y=0;y<W;y++)for(let x=0;x<W;x++){
  let a=0,r=0,b=0,v=0
  for(let dy=0;dy<S;dy++)for(let dx=0;dx<S;dx++){
   const j=((y*S+dy)*W*S+x*S+dx)*4
   const q=d[j+3]*((dx===2&&dy===2)?6:1)
   r+=d[j]*q;v+=d[j+1]*q;b+=d[j+2]*q;a+=q
  }
  if(a<.44*30*255)continue
  const correct=z=>max(0,min(255,round((z/a-125)*1.095+123)))
  const color=nearest(correct(r),correct(v),correct(b))
  png.data.set(color,4*(W*y+x));used.add(color.join(','))
  x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y)
 }
 // Pin small highlights and the corner of the smile to local eye and mouth coordinates.
 const sk=joints(runs[1],phase),u=neck(2,sk.angle,sk.step)
 function landmark(x,y){
  const a=(x-543)*262/543-135+u.dx*.16,b=(y-106)*235/488-207-8+u.dy*.38
  return [floor(64+scale*(sk.hx-19+a*cos(u.pitch)-b*sin(u.pitch))),floor(127.5+scale*(sk.hy+8+b*cos(u.pitch)+a*sin(u.pitch)))]
 }
 function dot(x,y,r,g,b){
  const q=nearest(r,g,b);png.data.set(q,(W*y+x)*4);used.add(q.join(','))
 }
 const [mx,my]=landmark(910,506),[ex,ey]=landmark(880,431)
 dot(mx-1,my,141,69,73);dot(mx,my,151,75,67);dot(mx+1,my-1,193,121,99)
 dot(ex,ey-1,18,40,82);dot(ex,ey,34,74,130);dot(ex,ey+1,56,168,221)
 dot(ex-1,ey-1,255,255,255)
 // Render an inward ink contour without growing the silhouette.
 // Classification uses the unlit colour buffer and the current jaw height.
 const scan=Buffer.from(png.data), jaw=landmark(898,544)[1]
 const covered=k=>scan[k*4+3]===255
 for(let j=0;j<W*W;j++){
  if(!covered(j))continue
  const X=j%W,Y=floor(j/W)
  const [r,g,b]=scan.subarray(j*4,j*4+3)
  const up=!covered(j-W),dn=!covered(j+W),left=!covered(j-1),right=!covered(j+1)
  const corner=!covered(j-W-1)||!covered(j+W-1)||!covered(j-W+1)||!covered(j+W+1)
  const hair=Y<=jaw+2&&r>g+30&&b<g*.75+12&&b<100
  if(up||left||right||dn){
   if(hair&&up&&!dn&&g>123)dot(X,Y,93,19,4)
   else dot(X,Y,7,3,2)
  }else if(corner){
   if(hair)dot(X,Y,54,1,0)
   else if(r>b+37)dot(X,Y,111,62,56)
   else dot(X,Y,29,28,29)
  }else if(hair){
   // Keep the top strands warm, shade the underside of each lock.
   const s=!covered(j+2*W)||!covered(j+2)
   const topLight=!covered(j-2*W)
   if(r<154&&g<71)dot(X,Y,round(r*.79),round(g*.58),round(b*.7))
   else if(s)dot(X,Y,round(r*.76),round(g*.56),round(b*.67))
   else if(topLight&&g<115)dot(X,Y,134,28,10)
   else if(topLight)dot(X,Y,min(246,r),max(24,g-47),max(12,b-11))
   else if(g>162)dot(X,Y,252,min(186,round(155+(g-162)*.72)),round(46+(g-162)*.24))
   else if(g>125)dot(X,Y,254,round(113+(g-125)*.53),round(34+(g-125)*.12))
   else if(g>80)dot(X,Y,min(254,r+2),g-7,max(19,b-1))
   else dot(X,Y,round(r*.945),max(10,g-6),max(8,b-4))
  }else if(Y>jaw+2){
   if(r>=174&&g>94&&b<112&&r-g>45&&Y>jaw+17&&Y<jaw+50)
     dot(X,Y,round(r*.95),round(g*.93),round(b*.85))
   else if(r>185&&b>125&&g>b+6&&g<216)dot(X,Y,min(255,r+2),g-5,b-4)
   else if(r<94&&max(r,g,b)-min(r,g,b)<28)dot(X,Y,round(r*.91),round(g*.91),round(b*.87))
  }
 }

 return {png,bounds:[x0,y0,x1,y1]}
}
const meta=JSON.parse(read('public/assets/sprites/player/player.json')),sheet=PNG.sync.read(read('public/assets/sprites/player/player.png')),anims=JSON.parse(read('public/assets/animations.json'))
function frame(prefix,n){
 const name=prefix+String(n).padStart(3,'0')
 const {x,y,w,h}=meta.frames[name].frame
 const p=new PNG({width:w,height:h});PNG.bitblt(sheet,p,x,y,w,h,0,0);return p
}
const makeImage=p=>{const g=ctx(p.width,p.height),d=g.createImageData(p.width,p.height);d.data.set(p.data);g.putImageData(d,0,0);return g.canvas}
const idle=Array.from({length:12},(_,n)=>frame('idle_',n))
const B2=Array.from({length:N},(_,n)=>frame('run_',n))
function stats(p){
 let top=128;const w=p.width,d=p.data
 const at=(x,y)=>d.subarray(4*(y*w+x),4*(y*w+x)+4)
 const orange=([r,g,b,a])=>a===255&&r>130&&g>24&&g<207&&b<99&&r-g>45&&g-b>10
 const luma=([r,g,b])=>.2126*r+.7152*g+.0722*b
 for(let i=0;i<d.length/4;i++)if(orange(at(i%w,floor(i/w)))){top=floor(i/w);break}
 let left=w,right=0,tones=[],edges=[],widths=[]
 for(let x=0;x<w;x++){
  let start=0;while(start<p.height&&!at(x,start)[3])start++
  let first=-1
  for(let y=top;y<min(top+38,p.height);y++){
   const c=at(x,y);if(!orange(c))continue
   if(first===-1)first=y
   left=min(left,x);right=max(right,x)
   tones.push(luma(c))
  }
  if(first<0||first-start>4)continue
  edges.push(luma(at(x,start)))
  let n=0;while(n<4&&at(x,start+n)[3]&&luma(at(x,start+n))<75)n++
  widths.push(n)
 }
 const avg=a=>a.reduce((r,v)=>r+v,0)/a.length
 const dist=a=>{a.sort((a,b)=>a-b);return [.1,.25,.5,.75,.9,.99].map(q=>round(a[floor(q*a.length)]))}
 return {top,x:round((left+right)/2),hair:avg(tones),edge:avg(edges),thickness:avg(widths),light:dist(tones),border:dist(edges)}
}
function summary(frames){
 const st=frames.map(stats)
 return ['hair','edge','thickness'].map(k=>+(st.reduce((r,f)=>r+f[k],0)/st.length).toFixed(2))
}
function sample(rows){
 const g=ctx(1152,rows.length*318)
 g.fillStyle='#454e60';g.fillRect(0,0,g.canvas.width,g.canvas.height)
 for(const [j,p] of rows.entries()){
  const im=makeImage(p),m=stats(p);g.fillStyle="#454e60";g.fillRect(0,j*318,1152,318);g.save();g.beginPath();g.rect(0,j*318,1152,318);g.clip()
  g.drawImage(im,160-p.width,j*318+28,p.width*2,256)
  g.drawImage(im,536-m.x*5,j*318+17,p.width*5,640)
  g.fillStyle='#454e60';g.fillRect(764,j*318,388,318)
  g.drawImage(im,952-p.width*1.5,j*318+38,p.width*3,384);g.restore()
 }
 output('inspect.png',g.canvas.toBuffer('image/png'))
}
async function main(){
 const img=await loadImage(path.join(project,'art/previews/2026-12-19_aclaire_run_B_studies/source/2026-12-19_heads.png'))
 const fresh=Array.from({length:N},(_,n)=>raster(img,n).png)
 for(let n=0;n<N;n++){
  for(let i=0;i<W*W;i++){
   assert.equal(fresh[n].data[i*4+3],B2[n].data[i*4+3],'coverage change '+n+' '+i)
   if(fresh[n].data[i*4+3])assert(allowed.has(fresh[n].data.subarray(i*4,i*4+4).join(',')))
  }
 }
 assert.deepEqual([anims.player_run.frames,anims.player_run.frameRate,anims.player_run.repeat],[26,40,-1])
 console.log('B2 silhouette and timing OK')
 for(const row of [idle,B2,fresh])console.log(summary(row),stats(row[7]).light,stats(row[7]).border)
 sample([idle[0],B2[7],fresh[7]])
function strip(group){
 const p=group[0],atlas=new PNG({width:p.width*group.length,height:p.height})
 group.forEach((frame,i)=>PNG.bitblt(frame,atlas,0,0,p.width,p.height,i*p.width,0))
 return PNG.sync.write(atlas)
}
const idleSequence=Array.from({length:anims.player_idle.frames},(_,n)=>frame('idle_cycle_',n))
const clipFrames=[idleSequence,B2,fresh]
const fields=clipFrames.map((list,i)=>{
 const frames=[],seen=new Map(),seq=[]
 for(const p of list){
  const k=p.data.toString('base64')
  if(!seen.has(k)){seen.set(k,frames.length);frames.push(p)}
  seq.push(seen.get(k))
 }
 const group=frames.map((p,n)=>{
  const m=stats(i===2?B2[n]:p)
  return {top:m.top,x:m.x}
 })
 const sprite=strip(frames)
 if(i===2)output('B2_idle_strip.png',sprite)
 return {w:list[0].width,h:128,seq,hz:i===0?anims.player_idle.frameRate:anims.player_run.frameRate,group,src:'data:image/png;base64,'+sprite.toString('base64')}
})
for(const [i,p] of fresh.entries()){
 const f=meta.frames['run_'+String(i).padStart(3,'0')].frame
 PNG.bitblt(p,sheet,0,0,W,W,f.x,f.y)
}
if(process.argv.includes('--playtest'))save('source/test-atlas.png',PNG.sync.write(sheet))
const bg='data:image/png;base64,'+read('art/previews/2026-12-19_living_spirits_v4/source/2026-12-19_w1_wind.png').toString('base64')
const tpl=fs.readFileSync(path.join(__dirname,'preview.template.html'),'utf8')
output('B2_idle.html',tpl.replace('@@groups@@',JSON.stringify(fields)).replace('@@scene@@',bg))
console.log('frames',N,'rate',anims.player_run.frameRate,'palette',used.size)

}
main().catch(e=>{console.error(e);process.exitCode=1})
