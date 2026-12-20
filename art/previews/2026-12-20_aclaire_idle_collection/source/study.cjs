// Native player and motion preview. Run with Node from the project root.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {PNG}=require('pngjs')
const read=f=>fs.readFileSync(f),json=f=>JSON.parse(read(f)),root=path.dirname(__dirname)
const save=(n,d)=>fs.writeFileSync(path.join(root,'2026-12-20_'+n),d)
const cfg=json('public/assets/animations.json'),base='public/assets/sprites/player/'
const source={},atlas={},all={}
const pal=read('art/palette/2026-10-24_aclaire_v4_palette.hex').toString().trim().split(/\s+/).map(h=>parseInt(h.slice(1),16))
const valid=new Set(pal)
const {round,floor,min,max,abs}=Math
const clamp=(n,a,b)=>min(b,max(a,n)),avg=a=>a.reduce((s,v)=>s+v,0)/a.length
const rgb=k=>[k>>16,k>>8&255,k&255],luma=k=>.2126*(k>>16)+.7152*(k>>8&255)+.0722*(k&255)
const tone=new Map(pal.map(k=>[k,luma(k)]))
const edgeTiming=read('src/assets/manifest.ts').toString().match(/name: 'edge_balance'[^}]*frameDurations: (\[[^\]]+\])/)
const defs=[
 ['idle_base','ยืนพัก',0,0],['run','วิ่ง B2',7,0],
 ['guard_walk','เดินกางโล่',2,1],['run_stop','เบรก',1,1],['turn_around','กลับตัว',2,1],['edge_balance','ทรงตัวริมขอบ',4,1],['dash','พุ่ง',2,1],
 ['jump_up','กระโดดขึ้น',2,2],['jump_peak','จุดสูงสุด',2,2],['double_jump','กระโดดสองชั้น',8,2],['glide','ร่อน',3,2],['fall','ตก',2,2],['land','ลงพื้น',4,2],['ground_slam','ทุบพื้น',2,2],
 ['attack_1','ฟันดาบ 1',2,3],['attack_2','ฟันดาบ 2',3,3],['attack_3','ฟันดาบ 3',4,3],['air_attack','ฟันกลางอากาศ 1',3,3],['air_attack_2','ฟันกลางอากาศ 2',3,3],['air_attack_3','ฟันกลางอากาศ 3',4,3],
 ['cast','ร่ายไฟ',4,4],['cast_water','ร่ายน้ำ',4,4],['cast_wind','ร่ายลม',4,4],['cast_earth','ร่ายดิน',4,4],['guard_raise','ยกโล่',3,4],
 ['idle_look','มองไปรอบตัว',4,5],['idle_tilt','เอียงหัว',5,5],['idle_stretch','ยืดตัว',5,5],['idle_yawn','หาว',5,5],
 ['hurt','บาดเจ็บ',1,6],['dead','พ่ายแพ้',8,6],['victory','ชนะ',8,6]
]
const clips=defs.map(([key,title,pose,cat])=>{
 const a=cfg['player_'+key]||cfg['motion_'+key]
 const {atlas:bank,prefix,frames:count,frameRate:fps,repeat}=a
 const times=key==='edge_balance'?JSON.parse(edgeTiming[1]):Array(count).fill(1000/fps)
 if(!source[bank]){
  source[bank]=PNG.sync.read(read(base+bank+'.png'))
  atlas[bank]=json(base+bank+'.json').frames
 }
 const frames=Array.from({length:count},(_,n)=>{
  const name=prefix+String(n).padStart(3,'0'),{x,y,w,h}=atlas[bank][name].frame
  const p=new PNG({width:w,height:h});PNG.bitblt(source[bank],p,x,y,w,h,0,0)
  all[name]={p,bank,x,y};return all[name]
 })
 return {key,title,pose,cat,bank,prefix,count,fps,repeat,times,frames}
})
assert.equal(Object.keys(all).length,306)
assert.equal(clips.filter(c=>c.cat).length,30)
console.log('Clips',clips.length,'total physical poses',Object.keys(all).length)
// Classify palette entries by material and find coherent orange locks.
// The head can be upside down in a double jump. No screen-space height cutoff.
const hairColor=new Set(pal.filter(k=>{
 const [r,g,b]=rgb(k);return r>80&&r-g>38&&g>b+5&&b<76&&g>11&&g<193&&b<g*.405+8&&(g<r*.605||r>=248&&g>140)
}))
function channel(p){
 const w=p.width,h=p.height,N=w*h,K=new Int32Array(N).fill(-1)
 for(let a=0;a<N;a++)if(p.data[a*4+3]===255)K[a]=p.data.readUIntBE(4*a,3)
 const hair=new Uint8Array(N),visited=new Uint8Array(N)
 const near=[1,-1,w,-w,w-1,w+1,-w-1,-w+1],axis=near.slice(0,4)
 const validAt=(a,b)=>b>=0&&b<N&&abs(a%w-b%w)<=2
 let left=w,right=-1,above=h,below=0; const groups=[]
 for(let a=0;a<N;a++){
  if(visited[a]||!hairColor.has(K[a]))continue
  const q=[a];visited[a]=1
  let saturated=0
  for(let j=0;j<q.length;j++){
   const t=q[j],[r,g,b]=rgb(K[t])
   if(r>200&&g<141&&b<48&&g>38)saturated++
   for(const d of near){
    const b=t+d
    if(!validAt(t,b)||visited[b]||!hairColor.has(K[b]))continue
    visited[b]=1;q.push(b)
   }
  }
  if(q.length>18&&saturated>q.length*.14)groups.push(q)
 }
 groups.sort((a,b)=>b.length-a.length)
 const center=q=>[avg(q.map(t=>t%w)),avg(q.map(t=>floor(t/w)))]
 const [cx,cy]=center(groups[0])
 for(const q of groups){
  const [gx,gy]=center(q)
  if(Math.hypot(cx-gx,cy-gy)>(q.length>210?55:43))continue
  for(const t of q){
   hair[t]=1;left=min(left,t%w);right=max(right,t%w);above=min(above,floor(t/w));below=max(below,floor(t/w))
  }
 }
 const filled=(a,b)=>validAt(a,b)&&K[b]>=0
 const rim=new Uint8Array(N),zone=new Uint8Array(N)
 for(let a=0;a<N;a++)if(K[a]>=0){
  rim[a]=axis.some(d=>!filled(a,a+d))?1:near.some(d=>!filled(a,a+d))?2:axis.some(d=>!filled(a,a+2*d))?3:0
  if(hair[a])zone[a]=1
  else if(near.some(d=>validAt(a,a+d)&&hair[a+d]))zone[a]=2
  else if(rim[a]&&near.some(d=>validAt(a,a+2*d)&&hair[a+2*d]))zone[a]=3
 }
 return {w,h,K,rim,hair,zone,region:{left,right,above,below},near,axis,filled}
}
function summary(f){
 const {w,h,K,rim,hair,zone,region}=f
 const v=[],edge=[],thick=[]
 for(let i=0;i<K.length;i++){
  if(hair[i]&&rim[i]!==1&&tone.get(K[i])>69)v.push(tone.get(K[i]))
  if(rim[i]===1&&zone[i])edge.push(tone.get(K[i]))
 }
 v.sort((a,b)=>a-b)
 return {mid:avg(v),edge:avg(edge),amount:v.length,levels:[.04,.12,.28,.5,.76,.90,.98].map(r=>v[floor(v.length*r)])}
}
for(const c of clips){
 for(const f of c.frames){
  f.buf=channel(f.p)
  f.metrics=summary(f.buf)
 }
}
// Per-clip transfer curve avoids flicker when highlights are covered by hands or sword.
const reference=clips[0]
const steel=new Set(pal.filter(k=>{const [r,g,b]=rgb(k);return abs(r-b)<24&&abs(g-b)<24}))
const ramps=Array.from(hairColor).filter(k=>{
 const [r,g,b]=rgb(k)
 return g<60||r-g>76||r>246
}).sort((a,b)=>tone.get(a)-tone.get(b))

