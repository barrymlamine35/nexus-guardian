"use strict";
/* ================= CHARGEMENT À LA DEMANDE (allègement 2026-11-29) =================
   Pourquoi : au démarrage, le jeu chargeait ~3,1 Mo de JS + données (109 scripts),
   dont ~2,5 Mo de leçons que la plupart des sessions n'ouvrent jamais. Ne restent
   chargés d'emblée que le cœur (~0,65 Mo) : les sections de leçons se chargent quand
   l'utilisateur ouvre l'onglet pour la première fois, puis restent en mémoire.

   Pourquoi pas des modules ES : tout le jeu est en scripts classiques <script defer>
   avec des globales partagées (S, $, renderX…) et aucun bundler. Un refactor en
   modules toucherait les 109 fichiers pour aucun gain visible. Le chargement différé
   se fait donc par injection dynamique de balises <script> classiques, avec
   async=false (elles s'exécutent dans l'ordre d'insertion, comme les defer du shell).

   Comment ça marche :
   - nav.js appelle toujours renderDojo() / renderDevOps() / renderSoc() /
     renderCloudLessons() / renderPack() / renderMalwares(). Tant que la section
     n'est pas chargée, ces noms désignent les BOUCHONS ci-dessous (marqués _lazyStub) : le bouchon affiche
     « Chargement… » dans la vue, charge les fichiers de la section, puis appelle le
     VRAI rendu — qui a remplacé le bouchon en se chargeant. Une section déjà chargée
     se rouvre instantanément (le bouchon n'existe plus, c'est le vrai rendu qui répond).
   - Si un chargement échoue (réseau coupé, fichier manquant), la vue affiche un
     message clair en français et un bouton « Réessayer » ; rien n'est marqué comme
     chargé, donc le prochain tap relance le chargement. Jamais d'écran vide.
   - Le fichier tout-en-un dist/index.html (relecture, généré par reassemble.py) ne
     contient PAS ce fichier : là-bas, les vrais rendus sont déjà en ligne, les
     bouchons n'existent pas et nav.js appelle directement les vrais rendus.

   Dépendances vérifiées avant la découpe (ne pas les casser) :
   - Les utilitaires partagés (DJ_REDUCED, djNormCmd, djCountUp, pkScoreCount,
     msTypeEl, msClearType, msScoreCount, msStaggerWhy) vivent dans js/core/ui.js :
     le cœur (missions, debriefs, Profil) ET les terminaux DevOps / SOC / Cloud
     s'en servent. Ils ne sont plus dans js/dojo/terminal.js.
   - Missions et Profil affichent la progression du Dojo sans le charger : les
     totaux (bouchons {length: N}) et les compteurs par préfixe d'id ci-dessous
     donnent exactement les mêmes chiffres que les données (vérifié par verify.py,
     contrôle 25). Quand le Dojo se charge, les vrais tableaux et les vraies
     fonctions de comptage remplacent les bouchons.
   - dojoScreen et packTab sont déclarés ici : l'accueil et le menu les règlent
     AVANT l'ouverture d'une section (ex. dojoScreen="lum" depuis une carte
     Missions) ; js/dojo/dojo.js conserve la valeur au lieu de revenir à "map".
   - La fin de Mission 1 propose des scénarios / cartes du Pack : m1SuiteHtml()
     n'exige plus SCENARIOS (il affiche les ids seuls tant que le Pack n'est pas
     chargé) et ses boutons passent par lazyOpenScenInPack() / lazyOpenCardInPack()
     ci-dessous, qui chargent le Pack d'abord si besoin. */

/* ---- État de navigation des sections différées (réglé par le cœur avant ouverture) ---- */
var dojoScreen = "map";
var packTab = "home";

