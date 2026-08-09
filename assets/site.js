/* Suivi de progression léger (localStorage) — partagé par toutes les pages.
   Le suivi persiste PENDANT la session (une équipe retrouve ses ✓ en
   revenant à l'accueil). La remise à zéro est MANUELLE : l'animateur
   réinitialise la tablette au début de chaque session (y compris entre
   deux demi-journées du même jour). Le bouton de réinitialisation
   s'affiche sur l'accueil dès qu'une progression est présente. */
var CR = (function(){
  var KEY = 'cyber-reflexes-progression';
  function lire(){
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; }
    catch(e){ return {}; }
  }
  function ecrire(p){
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch(e){}
  }
  return {
    marquer: function(cle){ var p = lire(); p[cle] = true; ecrire(p); },
    estFait: function(cle){ return !!lire()[cle]; },
    tout: lire,
    reinitialiser: function(){ try { localStorage.removeItem(KEY); } catch(e){} }
  };
})();

/* Minuteur formateur — activable manuellement, bip de fin (Web Audio, hors ligne).
   Ne s'affiche que sur les pages dont le <body> porte l'attribut data-chrono. */
(function(){
  function init(){
    if(!document.body || !document.body.hasAttribute('data-chrono')) return;
    if(document.getElementById('chronoWidget')) return;

    var total = 5*60, restant = total, timer = null, enMarche = false, actx = null;

    var wrap = document.createElement('div');
    wrap.id = 'chronoWidget'; wrap.className = 'chrono';
    wrap.innerHTML =
      '<button type="button" class="chrono-pill" id="chronoPill" aria-expanded="false">'+
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 13V9"/><path d="M9 2h6"/></svg><span>Minuteur</span></button>'+
      '<div class="chrono-panel" id="chronoPanel" hidden>'+
        '<div class="chrono-tete"><b>Minuteur</b><button type="button" class="chrono-x" id="chronoX" aria-label="Fermer le minuteur"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6 18 18M18 6 6 18"/></svg></button></div>'+
        '<div class="chrono-set"><button type="button" class="chrono-adj" data-adj="-1" aria-label="Moins une minute">−</button><input type="text" class="chrono-aff" id="chronoAff" value="05:00" inputmode="numeric" aria-label="Durée du minuteur (modifiable au clavier)"><button type="button" class="chrono-adj" data-adj="1" aria-label="Plus une minute">+</button></div>'+
        '<div class="chrono-presets" id="chronoPresets"><button type="button" data-min="3">3</button><button type="button" data-min="5">5</button><button type="button" data-min="10">10</button><button type="button" data-min="25">25</button><span class="chrono-unit">min</span></div>'+
        '<div class="chrono-cmd"><button type="button" class="chrono-go" id="chronoGo">Démarrer</button><button type="button" class="chrono-reset" id="chronoReset">Reset</button></div>'+
      '</div>';
    document.body.appendChild(wrap);

    var pill=document.getElementById('chronoPill'), panel=document.getElementById('chronoPanel'),
        aff=document.getElementById('chronoAff'), go=document.getElementById('chronoGo');

    function fmt(s){ var m=Math.floor(s/60), r=s%60; return (m<10?'0':'')+m+':'+(r<10?'0':'')+r; }
    function maj(){ aff.value=fmt(restant); }
    function debloqueAudio(){ try{ if(!actx) actx=new (window.AudioContext||window.webkitAudioContext)(); if(actx.state==='suspended') actx.resume(); }catch(e){} }
    function beep(){
      try{
        if(!actx) actx=new (window.AudioContext||window.webkitAudioContext)();
        var t0=actx.currentTime;
        // série de bips distincts (~3 s) pour bien s'entendre dans la salle
        [0,0.55,1.1,1.65,2.2,2.75].forEach(function(base){
          [[0,880],[0.18,1175]].forEach(function(p){
            var o=actx.createOscillator(), g=actx.createGain(), t=t0+base+p[0];
            o.type='sine'; o.frequency.value=p[1]; o.connect(g); g.connect(actx.destination);
            g.gain.setValueAtTime(0.0001,t);
            g.gain.exponentialRampToValueAtTime(0.5,t+0.02);
            g.gain.exponentialRampToValueAtTime(0.0001,t+0.15);
            o.start(t); o.stop(t+0.16);
          });
        });
      }catch(e){}
    }
    function stop(){ clearInterval(timer); timer=null; enMarche=false; go.textContent='Démarrer'; aff.readOnly=false; }
    function fini(){ stop(); restant=0; maj(); aff.classList.add('chrono-fini'); beep(); setTimeout(function(){ aff.classList.remove('chrono-fini'); },4000); }
    function tick(){ restant--; maj(); if(restant<=0) fini(); }
    function demarrer(){ if(restant<=0) return; debloqueAudio(); enMarche=true; go.textContent='Pause'; aff.readOnly=true; timer=setInterval(tick,1000); }

    pill.addEventListener('click', function(){ var o=panel.hidden; panel.hidden=!o; pill.setAttribute('aria-expanded', o?'true':'false'); wrap.classList.toggle('ouvert', o); });
    document.getElementById('chronoX').addEventListener('click', function(){ panel.hidden=true; pill.setAttribute('aria-expanded','false'); wrap.classList.remove('ouvert'); });
    go.addEventListener('click', function(){ enMarche ? stop() : demarrer(); });
    document.getElementById('chronoReset').addEventListener('click', function(){ stop(); restant=total; aff.classList.remove('chrono-fini'); maj(); });
    document.getElementById('chronoPresets').addEventListener('click', function(e){
      var b=e.target.closest('button[data-min]'); if(!b) return;
      debloqueAudio(); stop(); total=parseInt(b.getAttribute('data-min'),10)*60; restant=total;
      aff.classList.remove('chrono-fini'); maj();
      document.querySelectorAll('#chronoPresets button[data-min]').forEach(function(x){ x.classList.toggle('actif', x===b); });
    });
    wrap.addEventListener('click', function(e){
      var a=e.target.closest('.chrono-adj'); if(!a) return;
      var v=restant + parseInt(a.getAttribute('data-adj'),10)*60;
      if(v<60) v=60; if(v>99*60) v=99*60;
      restant=v; if(!enMarche) total=v;
      aff.classList.remove('chrono-fini'); maj();
      document.querySelectorAll('#chronoPresets button[data-min]').forEach(function(x){ x.classList.remove('actif'); });
    });
    function parseEntree(str){
      str=(str||'').trim(); var m=0, s=0;
      if(str.indexOf(':')>-1){ var pa=str.split(':'); m=parseInt(pa[0]||'0',10)||0; s=parseInt(pa[1]||'0',10)||0; }
      else { var d=str.replace(/\D/g,''); if(!d) return null; if(d.length<=2){ m=parseInt(d,10); } else { s=parseInt(d.slice(-2),10); m=parseInt(d.slice(0,-2),10); } }
      if(s>59) s=59; var tot=m*60+s; if(tot<5) tot=5; if(tot>99*60+59) tot=99*60+59; return tot;
    }
    function applique(){
      var t=parseEntree(aff.value); if(t==null) t=restant;
      restant=t; if(!enMarche) total=t;
      aff.classList.remove('chrono-fini'); maj();
      document.querySelectorAll('#chronoPresets button[data-min]').forEach(function(x){ x.classList.remove('actif'); });
    }
    aff.addEventListener('focus', function(){ if(enMarche){ aff.blur(); return; } setTimeout(function(){ try{aff.select();}catch(e){} },0); });
    aff.addEventListener('keydown', function(e){ if(e.key==='Enter'){ e.preventDefault(); applique(); aff.blur(); } });
    aff.addEventListener('blur', applique);
    maj();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
