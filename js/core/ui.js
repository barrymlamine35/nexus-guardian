"use strict";
/* ================= UI UTILS ================= */
function $(id){ return document.getElementById(id); }
function esc(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;"); }
/* ---- Mélange des QCM au rendu (correctif bug « bonne réponse toujours en B ») ----
   qcmOrder(n) : permutation aléatoire de 0..n-1 (Fisher–Yates), neuve à chaque appel.
   qcmOrderFor(store, key, n) : même permutation, mémorisée par question dans `store`
   (stable tant que la question est affichée, neuve au prochain affichage).
   Les boutons gardent l'index D'ORIGINE en data-* : les réponses enregistrées,
   les comparaisons avec .ok/.jok, les `why` et les scores ne changent pas.
   Ne PAS utiliser pour les questions d'ordre (frises, kill chains, disp) : là,
   l'ordre des boutons fait partie de l'exercice. */
function qcmOrder(n){ var a=[]; for(var i=0;i<n;i++) a.push(i); for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
function qcmOrderFor(store, key, n){ if(!store[key] || store[key].length!==n) store[key]=qcmOrder(n); return store[key]; }
/* ================= GUIDAGE — PARCOURS RECOMMANDÉ (chantier 2, 2026-11-30) =================
   Source de la recommandation : Menu → Fonctionnement du jeu (js/screens/help.js,
   « Le parcours conseillé ») — UNE seule chaîne, « pour débuter (et préparer
   Security+ en pratiquant) » : Start Here → Linux Luminarium → Playing With
   Programs → Computing 101 → Intro to Cybersecurity, puis Web Security,
   Cryptographic Exploitation, Intro RE & Binary Exploitation, Program Security,
   System Security, Software Exploitation. help.js ne distingue pas les 3
   profils : la correspondance ci-dessous reprend SA chaîne et ne l'invente pas,
   elle ne fait que l'adapter à chaque choix :
   - "debutant" (et null / "skip" : pas de choix) → la chaîne help.js dans
     l'ordre, puis DevOps, Outils SOC, Cloud.
   - "intermediaire" → la même chaîne sans Start Here (les bases sont
     supposées acquises), puis Outils SOC, DevOps, Cloud.
   - "securityplus" → Start Here d'abord (il enseigne la plateforme : terminal,
     /challenge, /flag — indispensable partout), puis Intro to Cybersecurity
     (le dojo le plus proche des domaines Security+), puis le Pack Security+
     (révision pour l'examen), puis le reste de la chaîne, puis DevOps, SOC, Cloud.
   Rien n'est verrouillé : le choix ne fait que déterminer ce que montrent la
   carte « Ta prochaine étape » (accueil) et le badge « Recommandé » (Dojo).
   Les ids de leçons sont réguliers (vérifié sur les fichiers de données) :
   Dojo PREFIXE-01..NN (zéro devant), DevOps/SOC/Cloud PREFIXE1..12 (sans zéro).
   On les génère donc sans charger les données — l'accueil reste léger. */
var GUIDANCE_DOJO = [
  { course:"sh", prefix:"SH", count:10, name:"Start Here", screen:"start", tile:"djStart" },
  { course:"ll", prefix:"LL", count:17, name:"Linux Luminarium", screen:"lum", tile:"djLum" },
  { course:"pwp", prefix:"PWP", count:17, name:"Playing With Programs", screen:"pwp", tile:"djPwp" },
  { course:"c101", prefix:"C101", count:27, name:"Computing 101", screen:"c101", tile:"djC101" },
  { course:"ics", prefix:"ICS", count:29, name:"Intro to Cybersecurity", screen:"ics", tile:"djIcs" },
  { course:"ws", prefix:"WS", count:19, name:"Web Security", screen:"ws", tile:"djWs" },
  { course:"ce", prefix:"CE", count:12, name:"Cryptographic Exploitation", screen:"crypto", tile:"djCrypto" },
  { course:"ire", prefix:"IRE", count:15, name:"Intro to Reverse Engineering & Binary Exploitation", screen:"ire", tile:"djIre" },
  { course:"ps", prefix:"PS", count:18, name:"Program Security", screen:"progsec", tile:"djPs" },
  { course:"ss", prefix:"SS", count:16, name:"System Security", screen:"syssec", tile:"djSs" },
  { course:"se", prefix:"SE", count:16, name:"Software Exploitation", screen:"softexp", tile:"djSe" }
];
var GUIDANCE_DEVOPS = [
  { key:"docker", prefix:"DV-D", name:"Docker" },
  { key:"k8s", prefix:"DV-K", name:"Kubernetes" },
  { key:"gitlab", prefix:"DV-G", name:"GitLab CI/CD" },
  { key:"secops", prefix:"DV-S", name:"SecOps" }
];
var GUIDANCE_SOC = [
  { key:"splunk", prefix:"SOC-SP", name:"Splunk" },
  { key:"falcon", prefix:"SOC-FA", name:"CrowdStrike Falcon" },
  { key:"sentinel", prefix:"SOC-SE", name:"Microsoft Sentinel" },
  { key:"threat", prefix:"SOC-TM", name:"Threat Modeling" },
  { key:"sentinelone", prefix:"SOC-SN", name:"SentinelOne" },
  { key:"tenable", prefix:"SOC-TE", name:"Tenable" }
];
var GUIDANCE_CLOUD = [
  { key:"aws", prefix:"CL-AW", name:"AWS" },
  { key:"terraform", prefix:"CL-TF", name:"Terraform" },
  { key:"soc2", prefix:"CL-SC", name:"SOC 2 & Prowler" }
];
var GUIDANCE_PACK_TOTAL = 18; /* scénarios du Pack Security+ */
function guidanceDojoInfo(course){
  for(var i=0;i<GUIDANCE_DOJO.length;i++){ if(GUIDANCE_DOJO[i].course===course) return GUIDANCE_DOJO[i]; }
  return GUIDANCE_DOJO[0];
}
function guidanceTrack(){
  var o = (typeof S!=="undefined") ? S.onboarding : null;
  var dj = function(c){ return { kind:"dojo", course:c }; };
  if(o==="intermediaire") return [dj("ll"),dj("pwp"),dj("c101"),dj("ics"),dj("ws"),dj("ce"),dj("ire"),dj("ps"),dj("ss"),dj("se"),{kind:"soc"},{kind:"devops"},{kind:"cloud"}];
  if(o==="securityplus") return [dj("sh"),dj("ics"),{kind:"pack"},dj("ll"),dj("pwp"),dj("c101"),dj("ws"),dj("ce"),dj("ire"),dj("ps"),dj("ss"),dj("se"),{kind:"devops"},{kind:"soc"},{kind:"cloud"}];
  return [dj("sh"),dj("ll"),dj("pwp"),dj("c101"),dj("ics"),dj("ws"),dj("ce"),dj("ire"),dj("ps"),dj("ss"),dj("se"),{kind:"devops"},{kind:"soc"},{kind:"cloud"}];
}
function guidanceDojoId(info, n){ return info.prefix + "-" + (n<10 ? "0"+n : ""+n); }
function guidanceNextDojoLesson(course){
  var info = guidanceDojoInfo(course), done = S.dojo.done || {};
  for(var n=1;n<=info.count;n++){ var id = guidanceDojoId(info, n); if(!done[id]) return { kind:"dojo", course:course, id:id, num:n, total:info.count }; }
  return null;
}
function guidanceNextTrackLesson(track){
  var secs = track==="devops" ? GUIDANCE_DEVOPS : (track==="soc" ? GUIDANCE_SOC : GUIDANCE_CLOUD);
  var done = (track==="devops" ? S.devops.done : (track==="soc" ? S.soc.done : S.cloud.done)) || {};
  for(var s=0;s<secs.length;s++){
    for(var n=1;n<=12;n++){ var id = secs[s].prefix + n; if(!done[id]) return { kind:track, section:secs[s].key, id:id, num:n, total:12, sectionName:secs[s].name }; }
  }
  return null;
}
/* Première étape non terminée du parcours recommandé, ou null si tout est fait.
   La partie en cours passe avant tout (reprise). */
function nextStep(){
  if(S.inProgress && S.inProgress.game) return { kind:"game", game:S.inProgress.game };
  var tr = guidanceTrack();
  for(var i=0;i<tr.length;i++){
    var st = tr[i];
    if(st.kind==="dojo"){ var d = guidanceNextDojoLesson(st.course); if(d) return d; continue; }
    if(st.kind==="pack"){
      var nScen = (S.pack && S.pack.scen) ? Object.keys(S.pack.scen).length : 0;
      if(nScen < GUIDANCE_PACK_TOTAL) return { kind:"pack" };
      continue;
    }
    var t = guidanceNextTrackLesson(st.kind); if(t) return t;
  }
  return null;
}
/* Premier module Dojo non terminé du parcours recommandé (pour le badge). */
function recommendedDojoCourse(){
  var tr = guidanceTrack();
  for(var i=0;i<tr.length;i++){
    if(tr[i].kind!=="dojo") continue;
    var d = guidanceNextDojoLesson(tr[i].course);
    if(d) return d;
  }
  return null;
}
function guidanceValidDojoLesson(id){
  if(!id || typeof id!=="string") return false;
  var m = /^([A-Z0-9]+)-(\d+)$/.exec(id); if(!m) return false;
  for(var i=0;i<GUIDANCE_DOJO.length;i++){
    if(GUIDANCE_DOJO[i].prefix===m[1]){ var n = +m[2]; return n>=1 && n<=GUIDANCE_DOJO[i].count; }
  }
  return false;
}
/* Titre d'une leçon quand ses données sont déjà chargées, "" sinon
   (l'accueil ne charge pas les données juste pour un titre). */
function guidanceLessonTitle(step){
  try{
    if(step.kind==="dojo" && typeof dojoListOf==="function"){
      var list = dojoListOf(step.course);
      if(Array.isArray(list)){ for(var i=0;i<list.length;i++){ if(list[i].id===step.id) return list[i].t || ""; } }
    }
    if(step.kind==="devops" && typeof devopsFind==="function"){ var f = devopsFind(step.id); if(f && f.L) return f.L.t || ""; }
    if(step.kind==="soc" && typeof socData==="function"){
      var d = socData(); for(var k in d){ var L = d[k].find(function(x){ return x.id===step.id; }); if(L) return L.t || ""; }
    }
    if(step.kind==="cloud" && typeof clData==="function"){
      var c = clData(); for(var k2 in c){ var L2 = c[k2].find(function(x){ return x.id===step.id; }); if(L2) return L2.t || ""; }
    }
  }catch(e){}
  return "";
}
function nextStepLabel(step){
  if(step.kind==="game"){ var g = (typeof GAMES!=="undefined") ? GAMES[step.game] : null; return { title: g ? g.name : step.game, sub: g ? g.lieu : "" }; }
  if(step.kind==="pack"){
    var n = (S.pack && S.pack.scen) ? Object.keys(S.pack.scen).length : 0;
    return { title:"Pack Security+", sub:"Scénarios éclair · " + n + " / " + GUIDANCE_PACK_TOTAL };
  }
  if(step.kind==="dojo"){
    var info = guidanceDojoInfo(step.course), t = guidanceLessonTitle(step);
    return { title: info.name + " · " + step.id, sub: "Dojo · Leçon " + step.num + " / " + step.total + (t ? " — " + t : "") };
  }
  var trackName = step.kind==="devops" ? "DevOps" : (step.kind==="soc" ? "Outils SOC" : "Cloud");
  var t2 = guidanceLessonTitle(step);
  return { title: step.sectionName + " · " + step.id, sub: trackName + " · Leçon " + step.num + " / " + step.total + (t2 ? " — " + t2 : "") };
}
/* Ouverture différée d'une leçon DevOps / SOC / Cloud : leurs variables
   d'écran (devopsScreen, socScreen, clScreen) vivent dans des fichiers chargés
   à la demande — les régler avant le chargement serait écrasé par leur
   `var ... = "map"`. On passe donc par pendingLesson, consommé en tête du
   vrai rendu (renderDevOps / renderSoc / renderCloudLessons / renderDojo). */
var pendingLesson = null;
function consumePendingLesson(){ var p = pendingLesson; pendingLesson = null; return p; }
function openNextStep(step){
  var st = step || nextStep();
  if(!st) return;
  if(st.kind==="game"){ if(typeof resumeGame==="function") resumeGame(); return; }
  if(st.kind==="pack"){ packTab = "home"; show("pack"); return; }
  if(st.kind==="dojo"){
    pendingLesson = { track:"dojo", course:st.course, id:st.id };
    S.dojo.lastLesson = st.id; save();
    dojoScreen = "lesson"; dojoLessonId = st.id;
    show("dojo"); return;
  }
  pendingLesson = { track:st.kind, section:st.section, id:st.id };
  show(st.kind==="devops" ? "devops" : (st.kind==="soc" ? "soc" : "cloudlessons"));
}
/* ---- Utilitaires partagés (déplacés depuis js/dojo/terminal.js, allègement 2026-11-29) ----
   Ces aides sont utilisées par le cœur (missions, debriefs, Profil) ET par les sections
   chargées à la demande (terminaux DevOps / SOC / Cloud, Pack) : elles vivent donc ici,
   dans le cœur chargé au démarrage, et non plus dans le terminal du Dojo. */
var DJ_REDUCED = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
function djNormCmd(s){ return String(s == null ? "" : s).replace(/\s+/g, " ").trim(); }
function djCountUp(el){
  var m = String(el.textContent).match(/^(\+?)(\d+)(.*)$/); if(!m) return;
  var plus = m[1], target = parseInt(m[2], 10), suf = m[3] || "";
  if(DJ_REDUCED || target === 0) return;
  var t0 = null;
  function frame(ts){
    if(!t0) t0 = ts;
    var p = Math.min(1, (ts - t0) / 400);
    el.textContent = plus + Math.round(target * (1 - Math.pow(1 - p, 2))) + suf;
    if(p < 1) requestAnimationFrame(frame); else el.textContent = plus + target + suf;
  }
  requestAnimationFrame(frame);
}
function pkScoreCount(el){
  if(!el) return;
  var target = parseInt(el.getAttribute("data-pct") || "0", 10);
  if(DJ_REDUCED || !target){ return; }
  var t0 = null;
  function frame(ts){
    if(!t0) t0 = ts;
    var p = Math.min(1, (ts - t0) / 500);
    var v = Math.round(target * (1 - Math.pow(1 - p, 2)));
    el.childNodes[0].nodeValue = String(v);
    if(p < 1) requestAnimationFrame(frame);
    else { el.childNodes[0].nodeValue = String(target); }
  }
  requestAnimationFrame(frame);
}
var msTypeTimers = [];
function msTypeEl(el, txt, onDone){
  if(!el) return;
  if(DJ_REDUCED || !txt){ el.textContent = txt || ""; el.classList.remove("typing"); if(onDone) onDone(); return; }
  var i = 0, step = txt.length > 220 ? 6 : 2, finished = false, timer = null;
  function finish(){ if(finished) return; finished = true;
    if(timer){ clearInterval(timer); }
    el.textContent = txt; el.classList.remove("typing"); if(onDone) onDone(); }
  el.addEventListener("click", finish);
  timer = setInterval(function(){
    i += step; el.textContent = txt.slice(0, i);
    if(i >= txt.length) finish();
  }, 10);
  msTypeTimers.push(timer);
}
function msClearType(){ msTypeTimers.forEach(function(t){ clearInterval(t); }); msTypeTimers = []; }
function msScoreCount(root){
  if(!root) return;
  var el = root.querySelector(".scorebig"); if(!el || !el.childNodes[0]) return;
  var target = parseInt(el.childNodes[0].nodeValue, 10);
  if(isNaN(target) || DJ_REDUCED || target === 0) return;
  var t0 = null;
  function frame(ts){
    if(!t0) t0 = ts;
    var p = Math.min(1, (ts - t0) / 400);
    el.childNodes[0].nodeValue = String(Math.round(target * (1 - Math.pow(1 - p, 2))));
    if(p < 1) requestAnimationFrame(frame); else el.childNodes[0].nodeValue = String(target);
  }
  requestAnimationFrame(frame);
}
function msStaggerWhy(root){
  if(!root) return;
  root.querySelectorAll(".whyitem").forEach(function(w, i){
    w.classList.add("ms-stagger"); w.style.animationDelay = (i*60)+"ms";
  });
}

var toastT=null;
function toast(msg){ var t=$("toast"); t.textContent=msg; t.classList.add("on"); clearTimeout(toastT); toastT=setTimeout(function(){t.classList.remove("on");},2600); }
function sheet(html){ $("sheet").innerHTML=html; $("overlay").classList.add("on"); }
function closeSheet(){ $("overlay").classList.remove("on"); }
$("overlay").addEventListener("click", function(e){ if(e.target===$("overlay")) closeSheet(); });
/* Point 5 (2026-12-01) : délégation — tout bouton [data-close] d'une feuille
   la ferme (remplace les gestionnaires onclick closeSheet() en ligne). Un seul écouteur
   sur #overlay, conteneur stable : les feuilles sont rendues dynamiquement. */
$("overlay").addEventListener("click", function(e){ var b = (e.target && e.target.closest) ? e.target.closest("[data-close]") : null; if(b) closeSheet(); });
var ICONS = {
  coin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v9M9.2 9.6c.6-1 1.6-1.4 2.8-1.4 1.5 0 2.6.8 2.6 2 0 2.9-5.6 1.5-5.6 4.1 0 1.2 1.2 2 2.9 2 1.3 0 2.4-.5 3-1.5"/></svg>',
  flame:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.8c.6 3.2-.7 5-2.2 6.8C8.4 11.3 7.4 13 7.4 15.2A4.9 4.9 0 0 0 12.3 20a4.9 4.9 0 0 0 4.9-4.9c0-1.9-.8-3.3-1.7-4.7-.3 1-.9 1.8-1.8 2.3.4-2.7-.4-6.9-1.7-9.9z"/></svg>',
  sndOn:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M4 9.5v5h3.5L12 18.6V5.4L7.5 9.5H4z" fill="currentColor" stroke="none"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.4 7.4 0 0 1 0 10.4"/></svg>',
  sndOff:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M4 9.5v5h3.5L12 18.6V5.4L7.5 9.5H4z" fill="currentColor" stroke="none"/><path d="M15.5 9.8l5 5m0-5l-5 5"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M4.5 12.5 10 18 19.5 6.5"/></svg>',
  warn:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 4 22 20.5H2z"/><path d="M12 10v4.5M12 17.4v.1"/></svg>',
  up:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 20V5.5M6 11l6-6 6 6"/></svg>',
  shield:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3 5 5.8v5.4c0 4.6 3 7.7 7 9.3 4-1.6 7-4.7 7-9.3V5.8z"/></svg>',
  medal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="14.5" r="5.5"/><path d="M8.5 9.8 6 3.5h4l2 3.6 2-3.6h4l-2.5 6.3"/></svg>',
  link:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.5 13.5a4.2 4.2 0 0 0 6 0l3-3a4.24 4.24 0 1 0-6-6l-1.7 1.7"/><path d="M13.5 10.5a4.2 4.2 0 0 0-6 0l-3 3a4.24 4.24 0 1 0 6 6l1.7-1.7"/></svg>',
  clip:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M20 11.5 12.6 18a5.3 5.3 0 0 1-7.4-7.4l7.6-7.4a3.5 3.5 0 0 1 4.9 4.9l-7.5 7.3a1.75 1.75 0 0 1-2.4-2.5l6.8-6.6"/></svg>',
  flag:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 21.5v-17"/><path d="M5 5c4-2.2 7 2 12 .3v8.9c-5 1.7-8-2.5-12-.3"/></svg>',
  trash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/></svg>',
  box:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 3 4 7v10l8 4 8-4V7z"/><path d="M4 7l8 4 8-4M12 11v10"/></svg>'
};
var pkPrevCredits = null;
function renderTop(){
  $("tbAlias").textContent = S.alias;
  var tg = $("tbGrade"); if(tg) tg.textContent = actGrade();
  var before = pkPrevCredits;
  $("tbCredits").innerHTML = ICONS.coin + S.credits;
  if(before !== null && S.credits > before){
    var chip = $("tbCredits");
    chip.classList.remove("pk-coin-pop");
    void chip.offsetWidth;
    chip.classList.add("pk-coin-pop");
  }
  pkPrevCredits = S.credits;
  $("tbStreak").innerHTML = ICONS.flame + S.streak + " j";
  $("soundBtn").innerHTML = S.sound ? ICONS.sndOn : ICONS.sndOff;
}
$("soundBtn").addEventListener("click", function(){ S.sound=!S.sound; save(); if(S.sound) sndTap(); toast(S.sound ? "Son activé" : "Son coupé"); });
/* ================= ESPACE DE NOMS NG (chantier 3, 2026-11-30) =================
   Point d'entree propre au-dessus des globales historiques, sans big-bang.

   Ce qui est sous NG :
   - NG.dojo : etat d'ecran du Dojo (screen, lessonId, answer, order,
     orderDone, qcmOrders, term) — PROXY VIVANT sur les globales historiques
     (dojoScreen declaree dans js/core/lazy.js ; dojoLessonId, dojoAnswer,
     dojoOrder, dojoOrderDone, dojoQcmOrders dans js/dojo/dojo.js ; djTerm
     dans js/dojo/terminal.js). Lire NG.dojo.screen renvoie la valeur
     courante de dojoScreen, l'ecrire la modifie. Le dispatcher renderDojo()
     passe par NG.dojo ; les corps d'ecrans deplaces verbatim gardent les
     noms historiques (meme stockage, zero duplication).
   - NG.help : Fonctionnement n'a pas d'etat d'ecran persistant (renderHelp
     est sans etat ; le filtre du glossaire est local au DOM) — objet
     documente, sans proxy, pour garder la meme forme que NG.dojo/NG.guidance.
   - NG.guidance : lecon en attente (pendingLesson, declaree dans ce
     fichier) + parcours d'accueil (S.onboarding, lu sur le S courant) +
     acces aux fonctions de guidage (guidanceTrack, nextStep, openNextStep,
     consumePendingLesson).
   - Registre vivant NG.S, NG.$, NG.show, NG.renderHub, NG.sndTap, NG.toast,
     NG.sheet, NG.closeSheet, NG.save, NG.esc, NG.isGuest, NG.renderDojo,
     NG.renderHelp : des getters/setters qui renvoient vers la variable
     reelle — jamais une copie. NG.S suit donc S meme quand S est re-assigne
     (demo, migration, import : state.js re-assigne S dans loadRealState /
     normalizeState).

   Ce qui RESTE global historique, et pourquoi :
   - les centaines de references existantes (S, $, show, renderX, ...) ne
     sont pas renommees : un renommage general casserait les onclick en
     ligne et les ~100 fichiers en scripts classiques. NG est un point
     d'entree propre par-dessus, pas une reecriture.
   - les handlers appeles par des onclick en ligne (show, closeSheet, ...)
     restent exposes sur window : NG ne les remplace pas, il y donne acces.
   - dojoScreen et packTab restent declares dans js/core/lazy.js (le coeur
     les regle avant le chargement differe ; js/dojo/dojo.js les conserve).

   Pre-requis : NG.dojo exige la section Dojo chargee (ses globales vivent
   dans js/dojo/*, sauf screen dans lazy.js) ; le registre exige le coeur
   charge. C'est toujours le cas quand un rendu tourne : dans le shell,
   ui.js se charge avant les sections differees, et dans le fichier
   tout-en-un l'ordre js_order est le meme. */
var NG = {};
NG.dojo = {};
Object.defineProperties(NG.dojo, {
  screen: { enumerable: true, get: function(){ return dojoScreen; }, set: function(v){ dojoScreen = v; } },
  lessonId: { enumerable: true, get: function(){ return dojoLessonId; }, set: function(v){ dojoLessonId = v; } },
  answer: { enumerable: true, get: function(){ return dojoAnswer; }, set: function(v){ dojoAnswer = v; } },
  order: { enumerable: true, get: function(){ return dojoOrder; }, set: function(v){ dojoOrder = v; } },
  orderDone: { enumerable: true, get: function(){ return dojoOrderDone; }, set: function(v){ dojoOrderDone = v; } },
  qcmOrders: { enumerable: true, get: function(){ return dojoQcmOrders; }, set: function(v){ dojoQcmOrders = v; } },
  term: { enumerable: true, get: function(){ return djTerm; }, set: function(v){ djTerm = v; } }
});
/* Fonctionnement : rendu sans etat persistant — pas de variable d'ecran a
   proxifier. L'objet existe pour garder la meme forme que NG.dojo et
   NG.guidance, et pour accueillir un futur etat sans changer l'API. */
NG.help = {};
NG.guidance = {};
Object.defineProperties(NG.guidance, {
  pendingLesson: { enumerable: true, get: function(){ return pendingLesson; }, set: function(v){ pendingLesson = v; } },
  onboarding: { enumerable: true, get: function(){ return S.onboarding; }, set: function(v){ S.onboarding = v; } },
  track: { enumerable: true, get: function(){ return guidanceTrack; } },
  nextStep: { enumerable: true, get: function(){ return nextStep; } },
  openNextStep: { enumerable: true, get: function(){ return openNextStep; } },
  consumePendingLesson: { enumerable: true, get: function(){ return consumePendingLesson; } }
});
/* Registre vivant des globales historiques inter-fichiers (getters/setters :
   NG.S renvoie toujours l'objet S courant, meme apres re-assignation). */
function ngLive(obj, key, getFn, setFn){
  var d = { enumerable: true, get: getFn };
  if(setFn) d.set = setFn;
  Object.defineProperty(obj, key, d);
}
ngLive(NG, "S", function(){ return S; }, function(v){ S = v; });
ngLive(NG, "$", function(){ return $; });
ngLive(NG, "show", function(){ return show; });
ngLive(NG, "renderHub", function(){ return renderHub; });
ngLive(NG, "sndTap", function(){ return sndTap; });
ngLive(NG, "toast", function(){ return toast; });
ngLive(NG, "sheet", function(){ return sheet; });
ngLive(NG, "closeSheet", function(){ return closeSheet; });
ngLive(NG, "save", function(){ return save; });
ngLive(NG, "esc", function(){ return esc; });
ngLive(NG, "isGuest", function(){ return isGuest; });
ngLive(NG, "renderDojo", function(){ return renderDojo; });
ngLive(NG, "renderHelp", function(){ return renderHelp; });
