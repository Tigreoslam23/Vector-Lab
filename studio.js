// Studio presentation and interaction layer; the V14 math engine is untouched.
(function(){
 const main=$('studioMain'), board=document.querySelector('.board'), modePicker=$('modePicker'), displayMenu=$('displayMenu');
 const history=[],future=[];let pending=null,previousSums=new Set(),lastDone=false,goalToken=q;
 const clone=x=>JSON.parse(JSON.stringify(x));
 function snapshot(){return {positions:clone(positions),work:clone(work),extraReps:clone(extraReps),answer:clone(answer),answerOrigin:clone(answerOrigin),reps,opposite,greenReverse,help,freeMode,toolMode,selected,sel1,extraSelected,sumSelection,first,preview:clone(preview),uid,hiddenVectors:[...hiddenVectors],deletedReps:[...deletedReps],deletedSums:[...deletedSums],manual:[...labelManual.entries()].map(([k,v])=>[k,[...v]])}}
 function signature(s){return JSON.stringify([s.positions,s.work,s.extraReps,s.answer,s.answerOrigin,s.reps,s.opposite,s.greenReverse,s.help,s.hiddenVectors,s.deletedReps,s.deletedSums,s.manual])}
 function begin(){if(!done&&!pending)pending=snapshot()}
 function finish(){if(!pending)return;let old=pending;pending=null;if(!done&&signature(old)!==signature(snapshot())){history.push(old);future.length=0;if(history.length>60)history.shift()}updateUndo()}
 function updateUndo(){$('undoStep').disabled=done||!history.length;$('redoStep').disabled=done||!future.length}
 function restore(s){positions=s.positions;work=s.work;extraReps=s.extraReps;answer=s.answer;answerOrigin=s.answerOrigin;reps=s.reps;opposite=s.opposite;greenReverse=s.greenReverse;freeMode=s.freeMode;toolMode=s.toolMode;selected=s.selected;sel1=s.sel1;extraSelected=s.extraSelected;sumSelection=s.sumSelection;first=s.first;preview=s.preview;uid=s.uid;hiddenVectors=new Set(s.hiddenVectors);deletedReps=new Set(s.deletedReps);deletedSums=new Set(s.deletedSums);labelManual=new Map(s.manual);labelPrevious.clear();drag=null;labelDrag=null;answerDrag=null;anchor=null;help=s.help;$('feedback').textContent='Dernière manipulation annulée.';render()}
 $('undoStep').onclick=()=>{if(!done&&history.length){future.push(snapshot());restore(history.pop())}updateUndo()};$('redoStep').onclick=()=>{if(!done&&future.length){history.push(snapshot());restore(future.pop());$('feedback').textContent='Manipulation rétablie.'}updateUndo()};
 const ids=new Set(['undo','reps','opposite','copyPoint','oppPoint','deletePoint','scaleCopy','scaleOpp','makeMultiple','makeFraction','copySum','deleteSumCopy','resetLabels','contextCopy','contextOpp','contextDelete']);
 document.addEventListener('click',e=>{let b=e.target.closest('button');if(b&&ids.has(b.id)&&!b.disabled){begin();setTimeout(finish,0)}},true);
 
 window.addEventListener('pointerup',()=>{if(!pinching)queueMicrotask(finish)});
 window.addEventListener('pointercancel',()=>{if(!pinching)queueMicrotask(finish)});
 svg.addEventListener('lostpointercapture',()=>{if(!pinching)queueMicrotask(finish)});
 const originalRender=render;
 function updateStudio(){
   if(goalToken!==q){goalToken=q;history.length=0;future.length=0;pending=null;resetZoom();scaleTool=null;if(isScaleSeries())syncScale();previousSums=new Set();lastDone=false}
   $('pointMode').hidden=!isPointSeries();
   $('multTab').hidden=$('fracTab').hidden=!isScaleSeries();
   $('selectionEmpty').hidden=true;
   $('coefficientPopover').hidden=!isScaleSeries()||!scaleTool||done||!scaleSource();
   document.body.classList.toggle('mixed',mixedSession);
   $('sessionKind').hidden=!mixedSession;
   const modeGroup=seriesMode===0?'modes':seriesMode===1?'pointFilters':seriesMode===2?'scaleModes':seriesMode===3?'pointScaleModes':'eqModes';
   const current=$(modeGroup).querySelector('button[aria-pressed="true"]');
   $('modeSummary').textContent=current?.querySelector('.tile-caption')?.textContent||'Type d’exercice';
   $('reset').disabled=false;$('reset').title=done&&index===length()?'Commencer une nouvelle série (score remis à zéro)':'Générer un autre énoncé du même type';
   $('miniFormula').innerHTML=$('formula').innerHTML;
   $('feedback').classList.toggle('correct',done);$('feedback').classList.toggle('incorrect',!done&&attempt>0);
   if(done&&!lastDone){board.classList.remove('success');void board.offsetWidth;board.classList.add('success')}
   if(!done)board.classList.remove('success');lastDone=done;
   const now=new Set();
   svg.querySelectorAll('[data-sum-key]').forEach(g=>{const key=g.dataset.sumKey;now.add(key);if(!previousSums.has(key)&&!drag&&!answerDrag)g.classList.add('sum-appear')});previousSums=now;
   syncContextTools();syncExpandedVectors();updateUndo();
   const place=$('placeMode'),isGeo=geometryTask();if(place.lastElementChild)place.lastElementChild.textContent=isEquality()?'Vecteur réponse':isGeo?'Placer M':'Tracer AM';place.setAttribute('aria-label',isEquality()?'Vecteur réponse':isGeo?'Placer M':'Tracer AM');place.dataset.tip=isEquality()?'Glisse de l’origine à l’extrémité du vecteur réponse, où tu veux sur la grille.':isGeo?'Glisser le point M puis relâcher pour le placer.':'Glisser M puis relâcher. Opposé permet de tracer MA.';
   let pic=place.querySelector('svg');if(pic){if(!pic.dataset.original)pic.dataset.original=pic.innerHTML;pic.innerHTML=isEquality()?'<path d="M9 33 31 11m-9 0h9v9"/><circle cx="9" cy="33" r="2" fill="currentColor"/>':isGeo?'<circle cx="21" cy="21" r="5" fill="currentColor"/><circle cx="21" cy="21" r="13" stroke="currentColor" stroke-dasharray="3 4"/><text x="29" y="12" font-size="12" font-weight="700" fill="currentColor" stroke="none">M</text>':pic.dataset.original}

 }
 render=function(){originalRender();updateStudio()};
 // The examples use independent fixed geometry, never the active question.
 const demoColors=['#0891b2','#bb7b12','#8054c4'], demoPink='#c33b83', demoGreen='#00895f';
 let demo=null,demoIndex=0,demoTimer=null;
 function stopDemo(){clearTimeout(demoTimer);demoTimer=null;$('demoPlay').textContent='▶';$('demoPlay').setAttribute('aria-label','Lire la démonstration')}
 function showTypes(){stopDemo();$('typeChoices').hidden=false;$('typeDemo').hidden=true;modePicker.dataset.state='menu'}
 function demoArrow(a,b,color,label='',dash=false){let dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);if(l<.01)return '';let ux=dx/l,uy=dy/l,xx=b[0]-ux*7,yy=b[1]-uy*7;return '<g><line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+color+'" stroke-width="2.4" stroke-linecap="round" '+(dash?'stroke-dasharray="4 3"':'')+'/><path d="M'+b[0]+' '+b[1]+' L'+(xx-uy*3.5)+' '+(yy+ux*3.5)+' L'+(xx+uy*3.5)+' '+(yy-ux*3.5)+' Z" fill="'+color+'"/>'+(label?'<text x="'+((a[0]+b[0])/2-uy*8)+'" y="'+((a[1]+b[1])/2+ux*8+3)+'" fill="'+color+'" stroke="white" stroke-width="2.5" paint-order="stroke" font-size="9" font-weight="700" text-anchor="middle" font-style="italic">'+label+'</text>':'')+'</g>'}
 function demoDot(p,name){return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="2.7" fill="#24374a"/><text x="'+(p[0]-3)+'" y="'+(p[1]-5)+'" font-size="8" fill="#24374a" font-weight="700">'+name+'</text>'}
 function translationDemo(type){
  let A=[20,67],B=[55,25],C=[125,25],D=[90,67],p=[20,65],nodes=[p,[35,55],[55,50],[65,58],[100,43],[130,46]],labels=['BC','CD','DE','BD','CE'];
  if(type===3){let chain='',frames=[];for(let i=0;i<5;i++){chain+=demoArrow(nodes[i],nodes[i+1],demoColors[i%3],labels[i],true);if(i===0||i===2||i===4)frames.push(chain+demoDot(p,'A'))}frames.push(chain+demoArrow(p,nodes[5],demoGreen,'AM')+demoDot(p,'A')+demoDot(nodes[5],'M'));return {frames,captions:['Créer les vecteurs','Enchaîner les premiers','Enchaîner les cinq','Tracer la résultante']}}
  if(type===4){let dots=demoDot(A,'A')+demoDot(D,'C')+demoDot(C,'D'),side=demoArrow(D,C,demoColors[0],'CD'),rep=demoArrow(A,B,demoColors[0],'CD',true),poly='<path d="M20 67L90 67L125 25L55 25Z" fill="none" stroke="#9b7ce0" stroke-dasharray="3 3"/>';return {frames:[dots,dots+side,dots+side+rep,dots+side+rep+poly+demoDot(B,'M')],captions:['Repérer les trois sommets','Créer le vecteur CD','Reporter depuis A','Placer M']}}
  A=[90,42];B=[25,66];C=[155,18];let dots=demoDot(A,'A')+demoDot(B,'B'),side=demoArrow(B,A,demoColors[0],'BA'),rep=demoArrow(A,C,demoColors[0],'BA',true);
  return {frames:[dots,dots+side,dots+side+rep,dots+side+rep+demoDot(C,'M')],captions:['A est le milieu','Créer le vecteur BA','Reporter depuis A','Placer M']};
 }
 function reductionDemo(){
  let u=[27,-12],v=[18,18],w=[30,-12],a=[20,57],b=add(a,u),c=add(b,v),m=add(c,w);
  let raw=demoArrow([15,23],add([15,23],u),demoColors[0],'u')+demoArrow([75,18],add([75,18],v),demoColors[1],'v')+demoArrow([132,38],add([132,38],w),demoColors[2],'w');
  let chain=demoArrow(a,b,demoColors[0],'u',true)+demoArrow(b,c,demoColors[1],'v',true)+demoArrow(c,m,demoColors[2],'w',true);
  let lesson='<text x="90" y="13" text-anchor="middle" fill="#24374a" font-size="10" font-weight="700">2u + v − u + w</text><text x="90" y="78" text-anchor="middle" fill="#00895f" font-size="10" font-weight="700">= u + v + w</text>';
  return {frames:[raw,raw+lesson,chain+demoDot(a,'A'),chain+demoArrow(a,m,demoGreen,'AM')+demoDot(a,'A')+demoDot(m,'M')],captions:['Repérer u, v et w','Réduire les termes semblables','Enchaîner u, v et w','Tracer la résultante']};
 }
 function makeDemo(category,type){
   if(category===4){let t=equalityTemplates[type===5?2:type],p={A:[20,55],B:[55,24],C:[83,55],D:[122,27],E:[153,55]},dots=Object.entries(p).map(([n,a])=>demoDot(a,n)).join(''),raw=t.lhs.map((n,i)=>demoArrow(p[n[0]],p[n[1]],demoColors[i],n)).join('')+t.rhs.map((n,i)=>demoArrow(p[n[0]],p[n[1]],demoColors[(i+1)%3],n)).join(''),a=p[t.sol[0]],b=p[t.sol[1]],shift=[0,12];return {frames:[dots+raw,dots+raw+demoArrow(a,b,demoGreen,t.sol),dots+raw+demoArrow(a,b,demoGreen,t.sol)+demoArrow(add(a,shift),add(b,shift),demoGreen,'x',true)],captions:['Repérer les vecteurs','Trouver le vecteur manquant','Tracer un représentant où tu veux']}}

   let point=category===1||category===3,scale=category>=2,coef=[1,1],kind='sum';
   if(category===0){coef=[[1,1],[1,-1],[1,1,1],[-1,1,-1]][type]}
   if(category===1){if(type>=3)return translationDemo(type);coef=type===2?[1,1,1]:type===1?[1,-1]:[1];}
   if(category===2&&type===4)return reductionDemo();
   if(scale){coef=[[3],[2,-1],[2,1,-1],[-.75],[2,-1],[.5]][type];kind=type===3?'fraction':type===4?'reduce':type===5?'isolate':'scale';if(kind==='reduce')coef=[2,-1]}
   const base=[[32,-16],[18,24],[24,-10]], namesD=point?['BC','DE','CD']:['u','v','w'];
   if(kind==='fraction'){base[0]=[64,-32];if(point)coef=[.5]}if(kind==='isolate')base[0]=[64,-32];if(kind==='reduce'){base[1]=base[0];namesD[1]=namesD[0]}
   const starts=[[14,23],[83,18],[132,39]];if(kind==='fraction'||kind==='isolate')starts[0]=[14,49];
   if(point&&coef.length===3){starts[2]=add(starts[0],base[0]);base[2]=add(starts[1],mul(starts[2],-1))}
   const pts=coef.map((k,i)=>mul(base[i],k));
   // Find a common origin so the whole chain stays within the diagram.
   let offsets=[[0,0]];pts.forEach(v=>offsets.push(add(offsets.at(-1),v)));
   let minX=Math.min(...offsets.map(v=>v[0])),maxX=Math.max(...offsets.map(v=>v[0])),minY=Math.min(...offsets.map(v=>v[1])),maxY=Math.max(...offsets.map(v=>v[1]));
   const origin=[clamp(34,12-minX,168-maxX),clamp(61,11-minY,75-maxY)];
   const chain=offsets.map(v=>add(origin,v));let raw='',converted='',joined='';
   coef.forEach((k,i)=>{
     let a=starts[i],b=add(a,base[i]);if(kind!=='reduce'||i===0){raw+=demoArrow(a,b,demoColors[i],namesD[i]);if(point){raw+=demoDot(a,namesD[i][0])+demoDot(b,namesD[i][1])}}
     let start=chain[i],end=chain[i+1],lab=(k===1?'':k===-1?'−':k===-.75?'−¾':k===.5?'½':String(k))+namesD[i];
     if(kind==='fraction'&&!point){let part=mul(base[i],-1/4);for(let j=0;j<3;j++){let aa=add(start,mul(part,j));joined+=demoArrow(aa,add(aa,part),demoColors[i],j===1?'−¼'+namesD[i]:'',true)}}else joined+=demoArrow(start,end,demoColors[i],lab,true);
     if(kind==='fraction'||kind==='isolate'){let n=kind==='fraction'&&!point?4:2,unit=mul(base[i],1/n);let x=[45,55];converted+=demoArrow(x,add(x,base[i]),demoColors[i],namesD[i]);for(let j=1;j<n;j++){let p=add(x,mul(unit,j));converted+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="2.3" fill="'+demoColors[i]+'"/>'}}
     else if(Math.abs(k)>1){for(let j=0;j<Math.abs(k);j++){let aa=add(start,mul(base[i],j*Math.sign(k)));converted+=demoArrow(aa,add(aa,mul(base[i],Math.sign(k))),demoColors[i],namesD[i],true)}}else converted+=demoArrow(start,end,demoColors[i],lab,true);
   });
   const last=chain.at(-1),result=demoArrow(origin,last,demoGreen,point?'AM':'AM');
   const captions=[point?'Créer les vecteurs':'Repérer les vecteurs',kind==='fraction'?(point?'Partager en 2 et prendre une part':'Partager en 4, puis prendre −3 parts'):kind==='isolate'?'Diviser les deux membres par 2':kind==='reduce'?'Réduire les termes semblables':scale?'Multiplier chaque vecteur':coef.some(k=>k<0)?'Former les opposés':'Créer les représentants',coef.length>1?'Enchaîner les représentants':kind==='fraction'?(point?'Ancrer la moitié en A':'Enchaîner les parts opposées'):'Ancrer le représentant en A','Tracer la réponse'];
   return {frames:[raw,converted,joined+demoDot(origin,'A'),joined+result+demoDot(origin,'A')+demoDot(last,'M')],captions};
 }
 function renderDemo(){if(!demo)return;let grid='<rect width="180" height="84" rx="5" fill="#f7fafc"/>';for(let x=10;x<180;x+=10)grid+='<path d="M'+x+' 0V84" stroke="#e0e7ed" stroke-width=".6"/>';for(let y=10;y<84;y+=10)grid+='<path d="M0 '+y+'H180" stroke="#e0e7ed" stroke-width=".6"/>';$('demoGraph').innerHTML=grid+demo.frames[demoIndex];$('demoCaption').textContent=demo.captions[demoIndex];$('demoStep').textContent=(demoIndex+1)+' / '+demo.frames.length;$('demoPrev').disabled=demoIndex===0;$('demoNext').disabled=demoIndex===demo.frames.length-1}
 function playDemo(){if(!demo||$('typeDemo').hidden)return;if(demoTimer!==null){stopDemo();return}if(demoIndex===demo.frames.length-1){demoIndex=0;renderDemo()}$('demoPlay').textContent='Ⅱ';$('demoPlay').setAttribute('aria-label','Mettre en pause');function tick(){if(demoIndex>=demo.frames.length-1){stopDemo();return}demoIndex++;renderDemo();demoTimer=setTimeout(tick,1600)}demoTimer=setTimeout(tick,1600)}
 function showDemo(b){stopDemo();let type=seriesMode===0?Number(b.dataset.mode):seriesMode===1?['one','two','three','many','para','mid'].indexOf(b.dataset.pointMode):seriesMode===2?Number(b.dataset.scaleMode):seriesMode===3?Number(b.dataset.pointScaleMode):Number(b.dataset.eqMode);demo=makeDemo(seriesMode,type);demoIndex=0;$('selectedType').innerHTML=b.innerHTML;$('typeChoices').hidden=true;$('typeDemo').hidden=false;modePicker.dataset.state='demo';renderDemo()}
 $('backTypes').onclick=showTypes;$('demoPrev').onclick=()=>{stopDemo();if(demoIndex>0){demoIndex--;renderDemo()}};$('demoNext').onclick=()=>{stopDemo();if(demo&&demoIndex<demo.frames.length-1){demoIndex++;renderDemo()}};$('demoPlay').onclick=playDemo;
 document.querySelectorAll('#modes button,#pointFilters button,#scaleModes button,#pointScaleModes button,#eqModes button').forEach(b=>b.addEventListener('click',()=>{showDemo(b);updateStudio()}));
 document.querySelectorAll('.tabs button').forEach(b=>b.addEventListener('click',()=>{showTypes();updateStudio()}));
 $('reset').onclick=()=>{if(done){if(index<length())$('next').onclick();else reset();return}if(seriesMode===3&&pointScaleMode===5){let slot=(index-1)%pointScaleDeck.length,choices=pointScaleDeck.map((form,i)=>({form,i})).filter(o=>Math.abs(pointScaleTemplates[5][o.form][0])!==Math.abs(q.k));if(choices.length){let other=choices[rand(0,choices.length-1)].i;[pointScaleDeck[slot],pointScaleDeck[other]]=[pointScaleDeck[other],pointScaleDeck[slot]]}}fresh()};

 function expand(value){main.classList.toggle('expanded',value);$('expand').hidden=true;let control=$('collapse');control.setAttribute('aria-expanded',String(!value));control.setAttribute('aria-label',value?'Déployer le panneau':'Réduire le panneau');control.title=value?'Déployer le panneau':'Réduire le panneau';syncExpandedVectors();fitBoard()}
 $('collapse').onclick=()=>expand(!main.classList.contains('expanded'));$('expand').onclick=()=>expand(false);
 document.addEventListener('pointerdown',e=>{if(displayMenu.open&&!displayMenu.contains(e.target))displayMenu.open=false;if($('zoomMenu').open&&!$('zoomMenu').contains(e.target))$('zoomMenu').open=false});
 function theme(value){document.body.classList.toggle('light',value==='light');$('themeToggle').textContent=value==='light'?'☾':'☀';try{localStorage.setItem('vector-studio-theme',value)}catch{}}
 let saved='dark';try{saved=localStorage.getItem('vector-studio-theme')||'dark'}catch{}
 theme(saved);$('themeToggle').onclick=()=>theme(document.body.classList.contains('light')?'dark':'light');
 function full(){if(document.fullscreenElement){document.exitFullscreen?.();return}if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>$('feedback').textContent='Le plein écran est indisponible sur ce navigateur.');else $('feedback').textContent='Le plein écran est indisponible sur ce navigateur.'}
 $('fullscreen').onclick=full;document.addEventListener('fullscreenchange',()=>{$('fullscreen').textContent=document.fullscreenElement?'⊡':'⛶'});
 document.addEventListener('keydown',e=>{if(e.target.matches('input,select,textarea,button,summary')&&!(e.ctrlKey&&e.key.toLowerCase()==='z'))return;
 const k=e.key.toLowerCase();if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();(e.shiftKey?$('redoStep'):$('undoStep')).click()}else if((e.ctrlKey||e.metaKey)&&k==='y'){e.preventDefault();$('redoStep').click()}else if(k==='m'&&!done){(isPointSeries()?$('placeMode'):$('freePlace')).click()}else if(k==='escape'&&!done){(isPointSeries()?$('drawMode'):$('freeMove')).click()}else if(k==='enter'){if(done)$('next').click();else if(!$('check').disabled)$('check').click()}else if(k==='f'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();full()}});
 
 // Zoom: viewBox preserves mathematical coordinates and the grid snapping engine.
 let zoom=1, origin=[0,0], touches=new Map(),pinching=false,pinch=null;
 function applyZoom(){svg.setAttribute('viewBox',`${origin[0]} ${origin[1]} ${760/zoom} ${520/zoom}`);$('zoomReset').textContent=Math.round(zoom*100)+' %';$('zoomPercent').textContent=$('zoomReset').textContent;$('zoomOut').disabled=zoom<=1;$('zoomIn').disabled=zoom>=3}
 function resetZoom(){zoom=1;origin=[0,0];applyZoom()}
 function toSvg(x,y){let p=new DOMPoint(x,y).matrixTransform(svg.getScreenCTM().inverse());return [p.x,p.y]}
 function zoomAt(z,x,y,newX=x,newY=y){const before=toSvg(x,y);let next=clamp(z,1,3);let old=zoom;zoom=next;applyZoom();let after=toSvg(newX,newY);origin=[clamp(origin[0]+before[0]-after[0],0,760-760/zoom),clamp(origin[1]+before[1]-after[1],0,520-520/zoom)];applyZoom()}
 function centerZoom(z){let r=svg.getBoundingClientRect();zoomAt(z,r.left+r.width/2,r.top+r.height/2)}
 $('zoomIn').onclick=()=>centerZoom(zoom*1.25);
 $('zoomOut').onclick=()=>centerZoom(zoom/1.25);
 $('zoomReset').onclick=resetZoom;
 svg.addEventListener('wheel',e=>{if(drag||answerDrag||labelDrag)return;e.preventDefault();zoomAt(zoom*Math.exp(-e.deltaY*.0018),e.clientX,e.clientY)},{passive:false});
 const pinchData=()=>{let [a,b]=[...touches.values()];return {x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,d:Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))}};
 svg.addEventListener('pointerdown',e=>{
   if(e.pointerType==='touch'){
     touches.set(e.pointerId,[e.clientX,e.clientY]);
     if(touches.size>=2||pinching){
       e.preventDefault();e.stopImmediatePropagation();
       if(!pinching){pinching=true;let old=pending;pending=null;drag=null;labelDrag=null;answerDrag=null;anchor=null;if(old){restore(old);$('feedback').textContent=''}}
       svg.setPointerCapture(e.pointerId);if(touches.size>=2)pinch=pinchData();return
     }
   }
   begin()
 },true);
 svg.addEventListener('pointermove',e=>{
   if(e.pointerType!=='touch'||!touches.has(e.pointerId))return;touches.set(e.pointerId,[e.clientX,e.clientY]);
   if(!pinching)return;e.preventDefault();e.stopImmediatePropagation();
   if(touches.size>=2){let now=pinchData();if(pinch)zoomAt(zoom*now.d/pinch.d,pinch.x,pinch.y,now.x,now.y);pinch=now}
 },true);
 for(let type of ['pointerup','pointercancel'])svg.addEventListener(type,e=>{
   if(e.pointerType!=='touch')return;touches.delete(e.pointerId);if(!pinching)return;
   e.stopImmediatePropagation();e.preventDefault();if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);if(touches.size<2)pinch=null;if(!touches.size){pinching=false;pending=null}
 },true);
 window.addEventListener('pointerup',e=>{if(e.pointerType==='touch'&&!svg.contains(e.target)){touches.delete(e.pointerId);if(!touches.size){pinching=false;pinch=null}}});

 // One contextual palette for the four series, including automatic resultants.
 function activeVector(){
   if(sumSelection&&sumCache.has(sumSelection))return sumSelection;
   if(isPointSeries())return selected===-2&&answer?'green':work[selected]?'work:'+work[selected].id:null;
   if(extraSelected!==null&&extraReps.some(w=>w.id===extraSelected))return 'extra:'+extraSelected;
   if(answer&&(sel1==='green'||freeMode==='place'))return 'green';
   if(reps&&sel1?.startsWith('rep:')&&!deletedReps.has(+sel1.slice(4)))return sel1;
   return null;
 }
 function selectConstruction(key){
   sumSelection=null;extraSelected=null;sel1=null;first=null;preview=null;selected=-1;
   freeMode='move';toolMode='draw';
   if(key==='green'){if(isPointSeries())selected=-2;else sel1='green'}
   else if(key.startsWith('sum:'))sumSelection=key;
   else if(key.startsWith('work:'))selected=work.findIndex(w=>'work:'+w.id===key);
   else if(key.startsWith('extra:')){extraSelected=+key.slice(6);sel1=key;reps=true}
   else if(key.startsWith('rep:')){sel1=key;reps=true}
 }
 function removeConstruction(key){
   if(done||!key)return;
   hiddenVectors.delete(key);labelManual.delete(key);labelPrevious.delete(key);
   if(key==='green'){answer=null;answerOrigin=null;preview=null;greenReverse=false}
   else if(key.startsWith('sum:'))deletedSums.add(key);
   else if(key.startsWith('rep:'))deletedReps.add(+key.slice(4));
   else if(key.startsWith('extra:'))extraReps=extraReps.filter(w=>'extra:'+w.id!==key);
   else if(key.startsWith('work:'))work=work.filter(w=>'work:'+w.id!==key);
   selectConstruction('');render();
 }
 function constructionItems(){
   let items=[];
   if(isPointSeries())items=work.map(w=>({key:'work:'+w.id,html:termsHTML(termsOf(w)),kind:w.mobile?'Représentant':'Vecteur',color:w.color}));
   else{
     if(reps&&!isScaleSeries())q.vs.forEach((v,i)=>{if(!deletedReps.has(i))items.push({key:'rep:'+i,html:termsHTML(termsOf({label:names[i],neg:opposite&&q.signs[i]<0})),kind:'Représentant',color:colors[i]})});
     items.push(...extraReps.map(w=>({key:'extra:'+w.id,html:termsHTML(termsOf(w)),kind:'Représentant',color:w.color})));
   }
   for(let [key,t] of sumCache)items.push({key,html:termsHTML(t.terms),kind:'Somme',color:sumColor});
   if(answer)items.push({key:'green',html:isEquality()?vh('x'):geometryTask()?'M':vh(isPointSeries()&&greenReverse?'MA':'AM'),kind:'Réponse',color:'#008b58'});
   return items;
 }
 function syncExpandedVectors(){
   let items=constructionItems(),active=activeVector(),expanded=main.classList.contains('expanded');
   const eye='<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>';
   const trash='<path d="M4 6h16M9 6V3h6v3M7 6l1 14h8l1-14M10 10v7m4-7v7"/>';
   const icon=path=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">'+path+'</svg>';
   for(let id of ['normalVectors','expandedVectors']){
     let list=$(id),scroll=list.scrollTop,show=items.length>0&&(id==='expandedVectors'?expanded:!expanded);list.hidden=!show;
     list.innerHTML=items.map(o=>{let hidden=hiddenVectors.has(o.key)&&!(done&&o.key==='green');return '<div class="vector-row'+(o.key===active?' active':'')+(hidden?' vector-hidden':'')+'"><button data-select-vector="'+o.key+'" aria-label="Sélectionner : '+o.kind+'" title="'+o.kind+'"><i style="background:'+o.color+'"></i><span>'+o.html+'</span><small>'+o.kind+'</small></button><button data-toggle-vector="'+o.key+'" aria-label="'+(hidden?'Afficher':'Masquer')+' '+o.kind.toLowerCase()+'" title="'+(hidden?'Afficher':'Masquer')+'" '+(done&&o.key==='green'?'disabled':'')+'>'+icon(eye+(hidden?'<path d="M3 3 21 21" stroke-width="2.5"/>':''))+'</button><button data-remove-vector="'+o.key+'" aria-label="Supprimer '+o.kind.toLowerCase()+'" title="Supprimer" '+(done?'disabled':'')+'>'+icon(trash)+'</button></div>'}).join('');
     list.scrollTop=scroll;
     list.querySelectorAll('[data-select-vector]').forEach(b=>b.onclick=()=>{let key=b.dataset.selectVector;if(hiddenVectors.has(key)){begin();hiddenVectors.delete(key);selectConstruction(key);render();finish()}else{selectConstruction(key);render()}});
     list.querySelectorAll('[data-toggle-vector]').forEach(b=>b.onclick=()=>{let key=b.dataset.toggleVector;begin();if(hiddenVectors.has(key))hiddenVectors.delete(key);else{hiddenVectors.add(key);if(activeVector()===key)selectConstruction('')}render();finish()});
     list.querySelectorAll('[data-remove-vector]').forEach(b=>b.onclick=()=>{if(done)return;begin();removeConstruction(b.dataset.removeVector);finish()});
   }
 }
 function selectedObject(){
   const t=sumCache.get(sumSelection);
   if(t)return {p:t.origin,v:add(t.end,mul(t.origin,-1)),terms:t.terms,label:sumName(t),color:sumColor,sum:t};
   if(isPointSeries())return selected>=0?work[selected]:null;if(sel1==='green')return null;
   if(extraSelected!==null){let w=extraReps.find(w=>w.id===extraSelected);if(w)return w}
   if(isScaleSeries())return scaleSource();
   let m=/^(orig|rep):(\d+)$/.exec(sel1||'');
   if(!m)return null;
   let i=+m[2];if(!q.vs[i])return null;
   return {id:'f'+i,p:m[1]==='rep'?positions[i]:q.starts[i],v:m[1]==='rep'?repVector(i):q.vs[i],label:names[i],neg:m[1]==='rep'&&opposite&&q.signs[i]<0,color:colors[i]}
 }
 function syncContextTools(){
   let w=selectedObject(),green=!!answer&&(isPointSeries()?selected===-2:sel1==='green'||freeMode==='place'&&extraSelected===null),freeBasic=seriesMode===0,valid=!!w&&Math.abs(w.v[0])<=N&&Math.abs(w.v[1])<=M;
   $('contextCopy').disabled=done||(!freeBasic&&!valid)||(!!w&&!valid);
   $('contextOpp').disabled=done||(!valid&&(!green||geometryTask()||isEquality()||!isPointSeries())&&!(freeBasic&&q.signs.includes(-1)));
   $('contextDelete').disabled=done||!activeVector();
   $('contextCopy').setAttribute('aria-pressed',String(freeBasic&&reps&&!w));
   $('contextOpp').setAttribute('aria-pressed',String(freeBasic&&opposite&&!w));
   let r=$('selectionReadout');r.hidden=!w&&!green;r.innerHTML=w?'Sélection : '+termsHTML(termsOf(w)):green?'Réponse : '+(isEquality()?vh('x'):geometryTask()?'M':vh(greenReverse?'MA':'AM')):'';
 }
 function createBasicCopy(w,neg){
   if(!w||done)return;
   if((isPointSeries()?work.filter(x=>x.mobile).length:extraReps.length)>=18){$('feedback').textContent='Supprime un représentant avant d’en créer un autre.';return}
   let v=mul(w.v,neg?-1:1);if(Math.abs(v[0])>N||Math.abs(v[1])>M){$('feedback').textContent='Ce vecteur dépasse le quadrillage.';return}
   let p=fit(add(w.p,[1,1]),v);if(eq(p,w.p))p=fit(add(w.p,[-1,-1]),v);
   let terms=termsOf(w).map(t=>({...t,neg:neg?!t.neg:!!t.neg})),item={id:++uid,p,v,terms,label:termsName(terms),neg:false,mobile:true,color:w.color||sumColor};
   if(isPointSeries()){work.push(item);selected=work.length-1;toolMode='draw';first=null;preview=null}
   else{extraReps.push(item);extraSelected=item.id;sel1='extra:'+item.id;reps=true;freeMode='move'}
   sumSelection=null;help=false;$('feedback').textContent=neg?'Opposé créé. Déplace-le sur le quadrillage.':'Représentant créé. Déplace-le sur le quadrillage.';render();
 }
 $('contextCopy').onclick=()=>{
   if(done)return;let w=selectedObject();
   if(w?.sum){copySum();return}
   if(isScaleSeries()){scaleCreate(1,1,true);return}
   if(isPointSeries()){if(w)addCopy(false);return}
   if(!w&&deletedReps.size){deletedReps.clear();reps=true;help=false;freeMode='move';render();return}
   if(!w||!reps){$('reps').onclick();return}
   createBasicCopy(w,false)
 };
 $('contextOpp').onclick=()=>{
   if(done)return;let w=selectedObject();
   if(isPointSeries()&&selected===-2&&answer){if(!geometryTask()&&!isEquality())addCopy(true);return}
   if(isScaleSeries()){scaleCreate(-1);return}
   if(isPointSeries()&&w&&!w.sum){addCopy(true);return}
   if(w){createBasicCopy(w,true);return}
   if(seriesMode===0&&q.signs.includes(-1))$('opposite').onclick()
 };
 $('contextDelete').onclick=()=>removeConstruction(activeVector());
 // Fit the white frame exactly to the SVG's aspect ratio in the available stage.
 function boardDimensions(w,h){let bw=Math.min(w,h*760/520);return [Math.max(0,bw),Math.max(0,bw*520/760)]}
 function fitBoard(){
   let stage=$('boardStage'),w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
   let [bw,bh]=boardDimensions(w,h);
   board.style.width=bw+'px';board.style.height=bh+'px';
 }
 if(typeof ResizeObserver!=='undefined'){let resize=new ResizeObserver(fitBoard);resize.observe($('boardStage'))}
 window.addEventListener('resize',()=>{if(window.matchMedia?.('(orientation:portrait)').matches&&main.classList.contains('expanded'))expand(false);fitBoard()});
 // Compact coefficient panels and label modes.
 scaleTool=null;
 const oldScale=syncScale;
 syncScale=function(){oldScale();let w=isScaleSeries()?scaleSource():null;$('coefficientPopover').hidden=!w||!scaleTool||done;if(isScaleSeries()){$('multTab').disabled=$('fracTab').disabled=done||!w;$('multValue').textContent=$('multK').value;$('coefficientTitle').innerHTML=(scaleTool==='frac'?'Fractionner ':'Multiplier ')+(w?termsHTML(termsOf(w)):'')}}; 
 $('closeCoefficient').onclick=()=>{scaleTool=null;syncScale()};
 document.addEventListener('pointerdown',e=>{if(scaleTool&&!$('coefficientPopover').hidden&&!$('coefficientPopover').contains(e.target)&&!$('multTab').contains(e.target)&&!$('fracTab').contains(e.target)){scaleTool=null;syncScale()}});
 $('multTab').onclick=()=>{if(main.classList.contains('expanded'))expand(false);scaleTool=scaleTool==='mult'?null:'mult';syncScale()};
 $('fracTab').onclick=()=>{if(main.classList.contains('expanded'))expand(false);scaleTool=scaleTool==='frac'?null:'frac';syncScale()};
 $('multK').oninput=()=>{$('multValue').textContent=$('multK').value};
 for(let id of ['makeMultiple','makeFraction']){let action=$(id).onclick;$(id).onclick=()=>{let before=uid;action();if(uid!==before){scaleTool=null;syncScale()}}}
 try{let saved=localStorage.getItem('vector-lab-label-mode');if(['selected','smart','all'].includes(saved))labelMode=saved}catch{}
 const labelNames={smart:'Intelligent',all:'Toutes',selected:'Masquées'};
 function labelIcon(){let mode=labelMode;try{localStorage.setItem('vector-lab-label-mode',mode)}catch{}document.querySelectorAll('[data-label-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.labelMode===mode)));$('labelCycle').innerHTML='<svg viewBox="0 0 42 42" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 32 28 9m-8 0h8v8"/>'+(mode==='selected'?'<path d="m23 24 12 12m0-12L23 36"/>':'<rect x="20" y="23" width="17" height="14" rx="3" '+(mode==='smart'?'stroke-dasharray="3 2"':'')+'/><text x="28" y="34" fill="currentColor" stroke="none" font-size="12" text-anchor="middle" font-style="italic">u</text>')+'</svg><span>'+labelNames[mode]+'</span>';$('labelCycle').setAttribute('aria-label','Étiquettes : '+labelNames[mode]);$('labelCycle').title='Étiquettes : '+labelNames[mode]+' (cliquer pour changer)'}
 $('labelCycle').onclick=()=>{let modes=['smart','all','selected'];labelMode=modes[(modes.indexOf(labelMode)+1)%3];document.querySelectorAll('[data-label-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.labelMode===labelMode)));labelIcon();render()};
 document.querySelectorAll('[data-label-mode]').forEach(x=>x.addEventListener('click',labelIcon));
 // Explanatory tooltip with long press on touch; suppress the resulting click.
 const tip=document.createElement('div');tip.id='toolTip';tip.hidden=true;tip.setAttribute('role','tooltip');document.body.appendChild(tip);
 let tipTimer=null,held=null,suppress=null,pressPos=null;
 function hideTip(){clearTimeout(tipTimer);tip.hidden=true}
 function showTip(b){if(!b?.dataset.tip)return;tip.textContent=b.dataset.tip;tip.hidden=false;let r=b.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;tip.style.left=clamp(r.left+(r.width-w)/2,6,innerWidth-w-6)+'px';tip.style.top=(r.bottom+h+8<innerHeight?r.bottom+6:Math.max(6,r.top-h-6))+'px'}
 document.querySelectorAll('[data-tip]').forEach(b=>{b.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')tipTimer=setTimeout(()=>showTip(b),450)});b.addEventListener('pointerleave',hideTip);b.addEventListener('focus',()=>showTip(b));b.addEventListener('blur',hideTip);b.addEventListener('pointerdown',e=>{hideTip();if(e.pointerType==='touch'){held=b;pressPos=[e.clientX,e.clientY];tipTimer=setTimeout(()=>{showTip(b);suppress=b},550)}});b.addEventListener('contextmenu',e=>e.preventDefault())});
 document.addEventListener('pointermove',e=>{if(held&&pressPos&&Math.hypot(e.clientX-pressPos[0],e.clientY-pressPos[1])>9){held=null;hideTip()}});
 document.addEventListener('pointerup',()=>{clearTimeout(tipTimer);held=null;if(suppress)setTimeout(()=>{suppress=null;hideTip()},1600)});
 document.addEventListener('pointercancel',()=>{held=null;hideTip()});
 document.addEventListener('click',e=>{if(suppress&&suppress.contains(e.target)){e.stopImmediatePropagation();e.preventDefault();suppress=null;hideTip()}else hideTip()},true);
 labelIcon();showTypes();resetZoom();render();fitBoard();
 window.vectorStudioRefresh=()=>{showTypes();fitBoard();render()};
})();
