"use strict";
/* ================= PARCOURS ================= */
/* Vue d'accueil des trois parcours de leçons (DevOps, Outils SOC, Cloud).
   Les écrans de leçons eux-mêmes (devops / soc / cloudlessons) sont inchangés :
   une carte ouvre l'écran existant, et l'onglet Parcours reste actif tant qu'on
   est dans l'un des trois (mapping dans show(), js/core/nav.js). */
var PARCOURS_TOTAL = { devops: 48, soc: 72, cloudlessons: 36 };
var PARCOURS_META = [
  { view: "devops", name: "DevOps", desc: "Docker, Kubernetes, GitLab CI/CD et SecOps, en tapant les vraies commandes." },
  { view: "soc", name: "Outils SOC", desc: "Splunk, CrowdStrike Falcon, Sentinel, Threat Modeling, SentinelOne et Tenable." },
  { view: "cloudlessons", name: "Cloud", desc: "AWS, Terraform et SOC 2, pour construire et sécuriser le cloud." }
];
function parcoursDoneCount(key){
  var s = key === "devops" ? S.devops : (key === "soc" ? S.soc : S.cloud);
  if(!s || !s.done) return 0;
  return Object.keys(s.done).length;
}
function renderParcours(){
  var html = "<h1>Parcours</h1>";
  PARCOURS_META.forEach(function(p){
    var done = parcoursDoneCount(p.view), total = PARCOURS_TOTAL[p.view];
    var pct = total ? Math.round(100 * done / total) : 0;
    var fin = total > 0 && done >= total;
    html += '<button class="card parcours-card' + (fin ? " done" : "") + '" data-parcours="' + p.view + '">'
      + '<span class="pc-name">' + p.name + '</span>'
      + '<span class="pc-desc">' + p.desc + '</span>'
      + '<span class="pc-prog">' + done + ' / ' + total + ' leçons · ' + pct + ' %</span>'
      + '<span class="pc-foot">' + (fin ? "Terminé ✓" : (done > 0 ? "Continuer ›" : "Entrer ›")) + '</span></button>';
  });
  $("view-parcours").innerHTML = html;
  document.querySelectorAll("#view-parcours [data-parcours]").forEach(function(b){
    b.addEventListener("click", function(){ sndTap(); show(b.getAttribute("data-parcours")); });
  });
}
