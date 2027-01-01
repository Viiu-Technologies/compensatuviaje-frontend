// Segunda versión: tipografía cinética y escenas nuevas. Usa p, pedido, tipo y DATOS de index.
const LETRAS=['LIM','MIA','MAD','PUQ'];
const LADOS=[[-1,0],[0,-1],[1,0],[0,1],[-1,-1],[1,1],[1,-1],[-1,1]];
const sale3=t=>1-Math.pow(1-t,3);
const lienzoA=$('bosque'), a=lienzoA.getContext('2d');
let letras=[], ciudadPuesta='', bosqueClave='';

function peso(kg){return Math.round(200+700*lim(Math.log(kg/250)/Math.log(2600/250)))}

function ponerCiudad(){
  const n=nombres[pedido], caja=$('ciudad');
  caja.replaceChildren(); letras=[];
  for(const palabra of n.split(' ')){
    const s=document.createElement('span');s.className='palabra';
    for(const l of palabra){const e=document.createElement('span');e.className='l '+pedido;e.textContent=l;s.append(e);letras.push(e)}
    caja.append(s);
  }
  const largo=Math.max(...n.split(' ').map(x=>x.length));
  caja.style.fontSize=Math.min(innerWidth*1.2/largo,innerHeight*.44)+'px';
  ciudadPuesta=pedido;
}

function datosVivos(){
  const d=DATOS[pedido+'-'+tipo];
  document.querySelector('.pesa').style.fontWeight=peso(d.kg);
  $('bRuta').textContent=`SCL ${tipo==='rt'?'⇄':'→'} ${pedido}`;
  $('bKm').textContent=fmt(d.km)+' km';
  $('bFactor').textContent='× '+fmt(d.kg/d.km,5);
  $('fArboles').textContent=d.trees+' árboles urbanos';
  if(ciudadPuesta!==pedido) ponerCiudad();
}

function avance(id){
  if(quieto.matches) return 1;
  const r=$(id).getBoundingClientRect();
  return lim(-r.top/(r.height-innerHeight));
}

function pintarCiudad(){
  const caja=$('ciudad'), dentro=tramo(p,.24,.34), fuera=tramo(p,.5,.57);
  caja.style.opacity=dentro*(1-fuera);
  if(!caja.style.opacity||caja.style.opacity==='0') return;
  letras.forEach((e,i)=>{
    const k=i/letras.length*.05, q=sale3(tramo(p,.25+k,.38+k)), s=suave(tramo(p,.49+k*.6,.57));
    const [dx,dy]=LADOS[i%8], [ex,ey]=LADOS[(i+3)%8], m=(1-q);
    e.style.transform=`translate(${(dx*m+ex*s)*innerWidth*.6}px,${(dy*m+ey*s)*innerHeight*.7}px) rotate(${(dx||dy)*(m*70+s*40)}deg)`;
    // Cada letra pasa por las otras tipografías y se detiene en la de su ciudad.
    const paso=Math.floor(tramo(p,.27+k,.42+k)*6);
    const f=paso>=6?pedido:LETRAS[(i+paso)%4];
    if(e.dataset.f!==f){e.dataset.f=f;e.className='l '+f}
  });
}

function pintarBoleto(t){
  const q=avance('boleto'); if(q<=0&&!quieto.matches&&$('boleto').getBoundingClientRect().top>innerHeight) return;
  const d=DATOS[pedido+'-'+tipo];
  const flota=quieto.matches?0:1;
  const de=[[-1.1,.1,-24],[0,-1.2,14],[1.1,-.1,22],[0,1.2,-10]];
  document.querySelectorAll('.pieza').forEach((e,i)=>{
    const m=1-sale3(tramo(q,.06+i*.13,.34+i*.13)), o=Math.sin(t/900+i*1.7)*10*m*flota;
    e.style.transform=`translate(${de[i][0]*m*innerWidth}px,${de[i][1]*m*innerHeight+o}px) rotate(${de[i][2]*m}deg)`;
  });
  const [x,y]=document.querySelectorAll('#boleto h2 span'), h=1-sale3(tramo(q,0,.2));
  x.style.transform=`translateX(${-h*60}vw)`;y.style.transform=`translateX(${h*60}vw)`;
  const c1=suave(tramo(q,.6,.86));
  $('bKg').textContent=fmt(d.kg*c1,2);
  $('bKg').parentElement.style.fontWeight=Math.round(mezcla(200,peso(d.kg),c1));
}