/* ---- Totaux Dojo visibles sans charger les données (Missions, Profil) ----
   Bouchons {length: N} : missions.js / profil.js ne lisent que .length. Quand
   data/dojo/*.js se charge, chaque `var DOJO_X_LESSONS = [...]` réassigne le nom
   au vrai tableau. Totaux = annexe A de verify.py (51 fichiers de leçons + carte). */
var DOJO_LESSONS = { length: 10 };
var DOJO_LL_LESSONS = { length: 17 };
var DOJO_PWP_LESSONS = { length: 17 };
var DOJO_C101_LESSONS = { length: 27 };
var DOJO_ICS_LESSONS = { length: 29 };
var DOJO_WS_LESSONS = { length: 19 };
var DOJO_CE_LESSONS = { length: 12 };
var DOJO_IRE_LESSONS = { length: 15 };
var DOJO_PS_LESSONS = { length: 18 };
var DOJO_SS_LESSONS = { length: 16 };
var DOJO_SE_LESSONS = { length: 16 };
var DOJO_DSU_LESSONS = { length: 25 };
var DOJO_PE_LESSONS = { length: 12 };
var DOJO_IPL_LESSONS = { length: 24 };
var DOJO_AOS_LESSONS = { length: 20 };
var DOJO_FL_LESSONS = { length: 20 };
var DOJO_CI_LESSONS = { length: 10 };
var DOJO_PW_LESSONS = { length: 13 };
var DOJO_PT_LESSONS = { length: 9 };
var DOJO_QQ_LESSONS = { length: 9 };
var DOJO_DCS_LESSONS = { length: 9 };
var DOJO_XNU_LESSONS = { length: 12 };

/* ---- Compteurs Dojo sans les données : on compte les leçons terminées (S.dojo.done)
   par préfixe d'id — exactement ce que font les fonctions de js/dojo/dojo.js, qui
   remplacent celles-ci quand le Dojo se charge (mêmes chiffres, vérifié en smoke). ---- */
function dojoCountByPrefix(prefix){
  var n = 0, done = (typeof S !== "undefined" && S.dojo) ? S.dojo.done : {};
  for(var id in done){ if(done[id] && id.indexOf(prefix) === 0) n++; }
  return n;
}
function dojoDoneCount(){ return dojoCountByPrefix("SH-"); }
function dojoLLCount(){ return dojoCountByPrefix("LL-"); }
function dojoPWPCount(){ return dojoCountByPrefix("PWP-"); }
function dojoC101Count(){ return dojoCountByPrefix("C101-"); }
function dojoICSCount(){ return dojoCountByPrefix("ICS-"); }
function dojoWSCount(){ return dojoCountByPrefix("WS-"); }
function dojoCECount(){ return dojoCountByPrefix("CE-"); }
function dojoIRECount(){ return dojoCountByPrefix("IRE-"); }
function dojoPSCount(){ return dojoCountByPrefix("PS-"); }
function dojoSSCount(){ return dojoCountByPrefix("SS-"); }
function dojoSECount(){ return dojoCountByPrefix("SE-"); }
function dojoDSUCount(){ return dojoCountByPrefix("DSU-"); }
function dojoPECount(){ return dojoCountByPrefix("PE-"); }
function dojoIPLCount(){ return dojoCountByPrefix("IPL-"); }
function dojoAOSCount(){ return dojoCountByPrefix("AOS-"); }
function dojoFLCount(){ return dojoCountByPrefix("FL-"); }
function dojoCICount(){ return dojoCountByPrefix("CI-"); }
function dojoPWCount(){ return dojoCountByPrefix("PW-"); }
function dojoPTCount(){ return dojoCountByPrefix("PT-"); }
function dojoQQCount(){ return dojoCountByPrefix("QQ-"); }
function dojoDCSCount(){ return dojoCountByPrefix("DCS-"); }
function dojoXNUCount(){ return dojoCountByPrefix("XNU-"); }
/* Alias Pwndamentals / XNU : sous-ensembles par module (ids relevés dans les données).
   Les vraies fonctions (js/dojo/dojo.js) filtrent sur le champ mod ; mêmes ids ici. */
