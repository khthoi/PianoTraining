// Piano Training — engine dùng chung cho mọi trang bài nhạc.
// Tách từ columbina-lullaby.html (bản mới nhất); phần riêng của từng bài nằm trong trang bài:
//   R, L, NBARS, BPM, U16, BL, BEATU, BEATS, PED, bpmAtU, dynAtU, DYNTXT, dynLabelB
//   SONG = {POS, HAIR, SECTIONS, NAT (regex nốt cần ghi ♮), TAG, SEQ (trình tự phát khi có dấu quay lại), label(b)}
// Mẫu âm thanh: Salamander Grand Piano V3 (Alexander Holm, CC BY 3.0) trong assets/samples/<lớp>/<phím>.mp3
(function(){
'use strict';
var S=(typeof SONG!=='undefined'&&SONG)||{};
var LABEL=S.label||function(b){return String(b);};
var BASE=(document.currentScript&&document.currentScript.src||'').replace(/[^\/]*$/,'');
var VN={C:'Đô',D:'Rê',E:'Mi',F:'Fa',G:'Sol',A:'La',B:'Si'}, SEMI={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
var DUR={0:'nốt hoa mỹ',3:'móc ba',4:'móc kép chùm ba',6:'móc kép',12:'móc đơn',18:'móc đơn chấm',24:'đen',36:'đen chấm',48:'trắng',72:'trắng chấm',96:'tròn'};
function DURN(d){return DUR[d]||(Math.round(d/BEATU*100)/100+' phách');}
function vn(n){var m=n.match(/^([A-G])([#b]?)(\d)$/);return VN[m[1]]+(m[2]==='#'?'♯':m[2]==='b'?'♭':'')+m[3];}
function midi(n){var m=n.match(/^([A-G])([#b]?)(\d)$/);return 12*(+m[3]+1)+SEMI[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0);}
function frac(x){if(x.indexOf('/')>=0){var q=x.split('/');return q[0]/q[1];}return +x;}
function parse(str){var out=[];str.split('|').forEach(function(vs,v){var t=0;vs.trim().split(/\s+/).forEach(function(tok){var cont=false;if(tok[0]==='~'){cont=true;tok=tok.slice(1);}
  var p=tok.split(':'),e,d=Math.round(frac(p[1])*U16);
  if(p[0]==='r'||p[0]==='s')e={rest:true,sp:p[0]==='s',d:d};
  else{var fl=p.slice(3),fs=p[2].split('+');e={ns:p[0].split('+'),d:d,fs:fs.map(function(f){return f.replace('*','');}),given:fs.map(function(f){return f.indexOf('*')>=0;}),tie:fl.indexOf('t')>=0,arp:fl.some(function(x){return x[0]==='a';}),arpBase:fl.indexOf('a2')>=0?2:0,acc:fl.indexOf('x')>=0,ova:fl.indexOf('o')>=0,grace:fl.indexOf('g')>=0,cont:cont};}
  e.v=v;e.s=t;t+=e.d;out.push(e);});});return out;}

// ---------- build events ----------
var BARS={},EV=[];
for(var b=1;b<=NBARS;b++){BARS[b]={r:parse(R[b]),l:parse(L[b])};
  ['r','l'].forEach(function(h){BARS[b][h].forEach(function(e,i){e.h=h;e.b=b;e.i=i;});});}
var SEQ=(S.SEQ||[]).slice();if(!SEQ.length){for(var q=1;q<=NBARS;q++)SEQ.push(q);}
var NPOS=SEQ.length;function posOf(b){var p=SEQ.indexOf(b);return p<0?1:p+1;}
SEQ.forEach(function(wb,p){['r','l'].forEach(function(h){BARS[wb][h].forEach(function(e0){var e=Object.create(e0);e.p=p;e.u=p*BL+e.s;EV.push(e);});});});
// tie chains -> sounding length
['r','l'].forEach(function(h){[0,1].forEach(function(vv){var list=EV.filter(function(e){return e.h===h&&e.v===vv;}).sort(function(a,b){return a.u-b.u;});
  list.forEach(function(e,k){if(e.rest||e.cont)return;var len=e.d,j=k;while(list[j].tie&&list[j+1]&&list[j+1].cont){len+=list[j+1].d;j++;}e.len=len;});});});
var NOTES=EV.filter(function(e){return !e.rest&&!e.cont;}).sort(function(a,b){return a.u-b.u;});

// ---------- tempo / time map (đơn vị = móc kép) ----------
var TOTAL=NPOS*BL;
function bpmAt(u){return bpmAtU(u);}
var T=[],scale=1;
function buildTime(){T=[0];for(var u=0;u<TOTAL+2*BL;u++){T.push(T[u]+60/(bpmAt(Math.min(u,TOTAL-1))*scale)/BEATU);}}
buildTime();
function unitAt(sec){var lo=0,hi=T.length-1;while(lo<hi-1){var m=(lo+hi)>>1;if(T[m]<=sec)lo=m;else hi=m;}return lo+(sec-T[lo])/(T[lo+1]-T[lo]);}

// ---------- dynamics (0..1) ----------
function dynAt(u){return dynAtU(u);}
function dynLabel(b){return dynLabelB(b);}

// ---------- pedal ----------
var TAILU=S.TAIL!=null?S.TAIL:BEATU; // nốt cuối bài ngân thêm bao nhiêu tick
var PEDREG=[];SEQ.forEach(function(wb,p){PED[wb].forEach(function(r){PEDREG.push([p*BL+r[0],p*BL+r[1]]);});});
function pedalEnd(endU){for(var i=0;i<PEDREG.length;i++){var r=PEDREG[i];if(endU>r[0]&&endU<=r[1])return r[1]>=TOTAL?TOTAL+TAILU:r[1];}return endU>=TOTAL?TOTAL+TAILU:endU;}
function pedalDown(u){for(var i=0;i<PEDREG.length;i++){if(u>=PEDREG[i][0]&&u<PEDREG[i][1])return true;}return false;}

// ---------- keyboard ----------
var order=['C','D','E','F','G','A','B'],LET=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'],whites=[];
var MINM=999,MAXM=0;NOTES.forEach(function(e){e.ns.forEach(function(n){var m=midi(n);if(m<MINM)MINM=m;if(m>MAXM)MAXM=m;});});
for(var mm=MINM;mm<=MAXM+1;mm++){var nm=LET[mm%12];if(nm.length===1&&!(mm===MAXM+1&&(MAXM%12===4||MAXM%12===11)))whites.push(nm+(Math.floor(mm/12)-1));}
if(LET[MINM%12].length>1)whites.unshift(LET[(MINM-1)%12]+(Math.floor((MINM-1)/12)-1));
var svg=document.getElementById('kb'),NS='http://www.w3.org/2000/svg',W=30,X0=10,H=168,keyEls={},keyPos={};svg.setAttribute('viewBox','0 0 '+(X0*2+whites.length*W)+' 190');svg.setAttribute('aria-label','Bàn phím piano từ '+vn(whites[0])+' đến '+vn(whites[whites.length-1]));
function el(t,a){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,a[k]);return e;}
var usedBlack={};NOTES.forEach(function(e){e.ns.forEach(function(n){if(/[#b]/.test(n))usedBlack[midi(n)]=n;});});
whites.forEach(function(n,i){var g=el('g',{'class':'key'});
  g.appendChild(el('rect',{x:X0+i*W,y:8,width:W,height:H,rx:3,'class':'key-w'+(n==='C4'?' mid':'')}));
  var t=el('text',{x:X0+i*W+W/2,y:H-14,'class':'klab'});t.textContent=VN[n[0]]+n[1];g.appendChild(t);
  if(n==='C4'){var t2=el('text',{x:X0+i*W+W/2,y:H+2,'class':'klab sub'});t2.textContent='Đô giữa';g.appendChild(t2);}
  svg.appendChild(g);keyEls[midi(n)]=g;keyPos[midi(n)]={x:X0+i*W+W/2,y:H-40};});
whites.forEach(function(n,i){var L0=n[0];if(L0==='E'||L0==='B'||i===whites.length-1)return;var m=midi(n)+1;
  var g=el('g',{'class':'key'});g.appendChild(el('rect',{x:X0+i*W+W*0.66,y:8,width:W*0.68,height:H*0.6,rx:2,'class':'key-b'}));
  if(usedBlack[m]){var nm=usedBlack[m];var t=el('text',{x:X0+i*W+W,y:H*0.6-17,'class':'klab b'});t.textContent=VN[nm[0]]+(nm[1]==='#'?'♯':'♭');g.appendChild(t);
    var t3=el('text',{x:X0+i*W+W,y:H*0.6-6,'class':'klab b'});t3.textContent=nm.slice(-1);g.appendChild(t3);}
  svg.appendChild(g);keyEls[m]=g;keyPos[m]={x:X0+i*W+W,y:H*0.6-40};});
Object.keys(keyEls).forEach(function(k){keyEls[k].addEventListener('click',function(ev){ev.stopPropagation();if(playing)return;clearHi();lightKey(+k,null,'hi');audition([+k]);});});

// ---------- tables ----------
var POS=S.POS||{},TAG=S.TAG||{};
var sig={};for(var sb=1;sb<=NBARS;sb++)sig[sb]=R[sb].replace(/\*/g,'')+'|'+L[sb].replace(/\*/g,'');
function sameAs(b){for(var k=1;k<b;k++)if(sig[k]===sig[b])return k;return 0;}
function fgHTML(e){return e.fs.map(function(f,j){return f;}).join('·');}
var NAT=S.NAT||null;
function nmShow(n){return NAT&&NAT.test(n)?vn(n).replace(/(\d)$/,'♮$1'):vn(n);}
function build(evs,h,bar){var nv=0;evs.forEach(function(e){nv=Math.max(nv,e.v+1);});var NL=[],FL=[],DL=[];
  for(var v=0;v<nv;v++){var notes=[],fgs=[],durs=[],k=0;
  evs.forEach(function(e,i){if(e.v!==v)return;var id=bar+h+i;
    if(k>0&&e.s%BEATU===0&&!e.grace){notes.push('<span class="sep">·</span>');fgs.push('<span class="sep">·</span>');}k++;
    if(e.sp)return;
    if(e.rest){notes.push('<span class="rest">lặng</span>');fgs.push('<span class="rest">–</span>');}
    else{var fg=e.fs.join('·'),giv=e.given.some(Boolean);
      notes.push('<span class="note '+h+(e.cont?' tied':'')+(e.grace?' grace':'')+'" data-id="'+id+'" data-ns="'+e.ns.join(',')+'" data-fs="'+e.fs.join(',')+'" title="'+(e.cont?'nối từ nốt trước — giữ, không bấm lại':DURN(e.d))+'">'+(e.acc?'&gt;':'')+(e.arp?'≀':'')+e.ns.map(nmShow).join('+')+(e.ova?'<sup class="ova">8va</sup>':'')+'<span class="fi">'+(e.cont?'('+fg+')':fg)+'</span></span>');
      fgs.push('<span class="fg'+(e.cont?' tied':'')+(giv&&!e.cont?' given':'')+'" data-id="'+id+'">'+(e.cont?'('+fg+')':fg)+'</span>');}
    var lab=(e.rest?'nghỉ ':'')+(e.ns&&e.ns.length>2?'hợp âm ':'')+DURN(e.d)+(e.cont?' (nối)':'');
    var last=durs[durs.length-1];if(last&&last.lab===lab)last.c++;else durs.push({lab:lab,c:1});});
  var pre=nv>1?'<span class="vlab">'+(v===0?'bè trên':'bè dưới')+'</span>':'';
  NL.push('<span class="vline">'+pre+notes.join(' ')+'</span>');FL.push('<span class="vline">'+pre+fgs.join(' ')+'</span>');
  DL.push((nv>1?(v===0?'trên: ':'dưới: '):'')+durs.map(function(x){return (x.c>1?x.c+' ':'')+x.lab;}).join(' – '));}
  return {n:NL.join(''),f:FL.join(''),d:DL.join(' · ')};}
var DYN=(typeof DYNTXT!=='undefined'&&DYNTXT)||{},HAIR=S.HAIR||{};
var SECTIONS=S.SECTIONS;
var host=document.getElementById('sections');
host.innerHTML=SECTIONS.map(function(sec){var rows='';
  for(var i=sec[2];i<=sec[3];i++){var Rr=build(BARS[i].r,'r',i),Ll=build(BARS[i].l,'l',i),sa=sameAs(i);
    var sub=[TAG[i]||'',sa?'giống ô '+LABEL(sa):'',POS[i]||''].filter(Boolean).join(' · ');
    var marks=(DYN[i]?'<span class="tagd">'+DYN[i]+'</span>':'')+(HAIR[i]?'<span class="tagd">'+HAIR[i]+'</span>':'');
    rows+='<tr data-b="'+i+'"><td class="bar">'+LABEL(i)+marks+(sub?'<small>'+sub+'</small>':'')+'<button class="barbtn" type="button" data-play="'+i+'" aria-label="Nghe ô '+LABEL(i)+'">▶</button></td>'
      +'<td class="rh-h"><span class="seq">'+Rr.n+'</span><span class="dur">'+Rr.d+'</span></td><td class="fgc"><span class="seq">'+Rr.f+'</span></td>'
      +'<td class="lh-h"><span class="seq">'+Ll.n+'</span><span class="dur">'+Ll.d+'</span></td><td class="fgc"><span class="seq">'+Ll.f+'</span></td></tr>';}
  return '<h2>'+sec[0]+' <span class="eyebrow" style="font-family:\'Be Vietnam Pro\'">'+sec[1]+'</span></h2><p>'+sec[4]+'</p><div class="tbl"><table><thead><tr><th>Ô nhịp</th><th class="rh">Tay phải</th><th>Ngón</th><th class="lh">Tay trái</th><th>Ngón</th></tr></thead><tbody>'+rows+'</tbody></table></div>';}).join('');
var ROWS={};document.querySelectorAll('tr[data-b]').forEach(function(tr){ROWS[+tr.dataset.b]=tr;});

// ---------- key highlight ----------
function clearHi(){svg.querySelectorAll('.key').forEach(function(g){g.classList.remove('hi','pr','pl');});svg.querySelectorAll('.kfg').forEach(function(g){g.remove();});
  document.querySelectorAll('.note.on,.fg.on,tr.on').forEach(function(e){e.classList.remove('on');});}
function lightKey(m,f,cls){var k=keyEls[m];if(!k)return;k.classList.add(cls);
  if(f){var p=keyPos[m],g=el('g',{'class':'kfg '+cls}),lab=String(f),r=lab.length>2?14:11;g.appendChild(el('circle',{cx:p.x,cy:p.y,r:r}));
    var t=el('text',{x:p.x,y:p.y+4.3});if(lab.length>2)t.setAttribute('font-size','10');t.textContent=lab;g.appendChild(t);svg.appendChild(g);}}
var kbBox=document.getElementById('kbbox'),kbScroll=document.getElementById('kbscroll');
function reveal(){var hi=svg.querySelectorAll('.key.hi,.key.pr,.key.pl');if(!hi.length)return;var bx=kbScroll.getBoundingClientRect(),min=1e9,max=-1e9;
  hi.forEach(function(g){var r=g.getBoundingClientRect();min=Math.min(min,r.left);max=Math.max(max,r.right);});
  if(min<bx.left+8||max>bx.right-8){kbScroll.scrollTo({left:(min+max)/2-bx.left+kbScroll.scrollLeft-bx.width/2,behavior:'smooth'});}}

// ---------- audio engine ----------
var ac=null,master=null,buffers={},loaded=false,loading=null;
var LAYERS=[4,8,12],LAYER_VEL={4:0.30,8:0.55,12:0.82};
var ALL_KEYS=[];for(var sk=33;sk<=105;sk+=3)ALL_KEYS.push(sk);
function nearestIn(list,m){var s=list[0],bd=99;list.forEach(function(k){var d=Math.abs(k-m);if(d<bd){bd=d;s=k;}});return s;}
// chỉ nạp những mẫu mà bàn phím của bài cần tới
var SAMPLE_KEYS=[];Object.keys(keyEls).forEach(function(m){var k=nearestIn(ALL_KEYS,+m);if(SAMPLE_KEYS.indexOf(k)<0)SAMPLE_KEYS.push(k);});SAMPLE_KEYS.sort(function(a,b){return a-b;});
function makeGraph(ctx){var comp=ctx.createDynamicsCompressor();comp.threshold.value=-10;comp.knee.value=8;comp.ratio.value=4;comp.attack.value=0.004;comp.release.value=0.3;
  var m=ctx.createGain();m.gain.value=0.85;m.connect(comp);comp.connect(ctx.destination);
  var d=ctx.createGain();d.gain.value=1;d.connect(m);
  var len=Math.floor(ctx.sampleRate*2.4),ir=ctx.createBuffer(2,len,ctx.sampleRate),seed=7;
  function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647*2-1;}
  for(var c=0;c<2;c++){var dd=ir.getChannelData(c);for(var i=0;i<len;i++){var x=i/len;dd[i]=rnd()*Math.pow(1-x,3.2)*(i<ctx.sampleRate*0.012?i/(ctx.sampleRate*0.012):1)*0.5;}}
  var conv=ctx.createConvolver();conv.buffer=ir;var lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=5200;
  var w=ctx.createGain();w.gain.value=0.11;w.connect(lp);lp.connect(conv);conv.connect(m);
  return {ctx:ctx,dry:d,wet:w,master:m};}
var G=null;
function initAudio(){if(ac)return;var C=window.AudioContext||window.webkitAudioContext;
  try{ac=new C({sampleRate:32000});}catch(e){ac=new C();}G=makeGraph(ac);master=G.master;}
var failed=0;
function decodeOne(layer,k){return fetch(BASE+'samples/'+layer+'/'+k+'.mp3').then(function(r){if(!r.ok)throw new Error(r.status);return r.arrayBuffer();})
  .then(function(ab){return new Promise(function(res){ac.decodeAudioData(ab,function(b){buffers[layer+'_'+k]=b;res();},function(){failed++;res();});});})
  .catch(function(){failed++;});}
function loadSamples(){if(loaded)return Promise.resolve();if(loading)return loading;initAudio();
  var st=document.getElementById('sLoad');st.textContent='Đang nạp đại dương cầm… 0%';var done=0,total=LAYERS.length*SAMPLE_KEYS.length;
  function tick(){done++;st.textContent='Đang nạp đại dương cầm… '+Math.round(100*done/total)+'%';}
  // nạp lớp vừa (8) trước để phát được sớm, rồi lớp nhẹ (4) và mạnh (12)
  var order=[8,4,12],chain=Promise.resolve();
  order.forEach(function(L){chain=chain.then(function(){return Promise.all(SAMPLE_KEYS.map(function(k){return decodeOne(L,k).then(tick);}));});});
  loading=chain.then(function(){if(failed>=total){loading=null;failed=0;st.textContent='Không nạp được âm thanh — hãy mở trang qua web (http/https), không mở trực tiếp từ file.';throw new Error('samples');}loaded=true;st.textContent='';});
  return loading;}
var live=[];
function nearestKey(m){return nearestIn(SAMPLE_KEYS,m);}
function layerMix(vel){// trộn 2 lớp lực đánh gần nhất (equal-power)
  if(vel<=LAYER_VEL[4])return [[4,1]];if(vel>=LAYER_VEL[12])return [[12,1]];
  var lo=vel<LAYER_VEL[8]?4:8,hi=lo===4?8:12,w=(vel-LAYER_VEL[lo])/(LAYER_VEL[hi]-LAYER_VEL[lo]);
  return [[lo,Math.cos(w*Math.PI/2)],[hi,Math.sin(w*Math.PI/2)]];}
function voice(m,t,vel,relT,GG){GG=GG||G;var ctx=GG.ctx,k=nearestKey(m),rate=Math.pow(2,(m-k)/12);
  var tau=m<48?0.16:(m<64?0.11:(m<76?0.08:0.05));
  var amp=0.75+0.35*vel;
  layerMix(vel).forEach(function(pair){var buf=buffers[pair[0]+'_'+k];if(!buf)buf=buffers['8_'+k];if(!buf||pair[1]<0.02)return;
    var src=ctx.createBufferSource();src.buffer=buf;src.playbackRate.value=rate;
    var g=ctx.createGain();var a0=amp*pair[1];g.gain.setValueAtTime(a0,t);
    var pn=ctx.createStereoPanner?ctx.createStereoPanner():null;if(pn){pn.pan.value=Math.max(-0.35,Math.min(0.35,(m-62)/80));src.connect(g);g.connect(pn);pn.connect(GG.dry);pn.connect(GG.wet);}else{src.connect(g);g.connect(GG.dry);g.connect(GG.wet);}src.start(t,0.008);
    if(relT!=null){g.gain.setValueAtTime(a0,relT);g.gain.setTargetAtTime(0,relT,tau);src.stop(relT+tau*8);}
    if(GG===G)live.push({src:src,g:g,end:relT!=null?relT+tau*8:t+7});});}
function audition(ms){loadSamples().then(function(){if(ac.state==='suspended')ac.resume();var t=ac.currentTime+0.02;ms.forEach(function(m){voice(m,t,0.55,t+1.8);});},function(){});}
function click(t,strong){var o=ac.createOscillator(),g=ac.createGain();o.frequency.value=strong?1650:1150;o.type='sine';
  g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(strong?0.5:0.3,t+0.003);g.gain.exponentialRampToValueAtTime(0.0001,t+0.06);o.connect(g);g.connect(master);o.start(t);o.stop(t+0.08);live.push({src:o,g:g,end:t+0.1});}
// lên lịch một nốt của bản nhạc (dùng chung cho phát trực tiếp và kết xuất offline)
function noteOn(e,t,tz,opts,GG){var muted=(e.h==='r'&&!opts.hR)||(e.h==='l'&&!opts.hL);if(muted)return;
  var eu=e.u+e.len;if(opts.ped)eu=pedalEnd(eu);eu=Math.min(eu,opts.endU+BL);
  var rel=tz+T[eu];var v=dynAt(e.u)*(e.h==='r'?1:0.62)*(e.acc?1.25:1);
  var top=e.ns.length-1;e.ns.forEach(function(n,j){var vv=v*(e.ns.length>1&&j<top&&e.h==='r'?0.74:1);var tt=t+(e.arp?(j+e.arpBase)*0.05:0)-(e.grace?0.09:0);voice(midi(n),tt,Math.min(1,vv),e.grace?Math.max(rel,tt+0.12):Math.max(rel,tt+0.05),GG);});}

// ---------- player ----------
var playing=false,startU=0,endU=0,t0=0,schedIdx=0,timer=null,raf=0,beatNext=0;
var $=function(id){return document.getElementById(id);};
var selBar=SEQ[0];$('fromN').textContent=LABEL(selBar);
function opt(id){return $(id).checked;}
function play(fromBar,toBar){loadSamples().then(function(){ // fromBar/toBar = vị trí trong trình tự phát (1..NPOS)
  stop(true);if(ac.state==='suspended')ac.resume();
  scale=(+$("tempo").value)/BPM;buildTime();
  startU=(fromBar-1)*BL;endU=toBar*BL;
  // bắt đầu từ ô có nốt nối từ trước: vẫn phát nốt đó
  t0=ac.currentTime+0.12-T[startU];
  schedIdx=0;while(schedIdx<NOTES.length&&NOTES[schedIdx].u<startU)schedIdx++;
  beatNext=Math.ceil(startU/BEATU)*BEATU;
  playing=true;$('bStop').disabled=false;$('bPlay').textContent='■ Dừng phát';
  timer=setInterval(schedule,40);schedule();raf=requestAnimationFrame(frame);},function(){});}
function schedule(){if(!playing)return;var now=ac.currentTime,ahead=now+0.35;
  while(schedIdx<NOTES.length){var e=NOTES[schedIdx];if(e.u>=endU){break;}var t=t0+T[e.u];if(t>ahead)break;
    noteOn(e,Math.max(t,now),t0,{hR:opt('hR'),hL:opt('hL'),ped:opt('ped'),endU:endU});
    schedIdx++;}
  if(opt('met')){while(beatNext<endU&&t0+T[beatNext]<ahead){var tb=t0+T[beatNext];if(tb>=now-0.01)click(tb,beatNext%BL===0);beatNext+=BEATU;}}
  else{while(beatNext<endU&&t0+T[beatNext]<ahead)beatNext+=BEATU;}
  if(now>t0+T[endU]+2.5){stop();}}
var lastSig='',lastBar=0;
function frame(){if(!playing)return;var now=ac.currentTime,u=unitAt(now-t0);
  if(u>=startU-0.01){var pos=Math.min(NPOS,Math.floor(Math.min(u,endU-0.001)/BL)+1),bar=SEQ[pos-1];
    var act=[];if(u<endU){NOTES.forEach(function(e){if(e.u<=u&&u<e.u+e.len&&e.u>=startU-64)act.push(e);});}
    var sigx=act.map(function(e){return e.h+e.u;}).join(',');
    if(sigx!==lastSig){lastSig=sigx;clearHi();
      var fm={};act.forEach(function(e){e.ns.forEach(function(n,j){var m=midi(n);fm[m]={f:e.fs[j],h:e.h};});});
      Object.keys(fm).forEach(function(m){lightKey(+m,fm[m].f,fm[m].h==='r'?'pr':'pl');});
      document.querySelectorAll('.note.now').forEach(function(x){x.classList.remove('now');});
      act.forEach(function(e){var id=e.b+e.h+e.i;var c=document.querySelector('.note[data-id="'+id+'"]');if(c)c.classList.add('now');});
      reveal();}
    if(pos!==lastBar){lastBar=pos;document.querySelectorAll('tr.play').forEach(function(x){x.classList.remove('play');});
      var tr=ROWS[bar];if(tr){tr.classList.add('play');if(opt('fol'))followRow(tr);}
      $('sBar').textContent=LABEL(bar);$('sDyn').textContent=dynLabel(bar);}
    var beat=Math.floor((Math.min(u,endU-0.001)-(pos-1)*BL)/BEATU)+1;$('sBeat').textContent=u<endU?beat:'–';
    var pd=opt('ped')&&u<endU&&pedalDown(u);$('sPed').classList.toggle('on',pd);
    $('sProg').style.width=Math.max(0,Math.min(100,100*(u-startU)/(endU-startU)))+'%';}
  raf=requestAnimationFrame(frame);}
function followRow(tr){var kb=kbBox.getBoundingClientRect(),r=tr.getBoundingClientRect(),top=Math.max(0,kb.bottom)+8,vh=window.innerHeight;
  if(r.top<top||r.bottom>vh-8){window.scrollBy({top:r.top-top-8,behavior:'smooth'});}}
function stop(silent){playing=false;clearInterval(timer);cancelAnimationFrame(raf);
  if(ac){var now=ac.currentTime;live.forEach(function(v){try{v.g.gain.cancelScheduledValues(now);v.g.gain.setTargetAtTime(0,now,0.06);v.src.stop(now+0.4);}catch(e){}});live=[];}
  lastSig='';lastBar=0;clearHi();document.querySelectorAll('tr.play').forEach(function(x){x.classList.remove('play');});document.querySelectorAll('.note.now').forEach(function(x){x.classList.remove('now');});
  $('sPed').classList.remove('on');$('bStop').disabled=true;$('bPlay').textContent='▶ Phát cả bài';if(!silent){$('sBeat').textContent='–';}}
$('bPlay').addEventListener('click',function(){if(playing){stop();return;}play(1,NPOS);});
$('bFrom').addEventListener('click',function(){play(posOf(selBar),NPOS);});
$('bStop').addEventListener('click',function(){stop();});
$('tempo').addEventListener('change',function(){if(playing){var u=unitAt(ac.currentTime-t0);var b=Math.max(1,Math.min(NPOS,Math.floor(u/BL)+1));play(b,NPOS);}});
setInterval(function(){if(!ac)return;var now=ac.currentTime;live=live.filter(function(v){return v.end>now;});},2000);

// ---------- clicks in tables ----------
document.addEventListener('click',function(ev){
  var pb=ev.target.closest('[data-play]');if(pb){var b=+pb.dataset.play;selBar=b;$('fromN').textContent=LABEL(b);play(posOf(b),posOf(b));return;}
  var c=ev.target.closest('.note'),bar=ev.target.closest('td.bar');
  if(c&&!c.closest('.legend')){if(playing)return;var was=c.classList.contains('on');clearHi();if(was)return;
    c.classList.add('on');var f=document.querySelector('.fg[data-id="'+c.dataset.id+'"]');if(f)f.classList.add('on');
    var ns=c.dataset.ns.split(','),fs=c.dataset.fs.split(',');ns.forEach(function(n,i){lightKey(midi(n),fs[i],'hi');});reveal();audition(ns.map(midi));
    var tr=c.closest('tr');if(tr){selBar=+tr.dataset.b;$('fromN').textContent=LABEL(selBar);}return;}
  if(bar){if(playing)return;var tr2=bar.parentNode,i=+tr2.dataset.b;selBar=i;$('fromN').textContent=LABEL(i);var wasOn=tr2.classList.contains('on');clearHi();if(wasOn)return;tr2.classList.add('on');
    var fm={},ordr=[];BARS[i].r.concat(BARS[i].l).forEach(function(e){if(e.rest)return;e.ns.forEach(function(n,j){var m=midi(n);if(!fm[m]){fm[m]=[];ordr.push(m);}if(fm[m].indexOf(e.fs[j])<0)fm[m].push(e.fs[j]);});});
    ordr.forEach(function(m){lightKey(m,fm[m].sort().join('/'),'hi');});reveal();return;}
  if(!ev.target.closest('#kbbox')&&!playing)clearHi();});
document.addEventListener('keydown',function(ev){if(ev.key==='Escape'){if(playing)stop();else clearHi();}});
window.__DM={render:function(from,to,tempo){return loadSamples().then(function(){scale=(tempo||BPM)/BPM;buildTime();var su=(from-1)*BL,eu=to*BL;var dur=T[eu]-T[su]+6;var oc=new OfflineAudioContext(2,Math.ceil(dur*44100),44100);var GG=makeGraph(oc);var tz=0.1-T[su];NOTES.forEach(function(e){if(e.u>=su&&e.u<eu)noteOn(e,tz+T[e.u],tz,{hR:true,hL:true,ped:true,endU:eu},GG);});return oc.startRendering();});},NOTES:NOTES,BARS:BARS,SEQ:SEQ,SAMPLE_KEYS:SAMPLE_KEYS,T:function(){return T;},pedalEnd:pedalEnd,loadSamples:loadSamples,state:function(){return {playing:playing,loaded:loaded,failed:failed,ctx:ac&&ac.state};}};
})();