function rng(s){return()=>((s=Math.imul(s^s>>>15,1|s),s=s+Math.imul(s^s>>>7,61|s)^s),((s^s>>>14)>>>0)/4294967296)}
function rama(x,y,l,ang,n,g,r,t){
  const q=lim(g*7-(6-n)); if(q<=0) return;
  const v=ang+Math.sin(t/1400+x*.01+n)*.018*(6-n), x2=x+Math.sin(v)*l*q, y2=y-Math.cos(v)*l*q;
  a.lineWidth=Math.max(.7,l*.095*(n/3+.3)*q);a.beginPath();a.moveTo(x,y);a.lineTo(x2,y2);a.stroke();
  const r1=r(),r2=r(),r3=r();
  if(n<=1){a.fillStyle=r3>.5?'#6FB07F':'#93C79A';a.beginPath();a.arc(x2,y2,l*.62*q,0,7);a.fill();return}
  rama(x2,y2,l*(.7+r1*.12),v-.3-r2*.28,n-1,g,r,t);
  rama(x2,y2,l*(.7+r2*.12),v+.3+r1*.28,n-1,g,r,t);
}
function pintarBosque(t){
  const caja=$('arboleda').getBoundingClientRect(); if(!quieto.matches&&(caja.top>innerHeight||caja.bottom<0)) return;
  const q=avance('arboleda'), n=DATOS[pedido+'-'+tipo].trees, w=lienzoA.clientWidth,h=lienzoA.clientHeight,dp=Math.min(devicePixelRatio||1,1.5);
  const clave=w+'x'+h; if(clave!==bosqueClave){bosqueClave=clave;lienzoA.width=w*dp;lienzoA.height=h*dp}
  a.setTransform(dp,0,0,dp,0,0);a.clearRect(0,0,w,h);a.lineCap='round';
  const filas=n>12?(w<700?4:3):1, porFila=Math.ceil(n/filas), base=Math.min(h*.13,w/porFila*.42);
  for(let i=0;i<n;i++){
    const f=Math.floor(i/porFila), en=Math.min(porFila,n-f*porFila), r=rng(i*977+13);
    const x=w*((i%porFila+.5+(f%2?.18:-.05))/Math.max(en,porFila*.7)), y=h*(1-.02-(filas-1-f)*.085);
    a.strokeStyle=['#5F8F82','#86ADA0','#B7D0C6'][Math.min(2,filas===1?2:f)];
    const g=sale3(tramo(q,.12+i/n*.4,.42+i/n*.42));
    rama(x,y,base*(.85+r()*.3),(r()-.5)*.12,6,g,r,t);
  }
  const e=1-sale3(tramo(q,0,.22)), z=1-sale3(tramo(q,.08,.32)), s=document.querySelectorAll('.frase span');
  s[0].style.transform=`translateX(${-e*100}vw)`;s[1].style.transform=`translateX(${z*100}vw)`;
}

let ultimo='';
function vivo(t){
  const k=pedido+tipo; if(k!==ultimo){ultimo=k;datosVivos()}
  if(!quieto.matches) pintarCiudad();
  pintarBoleto(t);pintarBosque(t);
  if(!quieto.matches) requestAnimationFrame(vivo);
}
addEventListener('resize',()=>{ponerCiudad();if(quieto.matches)vivo(0)});
if(quieto.matches) $('form').addEventListener('change',()=>vivo(0));
requestAnimationFrame(vivo);