var DOJO_PW_WIN_IDS = ["PW-10", "PW-11", "PW-12", "PW-13"];
var DOJO_XNU_ARM_IDS = ["XNU-01", "XNU-02", "XNU-03", "XNU-04", "XNU-05"];
var DOJO_XNU_INTRO_IDS = ["XNU-01", "XNU-02", "XNU-03"];
function dojoCountByIds(ids){
  var n = 0, done = (typeof S !== "undefined" && S.dojo) ? S.dojo.done : {};
  ids.forEach(function(id){ if(done[id]) n++; });
  return n;
}
function dojoPWWinLessons(){ return DOJO_PW_WIN_IDS.slice(); }
function dojoPWWinCount(){ return dojoCountByIds(DOJO_PW_WIN_IDS); }
function dojoXNUArmLessons(){ return DOJO_XNU_ARM_IDS.slice(); }
function dojoXNUArmCount(){ return dojoCountByIds(DOJO_XNU_ARM_IDS); }
function dojoXNUIntroLessons(){ return DOJO_XNU_INTRO_IDS.slice(); }
function dojoXNUIntroCount(){ return dojoCountByIds(DOJO_XNU_INTRO_IDS); }

/* ---- Sections différées : fichiers dans l'ordre du shell d'origine ---- */
var LAZY_SECTIONS = {
  pack: { label: "Pack Security+", view: "pack", render: "renderPack", files: [
    "data/pack.js", "js/pack/pack.js", "data/protocols.js", "js/pack/protocols.js" ] },
  dojo: { label: "Dojo", view: "dojo", render: "renderDojo", files: [
    "js/dojo/dojo.js",
    "data/dojo/base.js", "data/dojo/ll.js", "data/dojo/pwp.js", "data/dojo/c101.js",
    "data/dojo/ics.js", "data/dojo/ws.js", "data/dojo/ce.js", "data/dojo/ire.js",
    "data/dojo/ps.js", "data/dojo/ss.js", "data/dojo/se.js", "data/dojo/dsu.js",
    "data/dojo/pe.js", "data/dojo/ipl.js", "data/dojo/aos.js", "data/dojo/fl.js",
    "data/dojo/ci.js", "data/dojo/pw.js", "data/dojo/pt.js", "data/dojo/qq.js",
    "data/dojo/dcs.js", "data/dojo/xnu.js", "data/dojo/fz.js", "data/dojo/aml.js",
    "data/dojo/ht.js", "data/dojo/at.js", "data/dojo/if.js", "data/dojo/lo.js",
    "data/dojo/hh.js", "data/dojo/dos.js", "data/dojo/lfr.js", "data/dojo/lun.js",
    "data/dojo/kec.js", "data/dojo/kp.js", "data/dojo/rii.js", "data/dojo/rt.js",
    "data/dojo/x86.js", "data/dojo/hn.js", "data/dojo/hu.js", "data/dojo/hy.js",
    "data/dojo/ka.js", "data/dojo/ptw.js", "data/dojo/thaw.js", "data/dojo/ttt.js",
    "data/dojo/ww.js", "data/dojo/ph.js", "data/dojo/im.js", "data/dojo/am.js",
    "data/dojo/dc.js", "data/dojo/dt.js", "data/dojo/ar.js", "data/dojo/carte.js",
    "js/dojo/terminal.js", "js/dojo/render.js" ] },
  devops: { label: "DevOps", view: "devops", render: "renderDevOps", files: [
    "data/devops/docker.js", "data/devops/k8s.js", "data/devops/gitlab.js",
    "data/devops/secops.js", "js/devops/devops.js", "js/devops/terminal.js" ] },
  soc: { label: "Outils SOC", view: "soc", render: "renderSoc", files: [
    "data/soc/splunk.js", "data/soc/falcon.js", "data/soc/sentinel.js",
    "data/soc/threat.js", "data/soc/sentinelone.js", "data/soc/tenable.js",
    "js/soc/soc.js", "js/soc/terminal.js" ] },
  cloud: { label: "Cloud", view: "cloudlessons", render: "renderCloudLessons", files: [
    "data/cloud/aws.js", "data/cloud/terraform.js", "data/cloud/soc2.js",
    "js/cloud/cloud.js", "js/cloud/terminal.js" ] },
  malwares: { label: "Malwares", view: "malwares", render: "renderMalwares", files: [
    "data/malwares.js", "js/screens/malwares.js" ] }
};
var lazyState = {}; /* section -> "loading" | "loaded" | "error" */
var lazyPromises = {};
/* Bouchons d'origine, à restaurer si un chargement échoue à moitié : un fichier
   moteur déjà exécuté a remplacé son bouchon, mais ses données manquent — sans
   restauration, nav.js appellerait le vrai rendu sur des données absentes. */
