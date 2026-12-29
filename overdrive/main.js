import {init,step,grant,skills,recipes,maps,choices,surge} from './core.mjs'
import {draw,resize} from './draw.js'
import {createAudio} from './audio.js'
const $=id=>document.getElementById(id),modal=$('modal'),hud=$('hud'),game=$('game'),audio=createAudio(),canvas=document.querySelector('canvas')
const key='reclaim-evo-1'
let profile={unlocked:0,speed:1,book:[],best:[0,0,0,0],kit:null,muted:false},persist=true
try{Object.assign(profile,JSON.parse(localStorage.getItem(key)))}catch{persist=false}
function save(){try{localStorage.setItem(key,JSON.stringify(profile))}catch{persist=false}}
save()
if(profile.muted)audio.toggle()
let stage=profile.unlocked,g,w,wide,active=false,timer,stamp=0,tipUntil=0
const sticks=new Map(),keys=new Set()
function layout(){
 const r=innerWidth/innerHeight
 let W=active?w:r>1?Math.min(1700,Math.max(1030,Math.round(760*r))):390
 let h=Math.min(innerHeight,innerWidth*760/W)
 game.style.width=h*W/760+'px';game.style.height=h+'px'
 if(w!==W){w=W;wide=w>760;resize(w)}
}
layout()
function resetInput(){sticks.clear();keys.clear();if(g){g.aim=null;g.target=null}}
function btn(text,fn,cls=''){
 let b=document.createElement('button');b.className=cls;b.innerHTML=text;b.onclick=fn;return b
}
const icon=k=>'<span class="icon" style="--t:'+skills[k][2]+'">'+skills[k][3]+'</span>'
function panel(tag,title,body='',cls=''){
 resetInput();modal.className='';modal.innerHTML='<div class="panel '+cls+'"><div class="logo">'+tag+'</div><h2>'+title+'</h2>'+body+'</div>';return modal.firstChild
}
function row(p,...bs){let r=document.createElement('div');r.className='row';r.append(...bs);p.append(r)}
function home(){
 active=false;layout();hud.hidden=true;resetInput();modal.className='home'
 modal.innerHTML='<div class="start"><div><div class="logo">RECLAIM</div><h1>夺械突围</h1><div class="subtitle">超载进化</div></div><div id="menu"><p>'+(wide?'左侧移动　右侧瞄准　松手自动射击':'拖动战车自动射击 · 靠近蓝圈夺炮')+'</p></div></div>'
 let m=$('menu')
 m.append(btn('出击　›　'+maps[stage],start,'go'))
 row(m,btn('关卡 / 武装',hangar),btn('进化图鉴 '+profile.book.length+'/10',()=>book(home)))
 let extra=btn('弹速 ×'+profile.speed+'　·　操作设置',()=>settings(home),'settings')
 m.append(extra);let d=document.createElement('small');d.textContent=(!persist?'存档不可用 · ':'')+(wide?'横屏双控  /  可用键鼠':'转横屏启用双控')+'　·　最高 '+profile.best[stage]+' 分';m.append(d)
}
function hangar(){
 let p=panel('SECTOR','选择战区','<div id="levels"></div><p>通关解锁新武装，下次出击可带一件。</p><div id="kits"></div>')
 maps.forEach((m,i)=>{let b=btn((i===3?'∞':'0'+(i+1))+'　'+m+'<small>'+(i>profile.unlocked?'通过上一关解锁':'最高 '+profile.best[i]+' 分')+'</small>',()=>{stage=i;hangar()},stage===i?'go':'');b.disabled=i>profile.unlocked;$('levels').append(b)})
 for(let k of [null,6,7]){let b=btn(k==null?'标准炮':skills[k][0],()=>{profile.kit=k;save();hangar()},profile.kit===k?'go':'');b.disabled=k!=null&&profile.unlocked<k-5;$('kits').append(b)}
 row(p,btn('返回',home),btn('开始战斗',start,'go'))
}
function settings(back){
 let p=panel('CONTROL','操控与弹速','<p>我方弹速　<strong id="value">×'+profile.speed+'</strong></p><input aria-label="我方弹速" type="range" min="0.65" max="1.8" step="0.05" value="'+profile.speed+'"><small>0.65×　　飞行速度，射击频率不变　　1.8×</small><p>竖屏拖动移动，横屏左侧滑动移动、右侧滑动瞄准。松开右手自动锁敌。开局前旋转屏幕切换布局。</p><p>键盘 WASD 移动，右键瞄准。满能量点超载或按空格。躲红弹，抢蓝圈，击败首领。</p>')
 p.querySelector('input').oninput=e=>{profile.speed=+e.target.value;$('value').textContent='×'+profile.speed;if(g)g.bulletSpeed=profile.speed;save()}
 row(p,btn('恢复原速',()=>{profile.speed=1;if(g)g.bulletSpeed=1;save();settings(back)}),btn('完成',back,'go'))
}
function book(back){
 let p=panel('FUSION','进化图鉴','<div class="log">'+recipes.map(([a,b,name,d],i)=>'<div class="'+(profile.book.includes(i)?'done':'')+'">'+(profile.book.includes(i)?'◆ ':'◇ ')+name+'<small>'+skills[a][0]+' ＋ '+skills[b][0]+'</small><small>'+d+'</small></div>').join('')+'</div>')
 row(p,btn('返回',back))
}
function start(){
 active=false;layout();active=true;resetInput();resize(w);clearTimeout(timer);$('msg').textContent='';tipUntil=0
 modal.innerHTML='';modal.className='';hud.hidden=false
 g=init(stage,profile.kit,onEvent,w);g.bulletSpeed=profile.speed;stamp=performance.now()
 audio.play('dock');refresh()
}
function say(text,d=1500){
 let m=$('msg');clearTimeout(timer);m.textContent=text
 m.animate([{opacity:0,transform:'translate(-50%,15px) scale(.76)'},{opacity:1,transform:'translate(-50%,0) scale(1.12)',offset:.6},{transform:'translate(-50%,0)'}],270)
 timer=setTimeout(()=>m.textContent='',d)
}
function choose(){
 const opts=choices(g),count=g.levels.slice(2).filter(Boolean).length
 const p=panel('LEVEL '+g.level,'选择强化','<p>辅助槽 '+count+' / 3　·　满槽后本局只能强化</p><div class="cards"></div>','choose')
 for(let k of opts){
 let [name,d,col]=skills[k],found=recipes.filter(([a,b])=>!g.levels[k]&&(a===k&&g.levels[b]||b===k&&g.levels[a]))
 let r=recipes.find(([a,b])=>a===k||b===k)
 let hint=g.levels[k]?'强化至 Lv.'+(g.levels[k]+1)+' · 伤害或数量提升':found.length?'进化　'+found.map(v=>v[2]).join(' + ')+'<br>'+found[0][3]:'搭配 '+skills[r[0]===k?r[1]:r[0]][0]+' → '+r[2]
 if(g.levels[k]>=6){name='战地补给';d='恢复 2 格装甲并充满超载';hint=skills[k][0]+'已满级'} let b=btn((g.levels[k]>=6?'<span class="icon">+</span>':icon(k))+'<div><b>'+name+'</b><small>'+d+'</small><em>'+hint+'</em></div>',()=>{if(g.mode!=='choose')return;resume();grant(g,k);refresh()},'card')
 b.style.setProperty('--t',col);p.lastChild.append(b)}
}
function pause(){
 if(!active||!['play','paused'].includes(g.mode))return
 g.mode='paused';audio.stop()
 let p=panel('PAUSE',maps[stage],'<p>击破 '+g.kills+'　·　夺炮 '+g.taken+'　·　进化 '+g.combos.length+'</p><p>'+g.combos.map(i=>recipes[i][2]).join('　')+'</p>')
 row(p,btn('弹速 ×'+profile.speed,()=>settings(pause)),btn('进化图鉴',()=>book(pause)))
 row(p,btn('结束本局',()=>{let q=panel('EXIT','放弃本局？','<p>本局武装将清空，已记录的进化图鉴保留。</p>');row(q,btn('返回战斗',resume,'go'),btn('确认退出',home))}),btn('继续',resume,'go'))
}
function resume(){modal.innerHTML='';g.mode='play';stamp=performance.now();resetInput()}
function result(win){
 let unlock=''
 if(win&&profile.unlocked===stage&&stage<3){
 profile.unlocked++
 if(stage<2){profile.kit=stage+6;unlock='新武装已装配 · '+skills[stage+6][0]+'<br>'+skills[stage+6][1]}else unlock='无尽围城已解锁 · 挑战连续首领'
 }
 profile.best[stage]=Math.max(g.score,profile.best[stage]);save()
 const p=panel(win?'VICTORY':'SIGNAL LOST',win?'突围成功':'战车损毁','<p>'+maps[stage]+'　·　'+g.score+' 分</p><h3>击破 '+g.kills+'　最高连破 '+g.max+'</h3><p>夺炮 '+g.taken+'　·　进化 '+g.combos.length+' 种<br>'+g.combos.map(i=>recipes[i][2]).join('　')+'</p><strong>'+(unlock||(!g.taken?'等炮台变蓝，靠近夺取敌炮':'试试另一条进化路线'))+'</strong>'+(!persist?'<p>浏览器禁止保存，进度只在当前页面有效。</p>':''))
 row(p,btn('主界面',home),btn('再战',start,win?'':'go'),...(win?[btn(stage===2?'无尽挑战':'下一关',()=>{stage++;start()},'go')]:[]))
}
function onEvent(kind,data){
 switch(kind){
 case 'choose':audio.play('restoration');choose();break
 case 'evo':audio.play('pierce-chain');tipUntil=g.t+1.2;say('进化 · '+data.map(r=>r[2]).join(' + '),2000);profile.book=[...new Set([...profile.book,...g.combos])];save();break
 case 'skill':if(data>=2){audio.play('dock');say(skills[data][0]+'  Lv.'+g.levels[data])}break
 case 'take':audio.play('reversal');if(g.t>tipUntil)say('夺取成功 · '+skills[data][0]);break
 case 'wave':audio.play('powered-exit');say('击退首领 · 修复装甲');break
 case 'surge':audio.play('reversal');say('超载 · 全弹齐射');break
 case 'hurt':audio.play('cut');break
 case 'shot':audio.play('front');break
 case 'boom':audio.play('left');break
 case 'refit':audio.play('restoration');say('装甲修复 · 超载就绪');break;case 'boss':audio.play('dock');say('首领来袭 · '+['破城者','冰港猎手','天穹主宰','围城巨兽'][stage]);break
 case 'won':case 'lost':audio.play(kind==='won'?'powered-exit':'failure');resetInput();setTimeout(()=>result(kind==='won'),440);break
 }
}
function update(id,html){html=String(html);if($(id).dataset.last!==html){$(id).dataset.last=html;$(id).innerHTML=html}}
function refresh(){
 let boss=g.boss,energy=Math.floor(g.energy)
 update('hp',Array.from({length:7},(_,i)=>'<i class="'+(i>=g.p.life?'off':'')+'"></i>').join(''))
 update('time',boss?'首领 '+Math.ceil(Math.max(0,boss.h)*100/boss.max)+'%':maps[stage]+'　'+Math.ceil(g.bossTime-g.t)+'s')
 $('track').firstChild.style.width=100*(boss?Math.max(0,boss.h/boss.max):g.kills/g.next)+'%'
 $('track').firstChild.style.background=boss?'#ff445c':'#4aeae2'
 update('tally','击破 '+g.kills+' <small>'+(boss?'消灭首领':'再击破 '+Math.max(0,g.next-g.kills)+' 升级')+'</small>')
 update('load',g.levels.map((v,i)=>v?icon(i):'').join(''))
 update('sound',audio.muted?'×':'♫')
 let b=$('power');if(b.dataset.q!==String(energy)){b.dataset.q=energy;b.className=energy===100?'ready':'';b.innerHTML='超载<br>'+(energy===100?'释放':energy+'%');b.style.background='radial-gradient(circle,#142335 58%,transparent 60%),conic-gradient(#ffae23 '+energy+'%,#223241 0)'}
 let hint=g.t<2.55?(wide?'左手移动 · 右手瞄准 · 躲红线':'拖动躲红线 · 自动射击'):g.guns.some(u=>u.time>=2.55)&&(!g.taken||g.t<11)?'驶入蓝圈，抢走敌炮':!g.taken?'先避开红线 · 等炮台变蓝':g.energy>=100?'超载已就绪 · 点击释放':boss?'避开红线，击破首领':''
 update('guide',hint);$('guide').hidden=!hint
}
$('power').onclick=()=>{if(g.mode==='play'&&!surge(g)&&g.energy>0&&g.energy<100)say('击破敌人积攒能量')}
$('pause').onclick=pause
$('sound').onclick=()=>{profile.muted=audio.toggle();save();refresh()}
function coords(e){let r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*w/r.width,y:(e.clientY-r.top)*760/r.height}}
function move(e){
 let v=sticks.get(e.pointerId);if(!v||g.mode!=='play')return
 let q=coords(e),dx=q.x-v.x,dy=q.y-v.y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx)
 let r=Math.min(wide?51:30,d);v.cx=v.x+Math.cos(a)*r;v.cy=v.y+Math.sin(a)*r;v.dx=dx;v.dy=dy
 if(v.right){if(v.mouse)v.cursor=q;else if(d>6)g.aim=a}
 else if(!wide||v.mouse)g.target={x:q.x,y:q.y-(e.pointerType==='touch'?47:0)}
}
canvas.onpointerdown=e=>{
 if(!active||g.mode!=='play')return
 let q=coords(e),right=wide&&(e.pointerType==='mouse'?keys.size>0||e.button===2:q.x>w/2)
 canvas.setPointerCapture(e.pointerId);sticks.set(e.pointerId,{...q,right,mouse:e.pointerType==='mouse'});move(e)
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointermove=move
canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=e=>{
 let v=sticks.get(e.pointerId);if(!v)return;sticks.delete(e.pointerId);if(v.right)g.aim=null;else g.target=null
}
function inputs(){
 for(const v of sticks.values())if(v.cursor)g.aim=Math.atan2(v.cursor.y-g.p.y,v.cursor.x-g.p.x)
 if(wide)for(let v of sticks.values())if(!v.right&&!v.mouse)g.target={x:g.p.x+v.dx*3,y:g.p.y+v.dy*3}
 if(keys.size)g.target={x:g.p.x+100*(keys.has('d')-keys.has('a')),y:g.p.y+100*(keys.has('s')-keys.has('w'))}
}
addEventListener('keydown',e=>{if(!active||g.mode!=='play')return
 let k=e.key.toLowerCase();if(['w','a','s','d'].includes(k))keys.add(k);if(k===' ')surge(g);if(k==='escape')pause()})
addEventListener('keyup',e=>{if(keys.delete(e.key.toLowerCase())&&g)g.target=null})
addEventListener('blur',()=>{if(active&&g.mode==='play')pause()})
addEventListener('resize',()=>{layout();if(!active&&modal.className==='home')home();else if(active&&g.mode==='play')pause()})
function tick(now){
 let dt=Math.min(.08,Math.max(0,(now-stamp)/1000));stamp=now
 if(active&&g.mode==='play'){
 while(dt>0&&g.mode==='play'){inputs();let d=Math.min(dt,1/120);step(g,d);dt-=d}
 draw(g,sticks);refresh()
 }
 requestAnimationFrame(tick)
}
home();requestAnimationFrame(tick)





