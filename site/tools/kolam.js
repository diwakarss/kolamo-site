// Kolam tools: draw and mirror
(()=>{
const NS='http://www.w3.org/2000/svg',T=window.TOOLS=window.TOOLS||{},m=Math
const sv=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);p&&p.append(e);return e}
const hx=(t,c,p,x)=>{const e=document.createElement(t);e.className=c;if(x)e.textContent=x;p.append(e);return e}
const dist=(a,b)=>m.hypot(a[0]-b[0],a[1]-b[1])
const ease=k=>k<.5?2*k*k:1-(2-2*k)**2/2
const pathD=p=>p.length?'M'+p.map(q=>q[0].toFixed(3)+' '+q[1].toFixed(3)).join('L'):''
// as the app's smoothPolyline
function spline(p,closed,steps){
const n=p.length,out=[p[0]]
if(n<3)return closed&&n==2?[...p,p[0]]:p.slice()
const at=i=>closed?p[(i+n)%n]:p[m.max(0,m.min(n-1,i))]
for(let i=0;i<(closed?n:n-1);i++){
const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2)
for(let k=1;k<=steps;k++){const t=k/steps,f=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);out.push([f(0),f(1)])}
}
return out
}
// as the app's pointInPolygon (even-odd)
function inside(pt,poly){let r=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const[xi,yi]=poly[i],[xj,yj]=poly[j];if(yi>pt[1]!=yj>pt[1]&&pt[0]<(xj-xi)*(pt[1]-yi)/(yj-yi)+xi)r=!r}return r}

// The 1-3-5-3-1 sikku line by the mirror-curve method. Each dot owns a unit cell; the line runs
// diagonally through cell-edge midpoints (doubled coords below), crosses at inner edges and
// bounces at the border and at four inner mirrors. With no mirrors it falls into 3 loops; this
// quarter-turn symmetric set of 4 joins them into 1. Coordinates: x right, y down.
function kolam(){
const has=(x,y)=>m.abs(x)+m.abs(y)<=2,mir=['-1,-2','2,-1','1,2','-2,1']
const kind=(X,Y)=>{const v=X&1,ok=v?has((X-1)/2,Y/2)&&has((X+1)/2,Y/2):has(X/2,(Y-1)/2)&&has(X/2,(Y+1)/2);return ok?(mir.includes(X+','+Y)?'m':'x'):'b'}
const dots=[],mids=[],seen=new Set(),loops=[]
for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)if(has(x,y))dots.push([x,y])
for(const[x,y]of dots)for(const[X,Y]of[[2*x,2*y-1],[2*x+1,2*y],[2*x,2*y+1],[2*x-1,2*y]])if(!mids.some(q=>q[0]==X&&q[1]==Y))mids.push([X,Y])
for(const[X,Y]of mids)for(const[ex,ey]of[[1,1],[-1,1],[1,-1],[-1,-1]]){
if(seen.has([X,Y,ex,ey]+'')||!(X&1?has((X+ex)/2,Y/2):has(X/2,(Y+ey)/2)))continue
let x=X,y=Y,dx=ex,dy=ey;const pts=[]
while(!seen.has([x,y,dx,dy]+'')){
seen.add([x,y,dx,dy]+'');seen.add([x+dx,y+dy,-dx,-dy]+'')
pts.push([x,y]);x+=dx;y+=dy
if(kind(x,y)!='x')x&1?dx=-dx:dy=-dy
}
loops.push(pts)
}
// drawing: midpoints (pushed out at the border, pulled in at mirrors) joined by cubic curves;
// at crossings the tangent leans along the edge so strands cross at about 70 degrees
const L=loops[0],n=L.length,pt=[],tan=[],kinds=[],poly=[],idx=[],cross=[]
const cell=(a,b)=>[m.round((a[0]+b[0])/4),m.round((a[1]+b[1])/4)]
L.forEach((P,i)=>{
const Q=L[(i+1)%n],k=kind(...P),c=cell(L[(i+n-1)%n],P),s=k=='x'?1:k=='b'?1.4:.6,lean=k=='x'?.72:0
const d=[(Q[0]-P[0])*(P[0]&1?lean:1),(Q[1]-P[1])*(P[0]&1?1:lean)],l=m.hypot(...d)
pt.push([c[0]+(P[0]/2-c[0])*s,c[1]+(P[1]/2-c[1])*s]);tan.push([d[0]/l,d[1]/l]);kinds.push(k)
})
poly.push(pt[0])
pt.forEach((a,i)=>{
const b=pt[(i+1)%n],ta=tan[i],tb=tan[(i+1)%n],h=dist(a,b)*.42,c1=[a[0]+ta[0]*h,a[1]+ta[1]*h],c2=[b[0]-tb[0]*h,b[1]-tb[1]*h]
idx.push(poly.length-1)
for(let k=1;k<=12;k++){const t=k/12,u=1-t,f=j=>u*u*u*a[j]+3*u*u*t*c1[j]+3*u*t*t*c2[j]+t*t*t*b[j];poly.push([f(0),f(1)])}
})
// over and under alternate along the line
let o=0;kinds.forEach((k,i)=>{if(k=='x')cross.push({at:idx[i],over:o++%2==0,p:pt[i]})})
return{lines:loops.length,segs:loops.reduce((s,l)=>s+l.length,0),poly,cross,dots,round:dots.filter(d=>inside(d,poly)).length}
}
const K=kolam()

