"use strict";
/* ================= NAVIGATION ================= */
var curView="hub";
var lampDragActive=false;
function moveNavLamp(){
  if(lampDragActive) return;
  if(document.body.classList.contains("gaming") || document.body.classList.contains("authing")) return;
  var nav=document.getElementById("bottomnav"), lamp=document.getElementById("navlamp");
  if(!nav || !lamp) return;
  var btn=nav.querySelector("button.on");
  if(!btn) return;
  var nr=nav.getBoundingClientRect(), br=btn.getBoundingClientRect();
  if(!nr.width) return;
  lamp.style.transform="translateX("+(((br.left-nr.left)+br.width/2)-lamp.offsetWidth/2)+"px)";
}
/* ---- Contraste de la barre : la pilule est translucide, donc quand elle flotte
   au-dessus d'un fond clair (ex. bouton cyan « Commencer »), les libellés
   disparaissent. On regarde ce qu'il y a derrière la barre : fond clair ->
   classe .nav-bright (libellés et icônes en noir), fond sombre -> classe
   retirée (couleurs d'origine). Vérifié au changement de vue, au scroll, au
   redimensionnement et au chargement. ---- */
function navLuminance(r,g,b){
  function lin(c){ c/=255; return c<=0.03928 ? c/12.92 : Math.pow((c+0.055)/1.055,2.4); }
  return 0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b);
}
function navParseColor(str){
  if(!str) return null;
  var m=/rgba?\(([^)]+)\)/.exec(str);
  if(!m) return null;
  var p=m[1].split(",").map(function(x){ return parseFloat(x); });
  if(p.length<3 || isNaN(p[0])) return null;
  if(p.length>3 && p[3]<0.5) return null; /* (quasi) transparent : on remonte vers le fond opaque */
  return { r:p[0], g:p[1], b:p[2] };
}
function navBgUnder(el){
  /* Couleur de fond effective : celle de l'élément, sinon celle du premier
     ancêtre opaque ; un dégradé compte via sa première couleur. */
  var n=el;
  while(n){
    var cs=null;
    try{ cs=getComputedStyle(n); }catch(e){ cs=null; }
    if(cs){
      var c=navParseColor(cs.backgroundColor);
      if(c) return c;
      var g=/rgba?\([^)]+\)/.exec(cs.backgroundImage||"");
      if(g){ c=navParseColor(g[0]); if(c) return c; }
    }
    n=n.parentElement||n.parentNode||n.parent||null;
  }
  return null;
}
function navIsUnderNav(el, nav){
  var n=el;
  while(n){ if(n===nav) return true; n=n.parentElement||n.parentNode||n.parent||null; }
  return false;
}
function navTextColor(el){
  /* Couleur du texte de l'élément, seulement s'il porte lui-même du texte
     (pas un conteneur : sa couleur héritée ne dit rien de ce qui s'affiche
     à ce point). */
  var kids = el.children ? el.children.length : (el.childElementCount || 0);
  var txt = (el.textContent || "").trim();
  if(kids !== 0 || !txt) return null;
  var cs=null;
  try{ cs=getComputedStyle(el); }catch(e){ cs=null; }
  if(!cs) return null;
  return navParseColor(cs.color);
}
function updateNavContrast(){
  var nav=document.getElementById("bottomnav");
  if(!nav) return;
  if(document.body.classList.contains("gaming") || document.body.classList.contains("authing")){ nav.classList.remove("nav-bright"); return; }
  if(typeof document.elementsFromPoint!=="function") return;
  var nr=nav.getBoundingClientRect();
  if(!nr.width) return;
  var bright=false;
  /* Grille d'échantillons : un point tous les ~28 px, sur 2 hauteurs (icônes
     et libellés). À chaque point, on regarde le premier élément hors barre :
     son fond (opaque) OU sa couleur de texte s'il porte lui-même du texte —
     un titre clair ou cyan (Acte, « Étape », nom de mission) efface les
     libellés autant qu'un fond clair. */
  var cols=Math.max(1, Math.ceil(nr.width/28));
  for(var r=0;r<2 && !bright;r++){
    var y=nr.top+nr.height*(r===0?0.35:0.7);
    for(var i=0;i<cols && !bright;i++){
      var x=nr.left+((i+0.5)*nr.width/cols);
      var els=document.elementsFromPoint(x, y);
      for(var j=0;j<els.length;j++){
        var el=els[j];
        if(navIsUnderNav(el, nav)) continue;
        var c=navBgUnder(el);
        if(c && navLuminance(c.r,c.g,c.b)>0.4){ bright=true; break; }
        var t=navTextColor(el);
        if(t && navLuminance(t.r,t.g,t.b)>0.4){ bright=true; break; }
        break; /* premier élément hors barre à ce point */
      }
    }
  }
  nav.classList.toggle("nav-bright", bright);
}
var navContrastQueued=false;
function queueNavContrast(){
  if(navContrastQueued) return;
  navContrastQueued=true;
  requestAnimationFrame(function(){ navContrastQueued=false; updateNavContrast(); });
}
/* Onglet surligné pour chaque vue : les trois parcours de leçons (devops, soc,
   cloudlessons) et la galerie Malwares surlignent l'onglet Parcours. Les vues
   sans onglet (menu, help, pack, jeux…) ne surlignent rien : moveNavLamp() ne
   trouve alors aucun bouton .on et laisse la lampe à sa dernière position. */
