import {createGame,canPlace,fullLines,place,useTool,canAct,hasMove,deal,reap,CROPS} from './engine.js'
const $=id=>document.getElementById(id),field=$('field'),pop=$('pop'),key='hh-orchard-1',names=['风车','水井','蜂房'],powers=['缩小块','收四格','收同色'],trees=['苹果','樱花','金橘'],icon=k=>'<i style="--x:'+k%3*50+'%;--y:'+Math.floor(k/3)*50+'%"></i>',day=()=>new Date().toDateString()
let m={name:'丰收小院',fruit:[],sun:0,stock:0,stars:0,streak:0,shuffles:1,sound:true,best:0},saved,storage=true
try{saved=JSON.parse(localStorage.getItem(key));if(saved) Object.assign(m,saved.meta)
else{const old=JSON.parse(localStorage.getItem('harvest-home-v1'));if(old?.repaired?.length===3)m.old=old}}catch{storage=false}
let g=createGame(Date.now(),m.old),slot=0,tool=-1,drag,ctx,toast,prev='',lastDay=day()
if(saved)Object.assign(g,saved.game)
delete m.old
function save(){try{localStorage.setItem(key,JSON.stringify({meta:m,game:g}))}catch{storage=false}}
const first=()=>g.hand.findIndex(Boolean),ri=c=>CROPS.indexOf(c),ready=()=>m.fruit.length&&m.planted!==day(),goal=()=>18+6*Math.min(5,m.fruit.length),grown=()=>g.repaired.every(Boolean)
slot=first()
function play(n=0){
 if(!m.sound)return
 try{ctx??=new AudioContext();ctx.resume()
 for(let j=0;j<=Math.min(n,6);j++){const o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime+j*.065
 o.frequency.setValueAtTime([330,440,554,660,880,1108,1320][j],t);o.frequency.exponentialRampToValueAtTime(o.frequency.value*1.15,t+.08);v.gain.setValueAtTime(.063,t);v.gain.exponentialRampToValueAtTime(.0001,t+.23);o.connect(v).connect(ctx.destination);o.start(t);o.stop(t+.24)}}catch{}
}
function say(s){let el=$('toast');el.textContent=s;toast?.cancel();toast=el.animate([{opacity:0,scale:'.9'},{opacity:1,scale:'1',offset:.1},{opacity:1,offset:.77},{opacity:0}],1300)}
function burst(list,big){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const ends=[...$('tools').children].map(e=>e.getBoundingClientRect()),rects=[...field.children].map(e=>e.getBoundingClientRect())
 list.forEach(({i,crop},j)=>{let a=rects[i],b=ends[ri(crop)],x=a.x+a.width/2,y=a.y+a.height/2
 for(let q=0;q<(big?6:3);q++){let e=document.createElement('div');e.className='fx';let r=q?8:a.width*.87
 e.style.cssText='width:'+r+'px;height:'+r+'px;left:'+(x-r/2)+'px;top:'+(y-r/2)+'px;'
 if(!q)e.innerHTML=icon(ri(crop));else e.style.cssText+='border-radius:40%;background:'+['#fff','#ffc633','#ff9299','#fff98a','#aeef53','#fff'][q]
 document.body.append(e)
 let end=q?'translate('+(Math.random()*130-65)+'px,'+(Math.random()*140-90)+'px) rotate(220deg)':'translate('+(b.x+b.width/2-x)+'px,'+(b.y+b.height/2-y)+'px)'
 e.animate([{transform:'scale(1)'},{transform:'translateY(-18px) scale(1.3)',offset:.26},{transform:end+' scale(.2)',opacity:0}],{duration:q?520:720,delay:j*18,fill:'both'}).onfinish=()=>e.remove()
 }})
}
function shape(p,u){let w=1+Math.max(...p.cells.map(a=>a[0])),size=u||Math.min(7.5,26/w,17/(1+Math.max(...p.cells.map(a=>a[1]))))+'cqw'
 return '<div class="shape" style="grid-template-columns:repeat('+w+','+size+')">'+p.cells.map(([x,y])=>'<b class="plant '+p.crop+'" style="grid-area:'+(y+1)+'/'+(x+1)+'">'+icon(ri(p.crop))+'</b>').join('')+'</div>'}