// one clock per mount, so pause and cancel are exact
function clock(){
let tasks=[],raf=0,last=0,held=false
const loop=now=>{
raf=0;const dt=last?m.min(50,now-last):16;last=now
for(const t of tasks.slice()){if(!tasks.includes(t))continue;t.e+=dt;const k=m.min(1,t.e/t.d);t.f&&t.f(k);if(k>=1){tasks.splice(tasks.indexOf(t),1);t.done&&t.done()}}
if(!tasks.length||held)last=0;else if(!raf)raf=requestAnimationFrame(loop)
}
const kick=()=>{if(!raf&&!held&&tasks.length)raf=requestAnimationFrame(loop)}
return{
add(d,f,done,tag){tasks.push({d,f,done,tag,e:0});kick()},
drop(tag){tasks=tasks.filter(t=>t.tag!=tag)},
hold(v){held=v;if(v){cancelAnimationFrame(raf);raf=0;last=0}else kick()},
stop(){tasks=[];cancelAnimationFrame(raf);raf=0}
}
}

// shared board: dots, freehand and keyboard drawing
function board(root,o,onUse){
root.classList.add('t-kolam',o.cls)
let used=false
const use=e=>{if(used||e.type=='keydown'&&/^(Tab|Shift|Alt|Control|Meta)$/.test(e.key))return;used=true;onUse&&onUse()}
root.addEventListener('pointerdown',use,true);root.addEventListener('keydown',use,true)
const svg=sv('svg',{viewBox:o.vb.join(' '),class:'t-kolam-svg',tabindex:0,role:'application','aria-roledescription':'drawing board','aria-label':o.label},hx('div','t-kolam-host',root))
const under=sv('g',{},svg),dotG=sv('g',{},svg),ink=sv('g',{},svg),cur=sv('circle',{class:'t-kolam-cur',r:.16},svg)
const lit=o.dots.map(([x,y])=>{sv('circle',{class:'t-kolam-dot',cx:x,cy:y,r:.075},dotG);return sv('circle',{class:'t-kolam-lit',cx:x,cy:y,r:.12,style:`transform-origin:${x}px ${y}px`},dotG)})
const bar=hx('div','t-kolam-bar',root),st={strokes:[],live:null,kb:null,k:o.start.slice()}
const b={svg,under,ink,bar,st,lit,
btn(t,f,p){const e=hx('button','t-kolam-btn',p,t);e.type='button';e.addEventListener('click',f);return e},
undo(){if(st.kb){st.kb.pts.pop();if(!st.kb.pts.length)st.kb=null}else st.strokes.pop();o.change()},
clear(){st.strokes=[];st.kb=st.live=null;o.change()},
poly:s=>s.raw?s.pts:spline(s.pts,s.closed,s.kb?10:2),
paths(){cur.setAttribute('cx',st.k[0]);cur.setAttribute('cy',st.k[1]);return[st.live,st.kb,...st.strokes].filter(Boolean).map(s=>({s,d:pathD(b.poly(s))}))},
off(){root.removeEventListener('pointerdown',use,true);root.removeEventListener('keydown',use,true);root.replaceChildren();root.classList.remove('t-kolam',o.cls)}
}
const local=e=>{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());return[p.x,p.y]}
const finish=s=>{
if(s.pts.length<2)return
if(!s.kb)for(let r=0;r<2;r++){const p=s.pts;s.pts=p.map((q,i)=>i&&i<p.length-1?[(p[i-1][0]+2*q[0]+p[i+1][0])/4,(p[i-1][1]+2*q[1]+p[i+1][1])/4]:q)}
if(s.pts.length>3&&dist(s.pts[0],s.pts[s.pts.length-1])<=.35)s.closed=true
st.strokes.push(s)
}
svg.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();svg.setPointerCapture(e.pointerId);o.begin();st.kb=null;st.live={pts:[local(e)]};o.change()})
svg.addEventListener('pointermove',e=>{if(!st.live)return;const p=local(e),q=st.live.pts;if(dist(p,q[q.length-1])>.04){q.push(p);o.change()}})
const up=()=>{if(!st.live)return;const s=st.live;st.live=null;finish(s);o.change()}
svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',up)
svg.addEventListener('keydown',e=>{
const mv={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key],[x0,y0,w]=o.vb,cl=v=>m.min(x0+w-.5,m.max(x0+.5,v))
if(mv)st.k=[cl(st.k[0]+mv[0]/2),cl(st.k[1]+mv[1]/2)]
else if(e.key=='Enter'||e.key==' '){
if(!st.kb){o.begin();st.kb={pts:[],kb:1}}
const p=st.kb.pts
if(p.length>2&&dist(p[0],st.k)<.01){st.kb.closed=true;finish(st.kb);st.kb=null}else p.push(st.k.slice())
}else if(e.key=='Escape'&&st.kb){finish(st.kb);st.kb=null}
else if(e.key=='Backspace')b.undo()
else return
e.preventDefault();o.change()
})
return b
}