const closest=(colors,t)=>colors.reduce((a,b)=>abs(tone.get(a)-t)<=abs(tone.get(b)-t)?a:b)
const arc=c=>[60,...c.frames[0].metrics.levels.map((_,n)=>avg(c.frames.map(f=>f.metrics.levels[n]))),202]
const idleCurve=arc(reference)
function transfer(c){
 const model=arc(c),map=new Map()
 for(const k of ramps.concat([...hairColor])){
  const L=tone.get(k);if(L<60){map.set(k,k);continue}
  const n=max(1,model.findIndex(m=>m>=L))
  const frac=clamp((L-model[n-1])/max(1,model[n]-model[n-1]),0,1)
  const target=idleCurve[n-1]+frac*(idleCurve[n]-idleCurve[n-1])
  const t=.14*L+.86*target-clamp((avg(c.frames.map(f=>f.metrics.edge))-10)/8,0,3.5)
  map.set(k,closest(ramps,t))
 }
 return map
}
function paint(f,c,map){
 const {w,h,K,rim,hair,zone,region,near,axis,filled}=f.buf
 const q=new PNG({width:w,height:h})
 const wide=c.cat===3, lowInk=avg(c.frames.map(f=>f.metrics.edge))>28
 const matched=avg(c.frames.map(f=>f.metrics.edge))<16
 const skin=k=>{const [r,g,b]=rgb(k);return r>208&&g>132&&b>97&&r-b>29&&r>g&&g>=b}
 for(let a=0;a<K.length;a++){
  const k=K[a];if(k<0)continue
  const L=tone.get(k),[r,g,b]=rgb(k)
  const lightSteel=steel.has(k)&&L>78
  const thin=axis.filter(d=>filled(a,a+d)).length<2||((!filled(a,a-1)||!filled(a,a+1))&&(!filled(a,a-w)||!filled(a,a+w))&&near.filter(d=>filled(a,a+d)).length<4)
  let v=k
  if(zone[a]&&rim[a]===1){
   // Follow the original opaque silhouette. Soft edges on isolated whiskers or subpixel tips.
   if(L>21&&!lightSteel&&(!matched||L>65))v=thin?0x360100:L>134?0x430302:L>66?0x360100:L>40?0x181313:0x070302
  }else if(hair[a]){
   const m=map.get(k)
   if(matched&&rim[a])v=k
   else if(rim[a]===2)v=L<125?0x360100:0x691306
   else if(rim[a]===3&&L<99)v=closest(ramps,max(26,L*.69))
   else{
    // Warm mid-tones and localized glints. Retain each original lock's light direction.
    let sum=0,n=0
    for(const d of near)if(hair[a+d]){sum+=tone.get(K[a+d]);n++}
    const detail=n>=4?(L-sum/n):0
    const local=clamp(detail*(matched ? .10 : lowInk ? .39 : .22),-13,9)
    v=abs(local)<1.4?m:closest(ramps,tone.get(m)+local)
    if(lowInk && L<95 && n>=3 && detail<-14 && axis.some(d=>filled(a,a+d)&&skin(K[a+d])))v=L<61?0x360100:0x691306
   }
  }else if(rim[a]===1&&!thin&&L>13){
   if(lightSteel&&wide)v=k
   else if(matched)v=k
   else if(L<112)v=L>82?0x191718:0x080707
   else if(!lightSteel&&!wide)v=skin(k)?0x592f1c:0x361a18
  }else if(!zone[a]){
   // Limit adjustments to the dark side of the body. Preserve the glints on metal and eyes.
   if(rim[a]===2&&lowInk&&L>23&&L<92&&!lightSteel)v=0x201f1e
   else if(steel.has(k)&&L>=33&&L<=75&&lowInk)v=closest([...steel],L*.91)
   else if(skin(k)&&g<195&&g>145&&r>227&&b<170&&lowInk)v=0xf1c1a7
   else if(k===0xf4a93b&&lowInk)v=0xe59638
  }
  if(!valid.has(v))throw Error('outside palette '+v.toString(16))
  q.data.writeUIntBE(v,a*4,3);q.data[a*4+3]=255
 }
 return q
}
let modified=0
for(const c of clips){
 const map=transfer(c)
 for(const f of c.frames){
  f.q=c.cat?paint(f,c,map):f.p
  assert.equal(f.q.width,f.p.width);assert.equal(f.q.height,f.p.height)
  for(let j=3;j<f.p.data.length;j+=4)assert.equal(f.q.data[j],f.p.data[j])
  if(!f.q.data.equals(f.p.data))modified++
 }
}
assert.equal(modified,268)
console.log(modified,'shaded frames, alpha maps unchanged')

