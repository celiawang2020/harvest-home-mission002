import {skills} from './core.mjs'
const regions=[[51,37,316,334],[475,34,303,341],[863,43,362,340],[50,465,347,293],[447,487,365,263],[851,430,378,366],[26,923,399,223],[478,808,326,387],[868,833,365,338]]
const atlas=new Image(),arena=new Image();atlas.src='atlas.webp';arena.src='arena.webp'
const tau=Math.PI*2,pi=Math.PI,cyan='#64fff6',orange='#ffb340',pink='#ff4364'
const c=document.querySelector('canvas').getContext('2d',{alpha:false})
let w,wide,scale,bg
export function resize(W){
 w=W;wide=w>760;scale=Math.min(2,Math.max(1,devicePixelRatio*innerHeight/760))
 c.canvas.width=Math.round(w*scale);c.canvas.height=Math.round(760*scale)
 bg=null
}
function background(s){
 bg=document.createElement('canvas');bg.width=w;bg.height=760;let b=bg.getContext('2d')
 b.fillStyle='#142336';b.fillRect(0,0,w,760)
 if(!arena.naturalWidth){bg=null;return}
 if(wide){
 b.drawImage(arena,0,0,780,1560,0,0,w,760)
 for(let x=60;x<w-60;x+=312)b.drawImage(arena,92,157,Math.min(596,(w-60-x)*1.91),1226,x,73,Math.min(312,w-60-x),624)
 }else b.drawImage(arena,0,0,w,760)
 b.fillStyle=['#0c152c87','#092e50a2','#310f36a0','#180e27a0'][s];b.fillRect(0,0,w,760)
 b.strokeStyle='#8ccce01a';b.lineWidth=1
 for(let x=w/2%65;x<w;x+=65){b.beginPath();b.moveTo(x,65);b.lineTo(x,690);b.stroke()}
 for(let y=100;y<700;y+=65){b.beginPath();b.moveTo(0,y);b.lineTo(w,y);b.stroke()}
 b.fillStyle='#ddeeff15';b.textAlign='center';b.font='italic 900 146px Arial';b.fillText(s===3?'∞':'0'+(s+1),w/2,426)
}
function sprite(id,x,y,r,a=0,h=r){c.save();c.translate(x,y);c.rotate(a);c.drawImage(atlas,...regions[id],-r/2,-h/2,r,h);c.restore()}
function line(x,y,X,Y,col,size=2){c.strokeStyle=col;c.lineWidth=size;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
function circle(x,y,r,col,size=0,a=0,b=tau){
 c.beginPath();c.arc(x,y,Math.max(.01,r),a,b)
 if(size){c.lineWidth=size;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}}
function glow(x,y,r,col){let gr=c.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,col);gr.addColorStop(1,col.slice(0,7)+'00');circle(x,y,r,gr)}
function label(s,x,y,col,size=15){c.font='900 '+size+'px system-ui';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#07131d';c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y)}
export function draw(g,sticks){
 if(!atlas.naturalWidth)return
 let {p,t,stage:s}=g
 if(!bg)background(s)
 c.setTransform(c.canvas.width/w,0,0,c.canvas.height/760,0,0)
 if(bg)c.drawImage(bg,0,0,w,760)
 c.save();c.translate(g.shake*Math.sin(t*73),g.shake*Math.cos(t*97))
 c.lineCap='round'
 const color=['#ffab47','#65e4ff','#fe6bbb','#a476ff'][s]
 for(let x of [13,w-13])for(let y=127;y<700;y+=116){glow(x,y,32,color+'99');line(x,y-11,x,y+11,color,4)}
 for(let u of g.guns){
 let open=u.time>=2.55,k=u.k,x=u.x,y=u.y,col=open?cyan:pink
 if(!u.shot&&u.time>.65){c.setLineDash([9,8]);for(let i=-1;i<=1;i++){let a=u.lock+i*(k?.37:.26);line(x,y,x+600*Math.cos(a),y+600*Math.sin(a),'#ff647e92',2)}c.setLineDash([])}
 glow(x,y,55,col+'aa');sprite(5,x,y,65);sprite(k+3,x,y,48,open?0:(u.lock||0)+(k?0:pi),39)
 circle(x,y,36+Math.sin(t*7)*3,col,3)
 if(open&&!g.taken){
 let a=Math.atan2(y-p.y,x-p.x),d=Math.hypot(x-p.x,y-p.y)
 for(let j=0;j<3;j++){let l=d-54-j*12+(t*28)%12;if(l<32)continue
 let X=p.x+l*Math.cos(a),Y=p.y+l*Math.sin(a)
 for(let sign of [-1,1])line(X,Y,X-8*Math.cos(a+sign*.65),Y-8*Math.sin(a+sign*.65),cyan,3)}
 }
 if(open){circle(x,y,44,'#bafffb',2,-pi/2,-pi/2+tau*Math.max(.01,(10-u.time)/7.45))}
 label((open?'夺取 ':'待过热 ')+skills[k][0],x,y-49,col,wide?21:14)
 }
 for(let e of g.foes){
 let x=e.x,y=e.y,r=e.r,a=e.a+pi/2
 circle(x,y+5,r*1.04,'#03081370')
 if(e.boss){glow(x,y,r*2,'#ff234488');circle(x,y,r+10,pink,3,t*3,t*3+4.6)
 for(let i=0;i<6;i++){let z=t+i*tau/6;sprite(1,x+Math.cos(z)*r,y+Math.sin(z)*r,28,z+pi/2)}
 sprite(2,x,y,78,a);sprite(7,x,y,52,a)
 if(e.shoot<.65){circle(x,y,r+14,'#ff7266',2);if(e.lock!=null)line(x,y,x+Math.cos(e.lock)*900,y+Math.sin(e.lock)*900,'#ff5a5366',3)}
 }else sprite(e.tank?2:1,x,y,r*2.4,a)
 if(e.freeze>0){circle(x,y,r+3,'#80faff77');circle(x,y,r+3,cyan,2)}
 if(e.hit>0)circle(x,y,r,'#fff8')
 if(e.tank&&!e.boss)line(x-r,y-r-6,x-r+2*r*e.h/e.max,y-r-6,'#ffae70',3)
 }
 if(g.blades.length){circle(p.x,p.y,63,'#48ffbf52',1.5);for(let b of g.blades){let col=g.combos.includes(3)?orange:cyan
 circle(p.x,p.y,63,col+'99',5,b.a-.59,b.a);circle(b.x,b.y,10,col,4,t*12,t*12+4.3);circle(b.x,b.y,6,'#fff')}}
 for(let b of g.bullets){
 let x=b.x,y=b.y,a=b.a
 if(b.type==='bad')continue
 let r=b.type==='rail'?56:b.type==='missile'?22:13
 let X=x-Math.cos(a)*r,Y=y-Math.sin(a)*r
 line(x,y,X,Y,b.c+'66',8);line(x,y,X,Y,b.c,4);circle(x,y,2.7,'#fff')
 }
 glow(p.x,p.y,48,'#25dfff92')
 circle(p.x,p.y,26,p.inv>0?'#fff':cyan,p.inv>0?3:1.5)
 c.save();c.translate(p.x,p.y);c.rotate(p.dir+pi/2)
 for(let side of [-1,1]){line(side*9,15,side*9,23+Math.random()*12,cyan,4);line(side*9,17,side*9,24,'white',2)}
 sprite(0,0,0,47)
 if(g.levels[0])sprite(3,-22,-4,30,pi/2,24)
 if(g.levels[1])sprite(4,22,-4,30,-pi/2,24)
 if(g.aim!=null){c.setLineDash([6,7]);line(0,-34,0,-220,'#fcffe997',2);c.setLineDash([])}
 c.restore()
 c.globalCompositeOperation='lighter'
 for(let f of g.fx){
 let q=f.age/f.d,R=f.r*(1-(1-q)**3),x=f.x,y=f.y,col=f.c
 c.globalAlpha=Math.max(0,1-q)
 if(f.type==='bolt'){
 let X=x,Y=y;for(let j=1;j<=7;j++){let a=x+(f.tx-x)*j/7+(j===7?0:Math.sin(j*f.seed)*9),b=y+(f.ty-y)*j/7+(j===7?0:Math.cos(j*f.seed)*9)
 line(X,Y,a,b,'#297aff88',7);line(X,Y,a,b,'#adfaff',2);X=a;Y=b}
 }else if(f.type==='gem'){let k=q*q;circle(x+(p.x-x)*k,y+(p.y-y)*k-32*Math.sin(q*pi),3,col)}
 else if(f.type==='beam'){let X=x+R*Math.cos(f.a),Y=y+R*Math.sin(f.a);line(x,y,X,Y,col==='#ff4758'?'#ff134955':'#12dcff55',12);line(x,y,X,Y,col,3)}
 else if(f.type==='vortex'){for(let j=0;j<4;j++)circle(x,y,(1-q)*f.r,col,5,q*7+j*1.57,q*7+j*1.57+1.1)}
 else if(f.type==='pop'){
 if(f.r>10){glow(x,y,R*1.36,'#ff6b24b0');circle(x,y,R,col,2)}
 for(let j=0;j<6;j++){let a=j*pi/3+f.phase,dx=R*Math.cos(a),dy=R*Math.sin(a);line(x+dx*.55,y+dy*.55,x+dx,y+dy,col,2)}
 }else{circle(x,y,R,col,3);circle(x,y,R*.85,col+'29')}
 }
 c.globalCompositeOperation='source-over';c.globalAlpha=1
 for(let b of g.bullets)if(b.type==='bad'){glow(b.x,b.y,17,'#ff1349');circle(b.x,b.y,7,'#fd153b');circle(b.x,b.y,4,'#fff1d3')}
 c.restore()
 if(g.flash>0){c.strokeStyle='rgba(255,36,45,'+g.flash*2+')';c.lineWidth=24;c.strokeRect(0,0,w,760)}
 for(let v of sticks.values()){circle(v.x,v.y,wide?57:33,'#e9ffff44',3);circle(v.cx,v.cy,wide?24:14,v.right?'#ffc04899':'#8efffa99')}
 if(g.comboTime>0&&g.chain>3)label(g.chain+' 连破',w/2,wide?136:118,'#ffce56',wide?26:17)
}