var lazyStubs = {};

/* Section vraiment utilisable ? (rendu réel + premières données présentes).
   Un bouchon DOJO_LESSONS = {length: N} n'est pas un tableau : Array.isArray
   distingue le bouchon des vraies données. */
function lazySectionReady(name){
  if(name === "dojo") return (typeof DOJO_LESSONS !== "undefined") && Array.isArray(DOJO_LESSONS) && (typeof renderDojo === "function") && !renderDojo._lazyStub;
  if(name === "devops") return (typeof DEVOPS_DOCKER !== "undefined") && Array.isArray(DEVOPS_DOCKER) && (typeof renderDevOps === "function") && !renderDevOps._lazyStub;
  if(name === "soc") return (typeof SOC_SPLUNK !== "undefined") && Array.isArray(SOC_SPLUNK) && (typeof renderSoc === "function") && !renderSoc._lazyStub;
  if(name === "cloud") return (typeof CLOUD_AWS !== "undefined") && Array.isArray(CLOUD_AWS) && (typeof renderCloudLessons === "function") && !renderCloudLessons._lazyStub;
  if(name === "pack") return (typeof SCENARIOS !== "undefined") && Array.isArray(SCENARIOS) && (typeof renderPack === "function") && !renderPack._lazyStub;
  if(name === "malwares") return (typeof MALWARES !== "undefined") && Array.isArray(MALWARES) && (typeof renderMalwares === "function") && !renderMalwares._lazyStub;
  return false;
}

function lazyLoadFile(src){
  return new Promise(function(resolve, reject){
    var s = document.createElement("script");
    s.src = src;
    s.async = false; /* exécution dans l'ordre d'insertion, comme les defer du shell */
    s.onload = function(){ resolve(src); };
    s.onerror = function(){ reject(new Error("chargement impossible : " + src)); };
    document.head.appendChild(s);
  });
}

function lazyLoadSection(name){
  var sec = LAZY_SECTIONS[name];
  if(!sec) return Promise.reject(new Error("section inconnue : " + name));
  if(lazyState[name] === "loaded" && lazySectionReady(name)) return Promise.resolve();
  if(lazyState[name] === "loading") return lazyPromises[name];
  /* Section déjà présente (fichier tout-en-un, ou rechargée autrement) : rien à faire. */
  if(lazySectionReady(name)){ lazyState[name] = "loaded"; return Promise.resolve(); }
  lazyState[name] = "loading";
  /* On attend que TOUS les fichiers aient abouti (ou échoué) avant de décider :
     un rejet au premier échec laisserait les fichiers suivants s'exécuter après
     coup — dont le moteur, qui remplacerait le bouchon alors que les données
     manquent. Ici, la restauration du bouchon (ci-dessous) ne peut plus être
     défaite par un script encore en attente. */
  var settled = Promise.all(sec.files.map(function(src){
    return lazyLoadFile(src).then(function(){ return { ok: true }; },
      function(err){ return { ok: false, err: err }; });
  }));
  var p = settled.then(function(results){
    var failed = null;
    for(var i = 0; i < results.length; i++){ if(!results[i].ok){ failed = results[i].err; break; } }
    if(failed) throw failed;
    if(!lazySectionReady(name)) throw new Error("section incomplète : " + name);
    lazyState[name] = "loaded";
  }).catch(function(err){
    lazyState[name] = "error";
    delete lazyPromises[name]; /* le prochain tap relance le chargement */
    if(lazyStubs[sec.render]) window[sec.render] = lazyStubs[sec.render];
    throw err;
  });
  lazyPromises[name] = p;
  return p;
}