function render(){
 save();$('home').textContent=m.name+' ✎';$('audio').textContent=m.sound?'♫':'×';$('score').textContent='★ '+m.stars
 let view=[...g.repaired,...m.fruit,m.planted].join(',')
 if(view!==prev){prev=view;$('village').innerHTML=g.repaired.map((v,k)=>v?'<div style="position:absolute;left:'+ [35,57,78][k]+'%;bottom:15%;width:19%">'+icon(k+3).replace('style="','style="bottom:0;')+'</div>':'').join('')+
 m.fruit.slice(-4).map((t,k)=>'<div style="position:absolute;left:'+(28+k*9)+'%;bottom:1%;width:'+(k===Math.min(m.fruit.length,4)-1&&m.planted===day()&&!m.harvested?9:15)+'%">'+icon(t+6).replace('style="','style="bottom:0;')+'</div>').join('')}
 $('orchard').textContent=ready()?'果园成熟 · 采收':!grown()?'果园 · 修好 '+g.repaired.filter(Boolean).length+'/3':m.stock>=goal()?'＋ 种一棵树':'果园 '+m.stock+'/'+goal()
 $('orchard').classList.toggle('ready',!!ready()||grown()&&m.stock>=goal())
 $('tools').innerHTML=names.map((n,k)=>'<button class="'+(g.tools[k]?'on ':'')+(tool===k?' chosen':'')+'">'+icon(g.repaired[k]?k+3:k)+'<span>'+(g.tools[k]?powers[k]:n)+'<small>'+(g.tools[k]?(tool===k?'取消':'可使用'):(g.repaired[k]?'充能 ':'修复 ')+(g.repaired[k]?g.charge[k]:g.progress[k])+'/6')+'</small></span></button>').join('')
 ;[...$('tools').children].forEach((e,k)=>e.onclick=()=>{if(!g.tools[k])return say(['小麦','胡萝卜','鲜花'][k]+'收满 6 个 · '+powers[k]);if(!k)return act(useTool(g,k));tool=tool===k?-1:k;render()})
 field.innerHTML=g.board.map((c,i)=>'<div class="cell '+(c?'plant '+c:tool<0&&(!g.moves&&slot===0&&g.hand[0]?.crop==='wheat'&&g.hand[0]?.cells[2]?.[0]===2&&i>=27&&i<=29||g.moves===1&&slot===1&&m.streak&&g.hand[1]?.cells.length===2&&g.hand[1].cells[1][1]===1&&(i===23||i===29)&&g.board.slice(18,23).every(Boolean))?'hint':'')+'">'+(c?icon(ri(c)):'')+'</div>').join('')
 $('tray').innerHTML=g.hand.map((p,i)=>'<div class="slot '+(slot===i&&tool<0?'active':'')+'">'+(p?shape(p):'')+'</div>').join('')
 $('status').textContent=tool===3?'点一格，收获整行和整列':tool>0?(tool===1?'点选一片田地，收获 2×2 格':'点一种作物，收获全场同类'):!hasMove(g)?'田地满了 · 用上方工具或换一手':!g.moves&&slot===0&&g.hand[0]?.crop==='wheat'&&g.hand[0]?.cells[2]?.[0]===2?'点亮格种下小麦，凑满一行收获':m.streak?'连收 ×'+m.streak+'  ·  再收一线触发连锁':m.fruit.length?trees[m.fruit.at(-1)]+'树加成 · '+['小麦','鲜花','胡萝卜'][m.fruit.at(-1)]+'双倍入库':'横竖满线收获  ·  双线引爆周围作物'
 const sun=document.createElement('button');sun.id='sun';sun.disabled=m.sun<4;sun.className=m.sun>=4?'full':'';sun.textContent=tool===3?'取消':m.sun>=4?'☀ 十字收割':'☀ '+m.sun+'/4';sun.onclick=()=>{tool=tool===3?-1:3;render()};$('status').prepend(sun)
 $('shuffle').textContent='换一手 '+m.shuffles;$('note').textContent=storage?'第 '+g.season+' 季 · 本季 '+g.total+' 株':'未能存档'
}
function act(out){
 if(!out.ok)return say(out.reason==='already_small'?'已经是最小的拼块':tool>0?'请点有作物的位置':'这里放不下')
 let lines=(out.rows?.length||0)+(out.cols?.length||0),extra=0
 m.sun=Math.min(4,m.sun+lines);if(out.planted)m.streak=lines?m.streak+1:0
 if(lines>=2||lines&&m.streak>=2){
 let around=new Set()
 for(let i of out.indices)for(let j of [i-6,i+6,i-1,i+1])if(g.board[j]&&Math.abs(j%6-i%6)<=1)around.add(j)
 let more=reap(g,around);extra=more.cleared.length;out.cleared.push(...more.cleared);out.repairs.push(...more.repairs)
 }
 let bonus=m.fruit.length?out.cleared.filter(c=>ri(c.crop)===[0,2,1][m.fruit.at(-1)]).length:0;let n=out.cleared.length,big=lines>=2||lines&&m.streak>1
 if(n){burst(out.cleared,big);m.stock+=n+bonus;m.stars+=n*(big?20:10);m.best=Math.max(m.best,g.total)
 let msg=(big?(lines>=2?lines+' 线大丰收！':'连锁丰收！'):'收获 ')+' +'+n
 if(bonus)msg+=' · 入库额外+'+bonus; if(out.repairs.length)msg+=' · '+out.repairs.map(k=>names[k]).join('、')+'建成'
 else if(grown()&&m.stock>=goal())msg+=' · 可以种树了'
 say(msg);if(big)field.animate([{transform:'scale(.97)'},{transform:'scale(1.02)'},{transform:'none'}],320)}
 play(big||out.repairs.length?6:n?3:0);tool=-1;slot=first()
 if(!canAct(g)&&!m.shuffles&&m.sun<4)g.ended=true
 render();if(g.ended)finish()
}
function clearPreview(){for(let c of field.children)c.classList.remove('line','preview')}
function pos(e,offset){
 let a=field.children[0].getBoundingClientRect(),step=field.children[1].getBoundingClientRect().left-a.left,p=g.hand[slot]
 let x=Math.round((e.clientX-a.left-a.width/2)/step-(offset?Math.max(...p.cells.map(c=>c[0]))/2:0)),y=Math.round((e.clientY-a.top-a.height/2)/step-(offset&&e.pointerType==='touch'?1.35:0)-(offset?Math.max(...p.cells.map(c=>c[1]))/2:0))
 if(offset){x=Math.min(x,5-Math.max(...p.cells.map(c=>c[0])));y=Math.min(y,5-Math.max(...p.cells.map(c=>c[1])))}
 return [x,y]
}
$('tray').onpointerdown=e=>{
 let i=[...$('tray').children].indexOf(e.target.closest('.slot'));if(!g.hand[i]||drag||g.ended)return
 slot=i;tool=-1;render();$('tray').setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId}
}
$('tray').onpointermove=e=>{
 if(drag?.id!==e.pointerId)return
 if(!drag.el&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return
 let p=g.hand[slot],r=field.getBoundingClientRect()
 if(!drag.el){drag.el=document.createElement('div');drag.el.className='ghost';drag.el.innerHTML=shape(p,r.width/6+'px');document.body.append(drag.el)}
 let [x,y]=pos(e,true);clearPreview();drag.el.style.cssText='opacity:.84;transform:translate(-50%,-50%);left:'+e.clientX+'px;top:'+(e.clientY-(e.pointerType==='touch'?r.width*.225:0))+'px'
 drag.valid=e.clientY<=r.bottom+(e.pointerType==='touch'?r.width*.23:0)&&e.clientX>=r.left&&e.clientX<=r.right&&canPlace(g,p,x,y)
 if(drag.valid){drag.xy=[x,y];let b=g.board.slice();for(let [a,d] of p.cells){let j=(d+y)*6+a+x;b[j]=p.crop;field.children[j].classList.add('preview')}
 fullLines(b).indices.forEach(i=>field.children[i].classList.add('line'));drag.el.style.opacity=.3}
}
$('tray').onpointercancel=()=>{drag?.el?.remove();drag=null;clearPreview()}
$('tray').onpointerup=e=>{if(drag?.id!==e.pointerId)return;let d=drag;$('tray').onpointercancel();if(d.valid)act(place(g,slot,...d.xy))}
field.onclick=e=>{if(drag||g.ended)return;let i=[...field.children].indexOf(e.target.closest('.cell'));if(i<0)return
 if(tool===3){let ids=g.board.flatMap((c,j)=>c&&(i%6===j%6||Math.floor(i/6)===Math.floor(j/6))?[j]:[]);if(!ids.length)return say('这条十字线上没有作物');m.sun=0;return act({ok:true,...reap(g,ids,true)})} if(tool>0)return act(useTool(g,tool,i))
 let p=g.hand[slot],x=i%6,y=Math.floor(i/6)
 for(let [a,b] of p.cells)if(canPlace(g,p,x-a,y-b))return act(place(g,slot,x-a,y-b))
 say('放不下，试试另一块')}
function modal(title,body,buttons){
 pop.innerHTML='<h2>'+title+'</h2>'+body
 for(let [label,fn] of buttons){let b=document.createElement('button');b.textContent=label;if(fn)b.className='green';b.onclick=()=>{pop.close();fn?.()};pop.append(b)}
 pop.oncancel=e=>{if(g.ended)e.preventDefault()};pop.showModal()
}
function season(){
 let a=g;g=createGame(Date.now(),{version:1,repaired:a.repaired,season:a.season+1});g.progress=a.progress;g.charge=a.charge;slot=0;tool=-1;m.streak=0;m.shuffles=Math.max(1,m.shuffles);render();say('新一季 · 小院和收获都在')}
function finish(){modal('本季收获 '+g.total+' 株','<p>田地放满了！最佳纪录 '+m.best+' 株。<br>修复进度和果园都会保留。</p>',[['下一季',season]])}
$('again').onclick=()=>modal('开始下一季？','<p>清空田地，保留修复进度、果园和星星。<br>已建成的工具会重新可用。</p>',[['继续本季'],['换季',season]])
$('shuffle').onclick=()=>{if(!m.shuffles)return say('下一季补充，果园成熟也能获得');m.shuffles--;for(let a=0;a<30;a++){g.hand=deal(g);if(hasMove(g))break}
 if(!hasMove(g))g.hand[0].cells=[[0,0]]
 slot=0;tool=-1;play(2);render()}
$('audio').onclick=()=>{m.sound=!m.sound;play(1);render()}
$('home').onclick=()=>{modal('给小院起名','<input maxlength="8" aria-label="小院名称"><p>已收集 '+m.stars+' 颗星 · 单季最多 '+m.best+' 株</p>',[['返回'],['保存',()=>{m.name=pop.querySelector('input').value.trim()||m.name;render()}]]);pop.querySelector('input').value=m.name}
$('help').onclick=()=>modal('丰收小院','<p>拖动下方拼块，也能先选块再点空地。<br>横行或竖列种满就能收获。一次收多线，或连续两手都有收获，会带走相邻作物。</p><p>收满 4 条线，点太阳可收获十字行列。每种收满 6 株，建成对应设施。点上方绿色按钮使用工具。满盘也能换季，保留建设进度。</p><p>三座建好后，收获可换树苗。隔天回果园采收，不会过期。进度仅保存在本浏览器。</p>',[['继续种植',()=>{}]])
$('orchard').onclick=()=>{
 let count=trees.map((t,k)=>t+' ×'+m.fruit.filter(v=>v===k).length).join('　')
 if(ready())return modal('果园成熟啦',icon(m.fruit.at(-1)+6)+'<p>上次种的'+trees[m.fruit.at(-1)]+'树长大了。<br>采收可得 2 次换手，充满所有已建工具。</p>',[['稍后'],['采收',()=>{m.planted=day();m.harvested=true;m.shuffles+=2;g.tools=g.repaired.map(Number);prev='';play(6);render();say('工具充满 · 换手 +2')}]])
 let can=grown()&&m.stock>=goal()
 modal('我的果园 · '+m.fruit.length+' 棵','<p>'+count+'</p><p>'+(grown()?'库存 '+m.stock+' 株 · 种树需要 '+goal()+' 株':'先修好风车、水井和蜂房。<br>已经收获的 '+m.stock+' 株会存着。')+'</p><p>'+(m.fruit.length?'明天回来采收，可充满工具并获得两次换手。':'今天种树，明天采收。')+'<br>最新的树让对应作物双倍入库。<br>苹果配小麦，樱花配鲜花，金橘配胡萝卜。<br>院前展示最近四棵，所有树计入收藏。</p>'+(can?'<div style="display:flex;justify-content:space-around">'+[6,7,8].map(icon).join('')+'</div>':''),[...(can?trees.map((t,k)=>['种'+t,()=>{m.stock-=goal();m.fruit.push(k);m.planted=day();m.harvested=false;render();play(5);say('种下了'+t+'树 · 明天见')}]):[]),['返回']])
}
render();if(g.ended)finish()
setInterval(()=>{if(day()!==lastDay){lastDay=day();prev='';render()}},15000)