var NAV_TAB = { devops: "parcours", soc: "parcours", cloudlessons: "parcours", malwares: "parcours" };
function show(view){
  if(view!=="pack" && typeof stopNetAnim==="function") stopNetAnim();
  curView=view;
  document.querySelectorAll(".view").forEach(function(v){ v.classList.remove("on"); });
  $("view-"+view).classList.add("on");
  var gaming = ["tri","phish","defense","briefing","debrief","cold","delayed","campaign"].indexOf(view)>=0;
  document.body.classList.toggle("gaming", gaming);
  document.body.classList.toggle("authing", view==="auth");
  var tab = NAV_TAB[view] || view;
  document.querySelectorAll("#bottomnav button").forEach(function(b){ b.classList.toggle("on", b.getAttribute("data-nav")===tab); });
  moveNavLamp();
  updateNavContrast();
  window.scrollTo(0,0);
  if(view==="hub") renderHub();
  if(view==="pack") renderPack();
  if(view==="dojo") renderDojo();
  if(view==="parcours") renderParcours();
  if(view==="malwares") renderMalwares();
  if(view==="devops") renderDevOps();
  if(view==="soc") renderSoc();
  if(view==="cloudlessons") renderCloudLessons();
  if(view==="missions") renderMissions();
  if(view==="profil") renderProfil();
  if(view==="menu") renderMenu();
}
document.querySelectorAll("#bottomnav button").forEach(function(b){
  b.addEventListener("click", function(){ sndTap(); show(b.getAttribute("data-nav")); });
});
/* Menu déplacé dans la barre du haut (icône #menuBtn, à côté du son) : la vue
   #view-menu existe toujours ; ce bouton est son seul point d'entrée depuis la
   barre, les autres appels show("menu") du code (retour de Fonctionnement du
   jeu) sont inchangés. */
(function(){
  var mb=document.getElementById("menuBtn");
  if(mb) mb.addEventListener("click", function(){ sndTap(); show("menu"); });
})();
window.addEventListener("resize", moveNavLamp);
window.addEventListener("orientationchange", moveNavLamp);
window.addEventListener("resize", queueNavContrast);
window.addEventListener("orientationchange", queueNavContrast);
window.addEventListener("scroll", queueNavContrast, {passive:true});
window.addEventListener("scrollend", queueNavContrast);
 /* Filet de sécurité : sur certains téléphones, les événements de scroll ne sont
   pas toujours délivrés pendant le défilement tactile (inertie) — on revérifie
   donc aussi quand le doigt se lève, à la fin du défilement (scrollend) et au
   retour dans l'appli. Plus d'intervalle permanent : le contraste ne se
   recalcule que sur événements (changement de vue, scroll, scrollend, touchend,
   resize, orientationchange, visibilitychange, chargement). */