function lazyShowSection(name){
  var sec = LAZY_SECTIONS[name];
  if(!sec) return;
  if(lazyState[name] === "loaded" && lazySectionReady(name)){ window[sec.render](); return; }
  if(lazyState[name] === "loading"){ return; } /* chargement déjà en cours : on attend */
  var root = document.getElementById("view-" + sec.view);
  if(root){
    root.innerHTML = '<div class="card"><h3>' + sec.label + '</h3>'
      + '<p>Chargement des leçons…</p>'
      + '<p class="sub">Première ouverture : le contenu se télécharge, une seule fois.</p></div>';
  }
  lazyLoadSection(name).then(function(){
    var fn = window[sec.render];
    if(typeof fn === "function" && !fn._lazyStub) fn();
  }).catch(function(){
    var r2 = document.getElementById("view-" + sec.view);
    if(r2){
      r2.innerHTML = '<div class="card"><h3>' + sec.label + '</h3>'
        + '<p>Le chargement a échoué — vérifie ta connexion puis réessaie.</p>'
        + '<p class="sub">Rien n\'est perdu : ta progression est conservée sur cet appareil.</p>'
        + '<button class="btn primary big" id="lazyRetry">Réessayer</button></div>';
      /* Point 5 (2026-12-01) : le bouton Réessayer est branché après
         injection — remplace le gestionnaire onclick show(...) en ligne. */
      var rb = document.getElementById("lazyRetry");
      if(rb) rb.addEventListener("click", function(){ show(sec.view); });
    }
    if(typeof toast === "function") toast("Chargement du " + sec.label + " impossible — réessaie.");
  });
}

/* ---- Bouchons : nav.js appelle ces noms ; le vrai rendu les remplace au chargement. ---- */
function renderDojo(){ lazyShowSection("dojo"); }
renderDojo._lazyStub = true;
lazyStubs.renderDojo = renderDojo;
function renderDevOps(){ lazyShowSection("devops"); }
renderDevOps._lazyStub = true;
lazyStubs.renderDevOps = renderDevOps;
function renderSoc(){ lazyShowSection("soc"); }
renderSoc._lazyStub = true;
lazyStubs.renderSoc = renderSoc;
function renderCloudLessons(){ lazyShowSection("cloud"); }
renderCloudLessons._lazyStub = true;
lazyStubs.renderCloudLessons = renderCloudLessons;
function renderPack(){ lazyShowSection("pack"); }
renderPack._lazyStub = true;
lazyStubs.renderPack = renderPack;
function renderMalwares(){ lazyShowSection("malwares"); }
renderMalwares._lazyStub = true;
lazyStubs.renderMalwares = renderMalwares;

/* ---- Ouvertures du Pack depuis la fin de Mission 1 (js/games/mission1.js) ----
   Charge le Pack d'abord si besoin, puis appelle la vraie fonction. */
function lazyOpenScenInPack(scenId){
  lazyLoadSection("pack").then(function(){ openScenInPack(scenId); })
    .catch(function(){ show("pack"); });
}
function lazyOpenCardInPack(cardId){
  lazyLoadSection("pack").then(function(){ openCardInPack(cardId); })
    .catch(function(){ show("pack"); });
}