const uri=a=>'data:image/png;base64,'+a.toString('base64')
const pics={bg:uri(read('art/previews/2026-12-19_living_spirits_v4/source/2026-12-19_w1_wind.png'))}
const loc=new Map()
for(const bank in source)pics[bank+'0']=uri(read(base+bank+'.png'))
for(const f of Object.values(all)){
 const {q,x,y,bank,buf:{region:{left,right,above,below}}}=f
 PNG.bitblt(q,source[bank],0,0,q.width,q.height,x,y)
 f.rect=[x,y,q.width,q.height,round((left+right+1)/2),round((above+below+1)/2)]
 loc.set([bank,x,y].join(),f.rect)
}
for(const bank in source){
 const bytes=PNG.sync.write(source[bank]);pics[bank+'1']=uri(bytes)
 fs.writeFileSync(path.join(__dirname,bank+'.png'),bytes)
}
const data=clips.map(({frames,...c})=>({...c,frames:frames.map(f=>f.rect)}))
const a=cfg.player_idle
const seq=Array.from({length:a.frames},(_,n)=>{
 const {x,y}=atlas.player[a.prefix+String(n).padStart(3,'0')].frame
 const rect=loc.get(['player',x,y].join());assert(rect);return rect
})
data.push({key:'idle',bank:a.atlas,title:'วงจรยืนพัก',pose:0,cat:5,count:a.frames,fps:a.frameRate,repeat:a.repeat,times:seq.map(()=>1000/a.frameRate),frames:seq})
const guard=data.find(c=>c.key==='guard_raise')
data.push({...guard,key:'guard_lower',pose:1,title:'ลดโล่',frames:guard.frames.slice().reverse(),times:guard.times.slice().reverse()})
const template=read(path.join(__dirname,'preview.template.html')).toString()
save('aclaire_idle.html',template.replace('@@clips@@',JSON.stringify(data)).replace('@@images@@',JSON.stringify(pics)))
console.log('Verified cycle aliases:',seq.length)
