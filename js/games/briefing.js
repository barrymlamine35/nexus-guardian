"use strict";
/* ================= BRIEFING ================= */
var pendingGame = null;
function startBriefing(gameId){
  if(!demoCanPlayDistrict()){ demoLockSheet(GAMES[gameId].name); return; }
  pendingGame = gameId;
  var g = GAMES[gameId];
  var html = '<div class="ghead"><button class="quit" id="bfBack" aria-label="Retour">✕</button><div class="ttl">Briefing</div></div>';
  html += '<div class="card"><span class="tag '+g.domaine+'">'+g.domLabel+'</span> <span class="tag">'+g.lieu+'</span>'+(gameId==="tri" ? ' <span class="tag">Campagne — Épisode 1</span>' : '')
    + '<h3 style="margin-top:8px;font-size:19px">'+g.name+'</h3>'
    + '<div class="mentor" style="margin-top:10px"><div class="ava">MB</div><div><div class="who">Cdt. Meckuine Barry</div><div class="txt">« <span class="ms-tw typing" id="bfTw"></span> »</div></div></div></div>';
  if(gameId==="defense"){
    html += '<div class="card"><h3>Ton budget</h3><p>12 000 € · les équipements se posent avant l\'arrivée du trafic.</p></div>';
  }
  if(gameId==="tri"){
    html += '<div class="card"><h3>Console du SOC</h3><p>8 alertes · chrono : 3 minutes.</p></div>';
  }
  if(gameId==="phish"){
    html += '<div class="card"><h3>Boîte d\'Atlas Logistics</h3><p>6 e-mails à examiner.</p></div>';
  }
  if(gameId==="tri2"){
    html += '<div class="card"><h3>Console du SOC</h3><p>8 alertes · chrono : 3 minutes.</p></div>';
  }
  if(gameId==="phish2"){
    html += '<div class="card"><h3>Boîte de l\'Université</h3><p>6 e-mails à examiner.</p></div>';
  }
  if(gameId==="defense2"){
    html += '<div class="card"><h3>Ton budget</h3><p>12 000 € · les équipements se posent avant l\'arrivée du trafic.</p></div>';
  }
  if(gameId==="forensics"){
    html += '<div class="card"><h3>Le banc d\'analyse</h3><p>10 artefacts à classer · une frise à remettre en ordre · une question de préservation.</p></div>';
  }
  if(gameId==="banque"){
    html += '<div class="card"><h3>La table des virements</h3><p>8 opérations à classer · 3 décisions à trancher avec l\'équipe fraude.</p></div>';
  }
  if(gameId==="rouge"){
    html += '<div class="card"><h3>Les flux de la Tour Rouge</h3><p>8 flux à classer · une kill chain à remettre en ordre · une contre-mesure à choisir.</p></div>';
  }
  if(gameId==="dev"){
    html += '<div class="card"><h3>La revue de code</h3><p>8 extraits à examiner · 4 correctifs à choisir · un principe à retenir.</p></div>';
  }
  if(gameId==="conseil"){
    html += '<div class="card"><h3>La table du conseil</h3><p>5 décisions, des arbitrages, aucune bonne réponse facile.</p></div>';
  }
  if(gameId==="cloud"){
    html += '<div class="card"><h3>L\'audit cloud</h3><p>8 ressources à classer · 4 remédiations à choisir · un principe à retenir.</p></div>';
  }
  if(gameId==="tri3"){
    html += '<div class="card"><h3>Console du SOC</h3><p>8 alertes · chrono : 3 minutes.</p></div>';
  }
  if(gameId==="for3"){
    html += '<div class="card"><h3>Le banc d\'analyse</h3><p>10 artefacts à classer · une frise à remettre en ordre · une question de préservation.</p></div>';
  }
  if(gameId==="bq3"){
    html += '<div class="card"><h3>La table des virements</h3><p>8 opérations à classer · 3 décisions à trancher avec l\'équipe fraude.</p></div>';
  }
  if(gameId==="rg4"){
    html += '<div class="card"><h3>Les flux de la Tour Rouge</h3><p>8 flux à classer · une kill chain à remettre en ordre · une contre-mesure à choisir.</p></div>';
  }
  if(gameId==="cn4"){
    html += '<div class="card"><h3>La table du conseil</h3><p>5 décisions, des arbitrages, aucune bonne réponse facile.</p></div>';
  }
  if(gameId==="def4"){
    html += '<div class="card"><h3>Ton budget</h3><p>12 000 € · les équipements se posent avant l\'arrivée du trafic.</p></div>';
  }
  if(gameId==="dev5"){
    html += '<div class="card"><h3>La revue de code</h3><p>8 extraits à examiner · 4 correctifs à choisir · un principe à retenir.</p></div>';
  }
  if(gameId==="cl5"){
    html += '<div class="card"><h3>L\'audit cloud</h3><p>8 ressources à classer · 4 remédiations à choisir · un principe à retenir.</p></div>';
  }
  if(gameId==="ph5"){
    html += '<div class="card"><h3>Boîte de la Mairie</h3><p>6 e-mails à examiner.</p></div>';
  }
  html += '<button class="btn primary big" id="bfGo">Commencer la mission</button>';
  $("view-briefing").innerHTML = html;
  msTypeEl($("bfTw"), g.briefing);
  show("briefing");
  $("bfBack").addEventListener("click", function(){ msClearType(); show("missions"); });
  $("bfGo").addEventListener("click", function(){ sndTap(); launchGame(gameId); });
}
function launchGame(gameId){
  S.inProgress = null; save();
  if(gameId==="tri") startTri(null);
  if(gameId==="phish") startPhish(null);
  if(gameId==="defense") startDefense(null);
  if(gameId==="tri2") startTri(null, {gameId:"tri2", alertsFn:a2AlertsForVariant, variants:A2_TRI_VARIANTS});
  if(gameId==="phish2") startPhish(null, {gameId:"phish2", emailsFn:a2EmailsForVariant, variants:A2_PHISH_VARIANTS});
  if(gameId==="defense2") startDefense(null, {gameId:"defense2", wavesFn:a2WavesForVariant, variants:A2_DEF_VARIANTS, nodes:A2_NODES});
  if(gameId==="forensics") startForensics(null);
  if(gameId==="banque") startBanque(null);
  if(gameId==="rouge") startRouge(null);
  if(gameId==="dev") startDev(null);
  if(gameId==="conseil") startConseil(null);
  if(gameId==="cloud") startCloud(null);
  if(gameId==="tri3") startTri(null, {gameId:"tri3", alertsFn:a3AlertsForVariant, variants:A3_TRI_VARIANTS});
  if(gameId==="for3") startForensics(null, {gameId:"for3", items:A3_FORENSICS_ITEMS, timeline:A3_FORENSICS_TIMELINE, timelineWhy:A3_FORENSICS_TIMELINE_WHY, qcm:A3_FORENSICS_QCM});
  if(gameId==="bq3") startBanque(null, {gameId:"bq3", items:A3_BANQUE_ITEMS, decisions:A3_BANQUE_DECISIONS});
  if(gameId==="rg4") startRouge(null, {gameId:"rg4", items:A4_ROUGE_ITEMS, killchain:A4_ROUGE_KILLCHAIN, killchainWhy:A4_ROUGE_KILLCHAIN_WHY, qcm:A4_ROUGE_QCM});
  if(gameId==="cn4") startConseil(null, {gameId:"cn4", items:A4_CONSEIL_ITEMS});
  if(gameId==="def4") startDefense(null, {gameId:"def4", wavesFn:a4WavesForVariant, variants:A4_DEF_VARIANTS, nodes:A4_NODES});
  if(gameId==="dev5") startDev(null, {gameId:"dev5", items:A5_DEV_ITEMS, fixes:A5_DEV_FIXES, qcm:A5_DEV_QCM});
  if(gameId==="cl5") startCloud(null, {gameId:"cl5", items:A5_CLOUD_ITEMS, fixes:A5_CLOUD_FIXES, qcm:A5_CLOUD_QCM});
  if(gameId==="ph5") startPhish(null, {gameId:"ph5", emailsFn:a5EmailsForVariant, variants:A5_PHISH_VARIANTS});
}
function resumeGame(){
  if(!demoCanPlayDistrict()){ demoLockSheet("Partie en cours"); return; }
  var p = S.inProgress; if(!p) return;
  if(p.game==="tri") startTri(p);
  if(p.game==="phish") startPhish(p);
  if(p.game==="defense") startDefense(p);
  if(p.game==="tri2") startTri(p, {gameId:"tri2", alertsFn:a2AlertsForVariant, variants:A2_TRI_VARIANTS});
  if(p.game==="phish2") startPhish(p, {gameId:"phish2", emailsFn:a2EmailsForVariant, variants:A2_PHISH_VARIANTS});
  if(p.game==="defense2") startDefense(p, {gameId:"defense2", wavesFn:a2WavesForVariant, variants:A2_DEF_VARIANTS, nodes:A2_NODES});
  if(p.game==="forensics") startForensics(p);
  if(p.game==="banque") startBanque(p);
  if(p.game==="rouge") startRouge(p);
  if(p.game==="dev") startDev(p);
  if(p.game==="conseil") startConseil(p);
  if(p.game==="cloud") startCloud(p);
  if(p.game==="tri3") startTri(p, {gameId:"tri3", alertsFn:a3AlertsForVariant, variants:A3_TRI_VARIANTS});
  if(p.game==="for3") startForensics(p, {gameId:"for3", items:A3_FORENSICS_ITEMS, timeline:A3_FORENSICS_TIMELINE, timelineWhy:A3_FORENSICS_TIMELINE_WHY, qcm:A3_FORENSICS_QCM});
  if(p.game==="bq3") startBanque(p, {gameId:"bq3", items:A3_BANQUE_ITEMS, decisions:A3_BANQUE_DECISIONS});
  if(p.game==="rg4") startRouge(p, {gameId:"rg4", items:A4_ROUGE_ITEMS, killchain:A4_ROUGE_KILLCHAIN, killchainWhy:A4_ROUGE_KILLCHAIN_WHY, qcm:A4_ROUGE_QCM});
  if(p.game==="cn4") startConseil(p, {gameId:"cn4", items:A4_CONSEIL_ITEMS});
  if(p.game==="def4") startDefense(p, {gameId:"def4", wavesFn:a4WavesForVariant, variants:A4_DEF_VARIANTS, nodes:A4_NODES});
  if(p.game==="dev5") startDev(p, {gameId:"dev5", items:A5_DEV_ITEMS, fixes:A5_DEV_FIXES, qcm:A5_DEV_QCM});
  if(p.game==="cl5") startCloud(p, {gameId:"cl5", items:A5_CLOUD_ITEMS, fixes:A5_CLOUD_FIXES, qcm:A5_CLOUD_QCM});
  if(p.game==="ph5") startPhish(p, {gameId:"ph5", emailsFn:a5EmailsForVariant, variants:A5_PHISH_VARIANTS});
}
function quitGame(){
  msClearType();
  sheet('<h3>Quitter la mission ?</h3><p>Ta partie est sauvegardée : tu la retrouveras sur l\'accueil avec le bouton Reprendre.</p><div class="sbtns"><button class="btn primary big" id="qYes">Quitter</button><button class="btn big" onclick="closeSheet()">Continuer la partie</button></div>');
  $("qYes").addEventListener("click", function(){ closeSheet(); show("hub"); });
}