T.draw={line:K,mount(root,{reduced,onUse}={}){
const C=clock(),cl=[0],P=K.poly
let showK=true,drawn=1
const b=board(root,{cls:'t-kolam-draw',vb:[-3.05,-3.05,6.1,6.1],dots:K.dots,start:[0,-2],label:'Kolam board, 13 dots. Drag to draw, or use arrow keys and Enter to place points.',change:()=>render(),
begin(){if(showK&&!b.st.strokes.length){C.drop('demo');showK=false}}},onUse)
for(let i=1;i<P.length;i++)cl.push(cl[i-1]+dist(P[i-1],P[i]))
const total=cl[cl.length-1],at=v=>cl.findIndex(c=>c>=v)
sv('path',{class:'t-kolam-guide',d:pathD(P)},b.under)
const kG=sv('g',{class:'t-kolam-line'},b.ink),main=sv('path',{d:pathD(P)},kG)
main.style.strokeDasharray=total+1
// the over strand at each crossing is redrawn on a gap cut in the background colour
const patches=K.cross.filter(c=>c.over).flatMap(c=>[[.2,'t-kolam-halo'],[.27,'']].map(([r,cls])=>{
const a=at(cl[c.at]-r),z=at(cl[c.at]+r),p=sv('path',{class:cls,d:pathD(P.slice(a,z+1))},kG),l=cl[z]-cl[a]
p.style.strokeDasharray=l+1;return{p,a:cl[a],l}}))
const tip=sv('circle',{class:'t-kolam-tip',r:.1},kG),ui=hx('div','t-kolam-row',b.bar),say=hx('p','t-kolam-say',ui)
say.setAttribute('aria-live','polite')
b.btn('Undo',()=>b.undo(),ui)
b.btn('Clear',()=>{C.drop('demo');showK=false;b.clear()},ui)
const setDrawn=L=>{
drawn=L;main.style.strokeDashoffset=total+1-L*total
for(const q of patches)q.p.style.strokeDashoffset=q.l+1-m.max(0,m.min(q.l,L*total-q.a))
const i=m.min(P.length-1,at(L*total));tip.setAttribute('cx',P[i][0]);tip.setAttribute('cy',P[i][1]);tip.style.opacity=L>0&&L<1?1:0
}
function render(){
const st=b.st,list=b.paths(),closed=st.strokes.filter(s=>s.closed).map(b.poly),last=st.strokes[st.strokes.length-1]
kG.style.display=showK?'':'none'
b.ink.querySelectorAll('.t-kolam-user').forEach(p=>p.remove())
for(const{d}of list)sv('path',{class:'t-kolam-user',d},b.ink)
const on=K.dots.map(d=>showK&&drawn>=1||closed.some(p=>inside(d,p))),n=on.filter(Boolean).length
b.lit.forEach((c,i)=>c.classList.toggle('t-kolam-on',on[i]))
say.textContent=st.kb?'Enter adds a point; end on the first to close':st.live?'Join the end to the start':
last?(last.closed?`Your ${closed.length>1?'loops go':'loop goes'} round ${n} of 13 dots`:'Not closed yet: end where you began'):
showK?(drawn<1?'One line, drawn without lifting':`${K.lines==1?'One line':K.lines+' lines'}, round ${K.round==13?'all 13':K.round+' of 13'} dots`):'Draw a loop round some dots'
}
setDrawn(1);render()
return{
demo(){if(reduced)return;C.drop('demo');b.st.strokes=[];b.st.kb=null;showK=true;setDrawn(0);render()
C.add(400,null,()=>C.add(6000,k=>setDrawn(ease(k)*.12+k*.88),()=>{setDrawn(1);render()},'demo'),'demo')},
stopDemo(){C.drop('demo');if(drawn<1){setDrawn(1);render()}},
pause(){C.hold(true)},resume(){C.hold(false)},
destroy(){C.stop();b.off()}
}
}}

