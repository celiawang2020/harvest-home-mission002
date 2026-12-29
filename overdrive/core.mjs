export const skills=[
 ['霰弹炮','扇形齐射，近距离多弹命中','#ffab46','≋'],
 ['贯穿炮','直线穿透整排敌人','#5ef3ff','➤'],
 ['电弧','闪电自动跳向附近目标','#93b8ff','ϟ'],
 ['燃烧弹','命中时引爆周围敌人','#ff8757','✹'],
 ['环刃','旋转刀刃持续切割近敌','#5fffc1','✥'],
 ['磁暴','周期吸拢敌群并造成伤害','#d0a4ff','◎'],
 ['冰核','周期冻住周围的敌人','#9feaff','❄'],
 ['蜂群','释放自动追踪的微型导弹','#ffe56b','✦']
]
export const recipes=[
 [0,3,'熔岩弹幕','每颗霰弹都能爆炸'],
 [1,2,'雷轨穿云','贯穿命中也会释放连锁闪电'],
 [2,5,'球状闪电','磁暴瞬间释放三轮连锁'],
 [3,4,'烈焰风轮','环刃翻倍，切出爆炸'],
 [0,5,'引力霰射','每轮霰弹把敌人吸向弹着点'],
 [1,4,'光刃矩阵','环刃向四周射出穿透光束'],
 [3,6,'冰爆反应','冻结的敌人被击破时连爆'],
 [2,7,'雷鸣蜂群','导弹命中引发连锁闪电'],
 [4,7,'护航编队','环刃也能发射追踪弹'],
 [5,6,'极寒黑洞','磁暴会冻结被吸入的敌人']
]
export const maps=['边境熔炉','寒潮港口','天穹要塞','无尽围城']
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),rand=(a,b)=>a+Math.random()*(b-a),angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x),PI=Math.PI
const cyan='#64fdff',gold='#ffbf48',red='#ff4758'
export function init(stage,load,cb=()=>{},width=390){
 const w=Number.isFinite(width)?Math.max(260,width):390
 // Keep vertical dodging manageable while widening formations and sight lines.
 const wide=clamp((w-390)/1100,0,1.2),pace=1+.34*wide
 let g={stage,cb,w,wide,pace,aim:null,bulletSpeed:1,energy:50,t:0,p:{x:w/2,y:512,life:7,inv:0,dir:-PI/2},target:null,foes:[],bullets:[],fx:[],blades:[],guns:[],levels:Array(8).fill(0),combos:[],score:0,kills:0,level:0,next:12,chain:0,comboTime:0,max:0,spawn:0,wave:0,cd:{},bossTime:[32,38,44,30][stage],boss:null,mode:'play',flash:0,shake:0,slow:0,taken:0}
 if(load!=null)g.levels[load]=1
 turrets(g)
 const half=3+Math.round(4*wide)
 for(let i=-half;i<=half;i++)enemy(g,w/2+i*(w/2-50)/half,140+Math.abs(i/half)*120,false)
 return g
}
function turrets(g){
 for(let k=0;k<2;k++)if(!g.guns.some(u=>u.k===k))g.guns.push({x:g.w/2+(k?1:-1)*Math.min(g.w*.264,103+210*g.wide),y:g.wave?295:392,k,time:0,lock:0,shot:false})
}
export function grant(g,k){
 if(g.levels[k]>=6){g.p.life=Math.min(7,g.p.life+2);g.energy=100;g.cb('refit');return}g.levels[k]++
 const add=recipes.filter(([a,b],i)=>g.levels[a]&&g.levels[b]&&!g.combos.includes(i))
 for(let r of add)g.combos.push(recipes.indexOf(r))
 if(add.length){g.slow=.45;blast(g,g.p,105,'#e7a3ff',6);g.cb('evo',add)}
 else g.cb('skill',k)
}
export function choices(g){
 const rank=k=>recipes.some(([a,b])=>!g.levels[k]&&(k===a&&g.levels[b]||k===b&&g.levels[a]))?1:0
 let count=g.levels.slice(2).filter(Boolean).length;let pool=skills.map((_,i)=>i).filter(i=>i>=2&&(count<3||g.levels[i])&&(g.levels[i]||i<Math.min(8,6+g.stage)))
 const shuffled=pool.map(i=>({i,v:Math.random()+rank(i)*2+(g.levels[i]?0:.55)})).sort((a,b)=>b.v-a.v)
 let list=shuffled.slice(0,3).map(a=>a.i);if(count>0&&count<3&&g.level>1)list[2]=pool.find(i=>g.levels[i]&&!list.includes(i))??list[2]
 if(g.stage&&!g.levels[Math.min(7,5+g.stage)]&&g.level===1&&!list.includes(Math.min(7,5+g.stage)))list[2]=Math.min(7,5+g.stage)
 return list
}
function enemy(g,x,y,tank,boss=false){
 const s=g.stage,wave=Math.min(g.wave,10)
 const h=boss?[155,230,310,340][s]+wave*45:tank?7+s*2+wave:2+s*.45+wave*.32
 const v=boss?100+s*12:tank?31+s*4:rand(42,59)+s*5+wave*2
 let e={x,y,r:boss?33:tank?15:10,h,max:h,tank,boss,v:v*g.pace,a:0,freeze:0,hit:0,shoot:1.7}
 if(boss)Object.assign(e,{round:0,lock:null,strafe:x>g.p.x?-1:1})
 g.foes.push(e);return e
}
function near(g,o,except=[]){
 let min=Infinity,target
 for(let e of g.foes)if(e.h>0&&!except.includes(e)){let d=dist(e,o);if(d<min){min=d;target=e}}
 return target
}
function fx(g,type,o,c,r,d=.32,more={}){if(g.fx.length<250)g.fx.push({type,x:o.x,y:o.y,c,r,d,age:0,...more})}
function hit(g,e,d){
 if(e.h<=0)return
 e.h-=d;e.hit=.075
 if(e.h>0)return
 g.energy=Math.min(100,g.energy+(e.boss?15:e.tank?3:1))
 g.kills++;g.chain=g.comboTime>0?g.chain+1:1;g.comboTime=1.45;g.max=Math.max(g.max,g.chain)
 g.score+=(e.tank?30:10)*Math.min(10,g.chain)
 fx(g,'pop',e,e.freeze>0?cyan:e.tank?gold:'#ff733b',e.boss?115:e.tank?34:21,.38,{phase:rand(0,6)})
 fx(g,'gem',e,cyan,4,.43)
 if((e.tank||g.chain%8===0)&&g.t>=(g.cd.boom??0)){g.cd.boom=g.t+.075;g.cb('boom')}
 if(e.freeze>0&&g.combos.includes(6))blast(g,e,78,cyan,5)
}
function blast(g,o,r,c,d){
 fx(g,'wave',o,c,r)
 for(let e of g.foes)if(e.h>0&&dist(e,o)<r+e.r)hit(g,e,d)
}
function zap(g,o,n,d,except=[]){
 for(let i=0;i<n;i++){const e=near(g,o,except);if(!e||dist(o,e)>185)break
 fx(g,'bolt',o,'#7cbeff',0,.2,{tx:e.x,ty:e.y,seed:rand(1,15)});hit(g,e,d);except.push(e);o=e}
}
function pull(g,o,r,str){
 for(let e of g.foes)if(e.h>0&&!e.boss&&dist(o,e)<r){e.x+=(o.x-e.x)*str;e.y+=(o.y-e.y)*str;if(g.combos.includes(9))e.freeze=1.7}
}
function fire(g,o,a,type,c,v,d){
 const speed=v*g.pace
 const life=type==='missile'?2.2:Math.max(3,Math.min(type==='bad'?5:4,g.w/speed))
 const bullet={x:o.x,y:o.y,a,type,c,v:speed,d,life,seen:[]}
 g.bullets.push(bullet)
 return bullet
}
export function surge(g){
 if(g.mode!=='play'||g.energy<100)return false
 g.energy=0
 const p=g.p,r=205+65*g.wide,burst={}
 p.inv=Math.max(p.inv,1.65)
 g.shake=Math.max(g.shake,8)
 g.bullets=g.bullets.filter(b=>b.type!=='bad'||dist(p,b)>r)
 blast(g,p,r,gold,12)
 fx(g,'wave',p,cyan,r*1.3,.55)
 // Offset the second ring. Each rail hits a given enemy only once.
 for(let i=0;i<36;i++){
  const a=p.dir+i*PI/18
  fire(g,p,a,'rail',i%2?gold:cyan,i%2?415:590,5).burst=burst
 }
 g.cb('surge')
 return true
}
function hurt(g){
 let p=g.p;if(p.inv>0)return
 p.life--;p.inv=1.38;g.flash=.26;g.shake=4;g.cb('hurt');blast(g,p,64,red,3)
 if(p.life<=0){g.mode='lost';g.cb('lost')}
}
function limit(g){return 65+Math.round(35*g.wide)}
function spawn(g){
 const s=g.stage,boss=!!g.boss
 const base=(g.t<9?2:g.t<20?4:6)+Math.min(3,s+g.wave)
 const n=Math.ceil(base*(1+.55*g.wide)*(boss?.48:1))
 // Split wide reinforcements across flanks, stagger rows at the edges.
 const groups=g.wide>.4&&n>4?2:1
 const edges=g.t<8?3:4,side=Math.floor(rand(0,edges))
 for(let j=0;j<groups;j++){
  const edge=(side+j)%edges
  const count=Math.floor((n+j)/groups),half=(count-1)*13
  const center=edge<2?rand(110+half,665-half):clamp(g.p.x+rand(-g.w*.38,g.w*.38),18+half,g.w-18-half)
  for(let i=0;i<count&&g.foes.length<limit(g);i++){
   const pos=center+i*26-half
   const x=edge===0?-10:edge===1?g.w+10:pos
   const y=edge===2?64:edge===3?715:pos
   if(dist({x,y},g.p)<112)continue
   enemy(g,x,y,g.t>8&&Math.random()<.09+s*.025)
  }
 }
 g.spawn=boss?1.75:Math.max(.63,1.13-g.t*.012-s*.055)
}
function commandBoss(g,e,dt){
 const {p,stage:s,w}=g,low=e.h<e.max*.45
 const range=dist(e,p),rush=range>430
 // Close long gaps, retreat at point blank, otherwise strafe toward open lanes.
 if(e.x<58)e.strafe=1
 if(e.x>w-58)e.strafe=-1
 let dx=p.x-e.x,dy=p.y-e.y
 if(!rush){
  dx=range<155?-dx:e.strafe*145+dx*.38
  dy=range<155?-dy:clamp(p.y-230,130,395)-e.y
 }
 const move=e.lock!==null?0:Math.min(1,dt*e.v*(rush?1.55:1)/Math.max(1,Math.hypot(dx,dy)))
 e.x=clamp(e.x+dx*move,42,w-42)
 e.y=clamp(e.y+dy*move,98,540)
 e.shoot-=dt
 if(e.lock===null&&e.shoot<=.58){
  e.lock=angle(e,p)
  fx(g,'beam',e,red,Math.min(range+95,900),.58,{a:e.lock})
 }
 e.a=e.lock??angle(e,p)
 if(e.shoot>0)return
 const pattern=e.round%3
 if(pattern===1&&range>170){
  // The telegraphed lane fires first, with a wide dodge gap on either side.
  const count=12+s*2
  fire(g,e,e.a,'bad',red,174,1)
  for(let i=2;i<count-1;i++)fire(g,e,e.a+i*2*PI/count,'bad',red,115+s*8,1)
 }else{
  const half=range<150?1:pattern===2?2:3+Math.floor(s/2)
  for(let j=-half;j<=half;j++)fire(g,e,e.a+j*(pattern===2?.16:.29),'bad',red,(pattern===2?170:128)+s*10,1)
 }
 if(s>=2&&pattern===2&&g.foes.length<limit(g)-2){
  for(const sign of [-1,1]){
   const x=clamp(e.x+sign*60,20,w-20),y=e.y+30
   if(dist({x,y},p)>135)enemy(g,x,y,true)
  }
 }
 e.round++;e.strafe*=-1;e.lock=null
 e.shoot=Math.max(1.28,2.05-s*.14-(low?.23:0)-Math.min(.15,g.wave*.03))
}
export function step(g,dt){
 if(!Number.isFinite(dt)||dt<=0||g.mode!=='play')return
 // Bound projectile travel per collision check even on slow frames.
 let remaining=Math.min(dt,.25)
 while(remaining>0&&g.mode==='play'){
  const delta=Math.min(remaining,1/90)
  tick(g,delta)
  remaining-=delta
 }
}
function tick(g,dt){

 g.slow=Math.max(0,g.slow-dt);if(g.slow)dt*=.4
 g.t+=dt;g.comboTime-=dt;g.shake=Math.max(0,g.shake-dt*20);g.flash-=dt
 const {p,levels,combos:C,stage:s}=g,has=i=>C.includes(i)
 const L=levels.map(n=>Math.min(n,6))
 const due=(name,t)=>{if((g.cd[name]||0)>g.t)return false;g.cd[name]=g.t+t;return true}
 p.inv-=dt
 if(g.target){let a=angle(p,g.target),v=Math.min(dist(p,g.target),dt*315*g.pace)
 p.x=clamp(p.x+Math.cos(a)*v,23,g.w-23);p.y=clamp(p.y+Math.sin(a)*v,103,661)}
 if((g.spawn-=dt)<=0)spawn(g)
 if(!g.boss&&g.t>=g.bossTime){const x=clamp(p.x,45,g.w-45)
 const y=p.y<275?530:98
 p.life=Math.min(7,p.life+2);g.boss=enemy(g,x,y,true,true);g.cb('boss')}
 for(let u of g.guns){
 let prev=u.time;u.time+=dt
 if(prev<.65&&u.time>=.65)u.lock=angle(u,p)
 if(u.time>1.9&&!u.shot){u.shot=true
 for(let i=-1;i<=1;i++)fire(g,u,u.lock+i*(u.k?.37:.26),'bad',red,108,1)}
 if(u.time>=2.55&&dist(p,u)<48){u.dead=true;g.taken++;grant(g,u.k);p.inv=Math.max(p.inv,1.35);g.shake=3;blast(g,u,115,skills[u.k][2],8);g.cb('take',u.k)}
 if(u.time>10) {u.time=0;u.shot=false}
 }
 g.guns=g.guns.filter(u=>!u.dead)
 const aim=near(g,p),manual=Number.isFinite(g.aim)
 if(manual||aim){
 p.dir=manual?g.aim:angle(p,aim)
 if(due('front',.22)){fire(g,p,p.dir,'shot','#fff2af',520,2+s*.25);g.cb('shot')}
 if(L[0]&&due('fan',.74)){for(let i=-2;i<=2;i++)fire(g,p,p.dir+i*.235,'fan',gold,397,1.6+L[0]*.5)}
 if(L[1]&&due('rail',.64)){fire(g,p,p.dir,'rail',cyan,620,4+L[1]);fx(g,'beam',p,cyan,Math.max(560,g.w),.14,{a:p.dir})}
 if(L[2]&&due('arc',.89))zap(g,p,3+L[2],2.5+L[2])
 if(aim&&L[5]&&due('mag',2.7)){let q={x:aim.x,y:aim.y};pull(g,q,139,.68);blast(g,q,85,'#c388ff',2+L[5]);fx(g,'vortex',q,'#d48bff',120,.65);if(has(2))for(let j=0;j<3;j++)zap(g,q,6,3)}
 if(L[6]&&due('ice',3)){for(let e of g.foes)if(dist(e,p)<145)e.freeze=e.boss?.6:1.6;blast(g,p,145,'#b4eeff',1+L[6])}
 if(L[7]&&due('missile',1.12))for(let i=0;i<2+L[7];i++)fire(g,p,p.dir+i*2,'missile',gold,300,3+L[7])
 }
 g.blades=[]
 if(L[4]){
 let n=has(3)?6:3,ray=has(5)&&due('ray',1.35),swarm=has(8)&&due('swarm',1.5)
 for(let j=0;j<n;j++){
 let a=g.t*3.7+2*PI*j/n,b={a,x:p.x+Math.cos(a)*63,y:p.y+Math.sin(a)*63}
 g.blades.push(b)
 if(ray){fire(g,b,a,'rail',cyan,490,5);fx(g,'beam',b,cyan,400,.14,{a})}
 if(swarm)fire(g,b,a,'missile',gold,260,4)
 for(let e of g.foes)if(e.h>0&&dist(b,e)<e.r+10&&(!e.cut||e.cut<g.t)){e.cut=g.t+.2;hit(g,e,3+L[4]);if(has(3))blast(g,b,45,gold,2)}
 }}
 const speedFactor=Number.isFinite(g.bulletSpeed)?clamp(g.bulletSpeed,.65,1.8):1
 for(let b of g.bullets){
 if(b.type==='missile'){let t=near(g,b);if(t){let da=angle(b,t)-b.a;b.a+=clamp(Math.atan2(Math.sin(da),Math.cos(da)),-dt*10,dt*10)}}
 // Flight time is measured at nominal speed so adjustments preserve range.
 const bx=b.x,by=b.y;const flight=b.type==='bad'?dt:dt*speedFactor
 b.x+=Math.cos(b.a)*flight*b.v;b.y+=Math.sin(b.a)*flight*b.v;b.life-=flight
 if(b.type==='bad'){if(dist(p,b)<16){hurt(g);b.life=0}continue}
 const dx=b.x-bx,dy=b.y-by,ll=dx*dx+dy*dy
 for(let e of g.foes)if(e.h>0&&!b.seen.includes(e)){
 const u=clamp(((e.x-bx)*dx+(e.y-by)*dy)/(ll||1),0,1)
 if((e.x-bx-u*dx)**2+(e.y-by-u*dy)**2>=(e.r+5)**2)continue
 b.seen.push(e)
 // Limit point-blank stacking on the boss without weakening distant rails.
 if(b.burst&&e.boss){
  if(e.burstAt!==b.burst){e.burstAt=b.burst;e.burstHits=0}
  if(++e.burstHits>6)continue
 }
 hit(g,e,b.d);fx(g,'pop',b,b.c,9,.15,{phase:g.t})
 if(b.type==='shot'&&L[3]||b.type==='fan'&&has(0)||b.type==='missile')blast(g,b,b.type==='missile'?54:44,'#ff8a30',1.5+L[3])
 if(b.type==='fan'&&has(4))pull(g,b,115,.4)
 if(b.type==='rail'&&!b.burst&&has(1)||b.type==='missile'&&has(7))zap(g,b,4,2.5,[e])
 if(b.type!=='rail'){b.life=0;break}
 }}
 g.bullets=g.bullets.filter(b=>b.life>0&&b.x>-20&&b.x<g.w+20&&b.y>45&&b.y<744)
 for(let e of g.foes){
 if(e.h<=0)continue
 e.hit-=dt;e.freeze-=dt;e.a=angle(e,p)
 if(e.freeze<=0){
 if(e.boss){
 commandBoss(g,e,dt)
 }else{e.x+=Math.cos(e.a)*e.v*dt;e.y+=Math.sin(e.a)*e.v*dt}
 if(dist(e,p)<e.r+12){hurt(g);if(!e.boss){e.x-=Math.cos(e.a)*40;e.y-=Math.sin(e.a)*40}}
 }}
 g.foes=g.foes.filter(e=>e.h>0);g.fx=g.fx.filter(f=>(f.age+=dt)<f.d)
 if(g.mode!=='play')return
 if(g.boss&&g.boss.h<=0){
 if(s===3){g.wave++;g.boss=null;g.bossTime=g.t+25;p.life=Math.min(7,p.life+3);turrets(g);g.cb('wave')}
 else{g.mode='won';g.cb('won');return}}
 if(g.kills>=g.next){g.level++;g.next+=[0,19,31,52,89,115][g.level]||150;g.mode='choose';g.cb('choose')}
}



