/* Visite guidée contextuelle, sans dépendance ni appel externe. */
(function(){
  'use strict';
  var firstVisitKey='cyber-reflexes-visite-v1';
  var home=location.pathname.split('/').pop()==='index.html'||location.pathname.endsWith('/');
  var header=document.querySelector(home?'.nav .wrap':'.topbar');
  if(!header) return;

  var steps=home?[
    {selector:'.hero-copy h1',title:'Bienvenue dans Cyber-réflexes',body:'Ce site accompagne une journée d’atelier. Vous avancez à votre rythme, avec des exercices concrets.'},
    {selector:'.stats .wrap',title:'Une journée, plusieurs activités',body:'Ces chiffres résument le parcours. Les exercices se font sur la tablette et aucune donnée n’est envoyée en ligne.'},
    {selector:'#programme .prog a[href="etape1.html"]',title:'Suivez le programme',body:'Chaque ligne ouvre une étape. Commencez par « Verrouiller son appareil », puis avancez dans l’ordre indiqué.'},
    {selector:'.outils-anim',title:'Les ressources du formateur',body:'Le formateur peut accéder ici au baromètre et au carnet de bord imprimable.'},
    {selector:'.hero-actions .btn-primary',title:'À vous de jouer',body:'Ce bouton ouvre la première étape. Vous retrouverez aussi le programme en revenant à l’accueil.'}
  ]:[
    {selector:'.topbar .brand',title:'Retour à l’accueil',body:'Le nom du site vous ramène au programme de la journée à tout moment.'},
    {selector:'.hero-etape .he-copy h1',title:'Votre étape',body:'Le titre présente l’activité. Juste en dessous, vous trouverez son objectif et ce que vous allez produire.'},
    {selector:'main .exo .exo-tete',title:'Essayez par vous-même',body:'Les blocs « Exercice » proposent une manipulation. Suivez la consigne, puis vérifiez votre réponse lorsque c’est proposé.'},
    {selector:'.pager a, .pager .suivant',title:'Continuez le parcours',body:'En bas de page, utilisez les liens pour revenir à l’étape précédente ou poursuivre.'}
  ];
  if(!home&&document.body.hasAttribute('data-chrono')) steps.splice(3,0,{selector:'#chronoPill',title:'Un minuteur à disposition',body:'Le formateur peut régler ce minuteur pour accompagner les activités. Il se trouve au bord de l’écran.'});

  var trigger=document.createElement('button');
  trigger.type='button';trigger.className='tour-launch';trigger.textContent='✦ Visite guidée';
  trigger.setAttribute('aria-label','Lancer la visite guidée de cette page');
  if(home) header.insertBefore(trigger,header.querySelector('.cta'));
  else header.insertBefore(trigger,header.querySelector('.progres'));

  var layer=null, focusBox=null, panel=null, masks=[], index=0, active=[], oldFocus=null;
  function visible(el){return !!el&&getComputedStyle(el).display!=='none'&&!!el.getClientRects().length}
  function clamp(n,low,high){return Math.max(low,Math.min(n,high))}
  function setBox(node,x,y,w,h){Object.assign(node.style,{left:x+'px',top:y+'px',width:Math.max(0,w)+'px',height:Math.max(0,h)+'px'})}
  function place(){
    if(!layer) return;
    var target=document.querySelector(active[index].selector);
    if(!visible(target)) return;
    var r=target.getBoundingClientRect(),vw=innerWidth,vh=innerHeight,pad=6;
    var x=clamp(r.left-pad,8,vw-8),y=clamp(r.top-pad,8,vh-8);
    var right=clamp(r.right+pad,x,vw-8),bottom=clamp(r.bottom+pad,y,vh-8);
    setBox(masks[0],0,0,vw,y);setBox(masks[1],0,y,x,bottom-y);
    setBox(masks[2],right,y,vw-right,bottom-y);setBox(masks[3],0,bottom,vw,vh-bottom);
    setBox(focusBox,x,y,right-x,bottom-y);
    var pw=panel.offsetWidth,ph=panel.offsetHeight,gap=15;
    var px=clamp(x,14,Math.max(14,vw-pw-14));
    var py=bottom+gap;
    if(py+ph>vh-10) py=y-ph-gap;
    if(py<10) py=clamp((vh-ph)/2,10,Math.max(10,vh-ph-10));
    panel.style.left=px+'px';panel.style.top=py+'px';
  }
  function show(){
    if(!layer) return;
    var step=active[index],target=document.querySelector(step.selector);
    if(!visible(target)) return;
    panel.querySelector('.tour-count').textContent='Visite guidée · '+(index+1)+' / '+active.length;
    panel.querySelector('h2').textContent=step.title;
    panel.querySelector('p').textContent=step.body;
    panel.querySelector('.tour-back').hidden=index===0;
    panel.querySelector('.tour-next').textContent=index===active.length-1?'Terminer':'Suivant';
    target.scrollIntoView({block:'center',behavior:'auto'});
    requestAnimationFrame(function(){place();panel.querySelector('.tour-next').focus()});
  }
  function close(){
    if(!layer) return;
    layer.remove();layer=null;removeEventListener('resize',place);removeEventListener('scroll',place,true);
    document.removeEventListener('keydown',keys,true);
    try{localStorage.setItem(firstVisitKey,'1')}catch(e){}
    if(oldFocus&&oldFocus.isConnected) oldFocus.focus();
  }
  function keys(e){
    if(!layer) return;
    if(e.key==='Escape'){e.preventDefault();close();return}
    if(e.key==='Tab'){
      var buttons=Array.from(panel.querySelectorAll('button:not([hidden])'));
      var first=buttons[0],last=buttons[buttons.length-1];
      if(!panel.contains(document.activeElement)){e.preventDefault();first.focus()}
      else if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
    }
  }
  function start(){
    if(layer) return;
    active=steps.filter(function(s){return visible(document.querySelector(s.selector))});
    if(!active.length) return;
    oldFocus=document.activeElement;index=0;masks=[];
    layer=document.createElement('div');layer.className='tour-layer';
    for(var k=0;k<4;k++){var mask=document.createElement('div');mask.className='tour-shade';layer.appendChild(mask);masks.push(mask)}
    focusBox=document.createElement('div');focusBox.className='tour-focus';layer.appendChild(focusBox);
    panel=document.createElement('div');panel.className='tour-panel';panel.setAttribute('role','dialog');
    panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','tourTitle');
    panel.innerHTML='<span class="tour-count"></span><h2 id="tourTitle"></h2><p></p>'+
      '<div class="tour-actions"><button type="button" class="tour-skip">Passer</button>'+
      '<button type="button" class="tour-back">Précédent</button><button type="button" class="tour-next">Suivant</button></div>';
    layer.appendChild(panel);document.body.appendChild(layer);
    panel.querySelector('.tour-skip').addEventListener('click',close);
    panel.querySelector('.tour-back').addEventListener('click',function(){if(index>0){index--;show()}});
    panel.querySelector('.tour-next').addEventListener('click',function(){if(index===active.length-1) close();else{index++;show()}});
    addEventListener('resize',place);addEventListener('scroll',place,true);
    document.addEventListener('keydown',keys,true);show();
  }
  trigger.addEventListener('click',start);
  if(home){
    var seen=false;
    try{seen=localStorage.getItem(firstVisitKey)==='1'}catch(e){}
    if(!seen) requestAnimationFrame(function(){requestAnimationFrame(start)});
  }
})();