window.addEventListener("touchend", queueNavContrast, {passive:true});
document.addEventListener("visibilitychange", function(){ if(!document.hidden) updateNavContrast(); });
updateNavContrast();
/* ---- Lampe déplaçable au doigt : maintenir et glisser depuis n'importe quel point de la pilule ----
   Tap (doigt levé sans bouger) = clic normal sur l'onglet. Au-delà de ~8 px horizontaux, c'est un
   drag : la lampe suit le doigt, l'onglet sous la lampe s'active au passage, snap au relâchement,
   et le clic de fin de geste est supprimé pour ne pas déclencher un tap par accident. */
(function(){
  var nav=document.getElementById("bottomnav"), lamp=document.getElementById("navlamp");
  if(!nav || !lamp) return;
  var THRESH=8;
  var pid=null, startX=0, startTx=0, dragging=false, downOnLamp=false, suppressClick=false, suppressT=null;
  function armSuppress(){
    suppressClick=true;
    clearTimeout(suppressT);
    suppressT=setTimeout(function(){ suppressClick=false; }, 350);
  }
  function tabCenters(){
    var nr=nav.getBoundingClientRect(), out=[];
    nav.querySelectorAll("button").forEach(function(b){
      var br=b.getBoundingClientRect();
      out.push({ view:b.getAttribute("data-nav"), x:(br.left-nr.left)+br.width/2 });
    });
    return out;
  }
  function lampTx(){
    var m=/translateX\((-?[\d.]+)px\)/.exec(lamp.style.transform||"");
    return m ? parseFloat(m[1]) : 0;
  }
  function nearestTab(x){
    var cs=tabCenters();
    if(!cs.length) return null;
    var best=cs[0];
    cs.forEach(function(c){ if(Math.abs(c.x-x)<Math.abs(best.x-x)) best=c; });
    return best;
  }
  nav.addEventListener("pointerdown", function(e){
    if(pid!==null) return;
    if(e.button!==undefined && e.button!==0) return;
    pid=e.pointerId; startX=e.clientX; startTx=lampTx();
    dragging=false;
    downOnLamp = (e.target===lamp) || lamp.contains(e.target);
  });
  nav.addEventListener("pointermove", function(e){
    if(pid===null || e.pointerId!==pid) return;
    var dx=e.clientX-startX;
    if(!dragging){
      if(Math.abs(dx)<=THRESH) return;
      dragging=true;
      lampDragActive=true;
      lamp.style.transition="none";
    }
    var cs=tabCenters();
    if(!cs.length) return;
    var half=lamp.offsetWidth/2;
    var tx=startTx+dx;
    var min=cs[0].x-half, max=cs[cs.length-1].x-half;
    if(tx<min) tx=min;
    if(tx>max) tx=max;
    lamp.style.transform="translateX("+tx+"px)";
    var cx=tx+half, best=cs[0];
    cs.forEach(function(c){ if(Math.abs(c.x-cx)<Math.abs(best.x-cx)) best=c; });
    if(best.view!==curView) show(best.view);
  });
  function finishDrag(){
    pid=null;
    dragging=false;
    downOnLamp=false;
    lampDragActive=false;
    lamp.style.transition="";
    armSuppress();
    moveNavLamp();
  }
  function endDrag(e){
    if(pid===null || (e && e.pointerId!==pid)) return;
    if(dragging){ finishDrag(); return; }
    if(downOnLamp){
      /* Tap sur la lampe ou sa zone tactile élargie (qui recouvre une partie de la pilule) :
         activer l'onglet le plus proche du point touché, comme un tap normal. */
      var nr=nav.getBoundingClientRect();
      var best=nearestTab(e.clientX-nr.left);
      pid=null; downOnLamp=false;
      armSuppress();
      if(best){ sndTap(); show(best.view); }
      return;
    }
    /* Tap simple sur un onglet : ne rien faire, le clic normal du bouton s'en charge. */
    pid=null; downOnLamp=false;
  }
  function cancelDrag(e){
    if(pid===null || (e && e.pointerId!==pid)) return;
    if(dragging){ finishDrag(); return; }
    pid=null; dragging=false; downOnLamp=false;
  }
  nav.addEventListener("pointerup", endDrag);
  nav.addEventListener("pointercancel", cancelDrag);
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", cancelDrag);
  nav.addEventListener("click", function(e){
    if(suppressClick){ suppressClick=false; e.preventDefault(); e.stopPropagation(); }
  }, true);
})();