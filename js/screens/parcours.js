"use strict";
/* ================= PARCOURS ================= */
/* Vue d'accueil des parcours : trois parcours de leçons (DevOps, Outils SOC,
   Cloud) et deux galeries de référence (Malwares, Explorateur de protocoles).
   Les écrans de leçons eux-mêmes (devops / soc / cloudlessons) sont inchangés :
   une carte ouvre l'écran existant, et l'onglet Parcours reste actif tant qu'on
   est dans l'un des trois (mapping dans show(), js/core/nav.js). Les galeries
   n'ont pas de progression : leur carte affiche une ligne fixe au lieu du
   compteur de leçons, et ne touche à aucune sauvegarde. La carte Explorateur
   ouvre le Pack sur son onglet « net » (packTab) : la vue Pack n'a pas d'onglet,
   la lampe reste donc sur Parcours. */
var PARCOURS_TOTAL = { devops: 48, soc: 72, cloudlessons: 36 };
var PARCOURS_META = [
  { view: "devops", name: "DevOps", desc: "Docker, Kubernetes, GitLab CI/CD et SecOps, en tapant les vraies commandes." },
  { view: "soc", name: "Outils SOC", desc: "Splunk, CrowdStrike Falcon, Sentinel, Threat Modeling, SentinelOne et Tenable." },
  { view: "cloudlessons", name: "Cloud", desc: "AWS, Terraform et SOC 2, pour construire et sécuriser le cloud." },
  { view: "malwares", name: "Malwares", desc: "Les 12 types de malwares en cartes visuelles — touche une carte pour sa fiche.", static: "12 types · Galerie de référence", foot: "Voir la galerie ›" },
  { view: "pack", packTab: "net", name: "Explorateur de protocoles", desc: "Les 44 protocoles animés, avec recherche et filtres par couche et par catégorie.", static: "44 protocoles · Schémas animés", foot: "Ouvrir ›" }
];
function parcoursDoneCount(key){
  var s = key === "devops" ? S.devops : (key === "soc" ? S.soc : S.cloud);
  if(!s || !s.done) return 0;
  return Object.keys(s.done).length;
}
function renderParcours(){
  var html = "<h1>Parcours</h1>";
  PARCOURS_META.forEach(function(p){
    var total = PARCOURS_TOTAL[p.view];
    var fin = false, prog = "", foot = p.foot || "Entrer ›";
    if(total){
      var done = parcoursDoneCount(p.view);
      var pct = Math.round(100 * done / total);
      fin = done >= total;
      prog = done + " / " + total + " leçons · " + pct + " %";
      foot = fin ? "Terminé ✓" : (done > 0 ? "Continuer ›" : "Entrer ›");
    } else {
      prog = p.static || "";
    }
    html += '<button class="card parcours-card' + (fin ? ' done' : '') + '" data-parcours="' + p.view + '"' + (p.packTab ? ' data-packtab="' + p.packTab + '"' : "") + '>'
      + '<span class="pc-name">' + p.name + '</span>'
      + '<span class="pc-desc">' + p.desc + '</span>'
      + '<span class="pc-prog">' + prog + '</span>'
      + '<span class="pc-foot">' + foot + '</span></button>';
  });
  $("view-parcours").innerHTML = html;
  document.querySelectorAll("#view-parcours [data-parcours]").forEach(function(b){
    b.addEventListener("click", function(){ sndTap(); var pt = b.getAttribute("data-packtab"); if(pt) packTab = pt; show(b.getAttribute("data-parcours")); });
  });
}