// turn by a degrees after flipping x by f, about (2,2)
const M=(a,f)=>{const r=a*m.PI/180,co=m.cos(r),si=m.sin(r);return[co*f,si*f,-si,co,2-2*co*f+2*si,2-2*si*f-2*co]}
const MODES=[['none','None','No symmetry'],['mirror','Mirror','Mirror left to right'],['rot2','2 turns','Half-turn'],['rot4','4 turns','Quarter-turn']]
const SLOTS={none:[[0,1,0],[0,1,0],[0,1,0]],mirror:[[0,-1,1],[0,1,0],[0,1,0]],rot2:[[0,1,0],[180,1,1],[0,1,0]],rot4:[[90,1,1],[180,1,1],[270,1,1]]}
// demo arm: a leaf and a teardrop (half-width ~ sin^p cos^q of half the angle), a curl out of the leaf's base
const shape=(t,a,L,W,p,q)=>{const u=[m.cos(a),m.sin(a)],k=p/(p+q),N=1/(k**(p/2)*(1-k)**(q/2)),o=[]
for(let i=0;i<=96;i++){const f=i*m.PI/96,s=m.sin(f),c=m.abs(m.cos(f)),x=L*s*s,y=W*N*s**p*c**q*(i>48?-1:1)
o.push([t[0]+u[0]*x-u[1]*y,t[1]+u[1]*x+u[0]*y])}return o}
const leaf=shape([2,1.62],-m.PI/2,2.04,.4,2.4,2)
const curl=[],B=[2,1.62],c1=[2.2,1.22],c2=[2.47,1.38],S=[2.5,1]
for(let i=0;i<=20;i++){const t=i/20,v=1-t,f=j=>v*v*v*B[j]+3*v*v*t*c1[j]+3*v*t*t*c2[j]+t*t*t*S[j];curl.push([f(0),f(1)])}
for(let i=1;i<=90;i++){const a=m.PI+i*m.PI*2.5/90,r=.5-.3*i/90;curl.push([3+r*m.cos(a),1+r*m.sin(a)])}
const ARMS=[leaf,curl,shape([4-.7*m.SQRT1_2,.7*m.SQRT1_2],-m.PI/4,1.1,.36,2.4,1)]

T.mirror={mount(root,{reduced,onUse}={}){
const C=clock(),dots=[]
for(let y=0;y<5;y++)for(let x=0;x<5;x++)dots.push([x,y])
let mode,slots=SLOTS.rot4.map(s=>s.slice()),drawn=1
const b=board(root,{cls:'t-kolam-mirror',vb:[-.75,-.75,5.5,5.5],dots,start:[2,2],label:'Symmetry board, 5 by 5 dots. Drag to draw, or use arrow keys and Enter to place points; Escape ends a line.',change:()=>render(),
begin(){C.drop('demo');drawn=1}},onUse)
const axis=sv('line',{class:'t-kolam-axis',x1:2,y1:-.45,x2:2,y2:4.45},b.under),hub=sv('circle',{class:'t-kolam-axis',cx:2,cy:2,r:.32},b.under)
const layers=[0,1,2,3].map(()=>sv('g',{},b.ink))
const seg=hx('div','t-kolam-seg',b.bar)
seg.setAttribute('role','radiogroup');seg.setAttribute('aria-label','Symmetry')
const radios=MODES.map(([k,txt,lab],i)=>{
const r=b.btn(txt,()=>setMode(k,1),seg);r.setAttribute('role','radio');r.setAttribute('aria-label',lab)
r.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowDown:1,ArrowLeft:3,ArrowUp:3}[e.key];if(!d)return;e.preventDefault();const j=(i+d)%4;radios[j].focus();setMode(MODES[j][0],1)})
return r
})
const tools=hx('div','t-kolam-row',b.bar)
b.btn('Undo',()=>b.undo(),tools);b.btn('Clear',()=>{C.drop('demo');drawn=1;b.clear()},tools)
const place=()=>{
slots.forEach(([a,f,op],i)=>{layers[i].setAttribute('transform','matrix('+M(a,m.abs(f)<.02?.02:f).map(v=>v.toFixed(4)).join(' ')+')');layers[i].style.opacity=op})
axis.style.opacity=+(mode=='mirror');hub.style.opacity=+(mode=='rot2'||mode=='rot4')
}
function setMode(k,user,now){
if(user)C.drop('demo')
mode=k;radios.forEach((r,i)=>{const on=MODES[i][0]==k;r.setAttribute('aria-checked',on);r.tabIndex=on?0:-1})
const from=slots.map(s=>s.slice()),to=SLOTS[k].map((s,i)=>s[2]?s:[0,1,0])
C.drop('mode')
if(reduced||now){slots=to;place();return}
C.add(650,t=>{const e=ease(t);slots=from.map((s,i)=>s.map((v,j)=>v+(to[i][j]-v)*e));place()},null,'mode')
}
function render(){
const list=b.paths()
layers.forEach(g=>g.replaceChildren())
list.forEach(({s,d})=>layers.forEach(g=>{
const p=sv('path',{d,class:'t-kolam-user'},g)
if(s.demo){s.len=s.len||p.getTotalLength();p.style.strokeDasharray=s.len+1;p.style.strokeDashoffset=(s.len+1)*(1-m.min(1,m.max(0,drawn*2.2-s.demo+1)))}
}))
}
const fresh=()=>{b.st.strokes=ARMS.map((pts,i)=>({pts,raw:1,demo:1+i*.6}));b.st.kb=null;setMode('rot4',0,1)}
fresh();render()
return{
demo(){if(reduced)return;C.drop('demo');fresh();drawn=0;render()
const at=(ms,f)=>C.add(ms,null,f,'demo')
at(300,()=>C.add(2600,k=>{drawn=ease(k);render()},()=>at(900,()=>{setMode('mirror');at(1300,()=>{setMode('rot2');at(1300,()=>setMode('rot4'))})}),'demo'))},
stopDemo(){C.drop('demo');if(drawn<1){drawn=1;render()}},
pause(){C.hold(true)},resume(){C.hold(false)},
destroy(){C.stop();b.off()}
}
}}
})()
