"use strict";
/* ================= RECOMPENSES ================= */
function unlockBadge(id){
  if(S.badges.indexOf(id)<0){ S.badges.push(id); }
}
function unlockDex(id){
  if(S.dex.indexOf(id)<0){ S.dex.push(id); return true; }
  return false;
}
function gradeLabel(score){
  if(score>=90) return "Excellent";
  if(score>=75) return "Solide";
  if(score>=60) return "Correct";
  if(score>=40) return "Fragile";
  return "À retravailler";
}
function finishMission(gameId, score, breakdown, whyHtml, extra, whyTitle){
  var g = GAMES[gameId];
  var first = S.plays[gameId]===0;
  var mult = first ? 1.5 : 1; /* rejouer rapporte plein pot : ce sont les paramètres qui changent (variantes) */
  var xp = Math.round(g.xpBase * (score/100) * mult);
  var credits = Math.round((20 + 40*(score/100)) * mult);
  var dailyBonus = 0;
  if(dailyGame()===gameId && !S.dailyDone){ S.dailyDone = true; dailyBonus = 30; }
  S.plays[gameId]++;
  if(score > S.best[gameId]) S.best[gameId] = score;
  S.xp[g.domaine] += xp;
  S.credits += credits + dailyBonus;
  S.inProgress = null;
  /* Couverture : objectifs rencontrés (distinct de l'XP et de la maîtrise) */
  var covBefore = S.coverage[gameId].length;
  (finishMission._covered||[]).forEach(function(o){ if(S.coverage[gameId].indexOf(o)<0) S.coverage[gameId].push(o); });
  var covNew = S.coverage[gameId].length - covBefore;
  var covTotal = gameId==="tri" ? ALERTS.length : gameId==="phish" ? EMAILS.length : gameId==="tri2" ? A2_ALERTS.length : gameId==="phish2" ? A2_EMAILS.length : gameId==="defense2" ? A2_WAVES.length : gameId==="forensics" ? FORENSICS_ITEMS.length : gameId==="banque" ? BANQUE_ITEMS.length : gameId==="rouge" ? ROUGE_ITEMS.length : gameId==="dev" ? DEV_ITEMS.length : gameId==="conseil" ? CONSEIL_ITEMS.length : gameId==="cloud" ? CLOUD_ITEMS.length : gameId==="tri3" ? A3_ALERTS.length : gameId==="for3" ? A3_FORENSICS_ITEMS.length : gameId==="bq3" ? A3_BANQUE_ITEMS.length : gameId==="rg4" ? A4_ROUGE_ITEMS.length : gameId==="cn4" ? A4_CONSEIL_ITEMS.length : gameId==="def4" ? A4_WAVES.length : gameId==="dev5" ? A5_DEV_ITEMS.length : gameId==="cl5" ? A5_CLOUD_ITEMS.length : gameId==="ph5" ? A5_EMAILS.length : WAVES.length;
  /* Maîtrise : réussir seul, sans indice, dans une situation nouvelle */
  var hintsUsed = finishMission._hintsUsed||0;
  var variant = (finishMission._variant===undefined ? 0 : finishMission._variant);
  var newSituation = S.seenVariants[gameId].indexOf(variant)<0;
  if(newSituation) S.seenVariants[gameId].push(variant);
  var masteryClean = score>=70 && hintsUsed===0;
  S.mastery[gameId].total++;
  if(masteryClean) S.mastery[gameId].clean++;
  /* Épreuve différée : programmée 7 jours après la première mission terminée */
  if(!S.delayedDue && !S.delayedDone) S.delayedDue = Date.now() + 7*24*3600*1000;
  if(extra) extra();
  if(gameId==="tri"){ S.campaign.trust.atlas = Math.max(10, Math.min(100, S.campaign.trust.atlas + (score>=70 ? 15 : score>=40 ? 5 : -5))); }
  if(["tri","phish","defense"].every(function(x){ return S.best[x]>0; })){
    if(unlockDex("gouv")) (finishMission._newDex = finishMission._newDex||[]).push("gouv");
  }
  /* Acte 2 terminé : les deux fiches de l'acte sont acquises — elles se
     débloquent normalement en mission (exfil au tri, supply au phishing),
     la fin de l'acte garantit simplement les deux. */
  if(["tri2","phish2","defense2"].every(function(x){ return S.best[x]>0; })){
    if(unlockDex("supply")) (finishMission._newDex = finishMission._newDex||[]).push("supply");
    if(unlockDex("exfil")) (finishMission._newDex = finishMission._newDex||[]).push("exfil");
  }
  /* Acte 3 terminé : « Menace interne » (fraude) et « Exfiltration
     lente » (tri) sont acquises — même garantie de fin d'acte. */
  if(["tri3","for3","bq3"].every(function(x){ return S.best[x]>0; })){
    if(unlockDex("insider")) (finishMission._newDex = finishMission._newDex||[]).push("insider");
    if(unlockDex("lowslow")) (finishMission._newDex = finishMission._newDex||[]).push("lowslow");
  }
  /* Acte 4 terminé : « Double extorsion » (chasse) et « Continuité
     d'activité » (direction) sont acquises — même garantie. */
  if(["rg4","cn4","def4"].every(function(x){ return S.best[x]>0; })){
    if(unlockDex("doublext")) (finishMission._newDex = finishMission._newDex||[]).push("doublext");
    if(unlockDex("continuite")) (finishMission._newDex = finishMission._newDex||[]).push("continuite");
  }
  /* Acte 5 terminé : « Certificat compromis » (phishing) et « Données
     personnelles » (cloud) sont acquises — même garantie. */
  if(["dev5","cl5","ph5"].every(function(x){ return S.best[x]>0; })){
    if(unlockDex("certif")) (finishMission._newDex = finishMission._newDex||[]).push("certif");
    if(unlockDex("perso")) (finishMission._newDex = finishMission._newDex||[]).push("perso");
  }
  save();
  var newDex = (finishMission._newDex||[]);
  var html = '<div class="ghead"><div class="ttl">Debrief — '+g.name+'</div></div>';
  html += '<div class="scorebig">'+score+'<small> / 100</small></div><div class="gradelbl">'+gradeLabel(score)+'</div>';
  html += '<div class="card"><h3>Barème</h3>';
  breakdown.forEach(function(b){
    html += '<div class="breakrow"><div class="bl"><span>'+b.label+'</span><span>'+b.got+' / '+b.max+'</span></div><div class="breakbar"><i style="width:'+Math.round(100*b.got/b.max)+'%"></i></div></div>';
  });
  html += '</div>';
  html += '<div class="reward djpop"><div class="rw"><div class="rv" style="color:var(--cyan)">+'+xp+' XP</div><div class="rl">'+g.domLabel+(first?' · 1re fois ×1,5':'')+'</div></div>'
    + '<div class="rw"><div class="rv" style="color:var(--orange)">+'+(credits+dailyBonus)+'</div><div class="rl">Crédits'+(dailyBonus?' · dont +30 mission du jour':'')+'</div></div></div>';
  html += '<div class="reward djpop"><div class="rw"><div class="rv">'+S.coverage[gameId].length+' / '+covTotal+'</div><div class="rl">Couverture'+(covNew?' · +'+covNew+' objectif'+(covNew>1?'s':''):'')+'</div></div>'
    + '<div class="rw"><div class="rv" style="color:'+(masteryClean?'var(--green)':'var(--orange)')+'">'+(masteryClean?'Validée':'Non validée')+'</div><div class="rl">Maîtrise</div></div></div>';
  html += '<p class="sub">'+(masteryClean
    ? (newSituation ? 'Réussite sans indice, dans une situation nouvelle : elle compte pour la maîtrise. Confirmation définitive à l\'épreuve différée.' : 'Réussite sans indice. Situation déjà rencontrée : elle entretient la maîtrise sans la prouver à nouveau.')
    : (hintsUsed>0 ? 'Tu as utilisé '+hintsUsed+' indice'+(hintsUsed>1?'s':'')+' : la mission avance et l\'histoire continue, mais une réussite aidée ne valide pas la maîtrise.' : 'Score sous les 70 : la mission avance, la maîtrise attendra une réussite plus nette, sans indice.'))+'</p>';
  if(finishMission._evalHtml) html += '<div class="card"><h3>Évaluation du raisonnement</h3>'+finishMission._evalHtml+'</div>';
  newDex.forEach(function(id){
    var d = DEXDATA.filter(function(x){return x.id===id;})[0];
    if(d){ if(DEX_JUST.indexOf(id)<0) DEX_JUST.push(id); html += '<div class="unlock gx-pop">Fiche Cyberdex débloquée : <b>'+d.name+'</b></div>'; }
  });
  html += '<div class="card"><h3>'+(whyTitle||'Le pourquoi, alerte par alerte')+'</h3>'+whyHtml+'</div>';
  if(gameId==="tri" || gameId==="forensics" || gameId==="tri2" || gameId==="phish2" || gameId==="defense2" || gameId==="banque" || gameId==="rouge" || gameId==="dev" || gameId==="conseil" || gameId==="cloud" || gameId==="tri3" || gameId==="for3" || gameId==="bq3" || gameId==="rg4" || gameId==="cn4" || gameId==="def4" || gameId==="dev5" || gameId==="cl5" || gameId==="ph5") html += '<div class="card"><div class="mentor"><div class="ava">MB</div><div><div class="who">Cdt. Meckuine Barry — Mentor</div><div class="txt">« <span class="ms-tw typing" id="dbTw"></span> »</div></div></div></div>';
  html += examBoxHtml(gameId);
  html += '<p class="sub">Lien Security+ : '+ (gameId==="defense" || gameId==="defense2" || gameId==="def4" ? "architecture et sécurité réseau — segmentation, DMZ, défense en profondeur." : gameId==="phish" || gameId==="phish2" || gameId==="ph5" ? "ingénierie sociale et sécurité des communications — phishing, BEC, SPF/DKIM/DMARC." : gameId==="forensics" || gameId==="for3" ? "réponse à incident et analyse forensique — ordre de volatilité, chaîne de possession, artefacts Windows (4624, 4625, 4688, 7045)." : gameId==="banque" || gameId==="bq3" ? "ingénierie sociale et fraude financière — BEC, comptes mules, vérification hors canal." : gameId==="rouge" || gameId==="rg4" ? "renseignement sur les menaces et réponse à incident — C2, beacon, kill chain." : gameId==="dev" || gameId==="dev5" ? "sécurité des applications — injection SQL, XSS, secrets en dur, défense en profondeur." : gameId==="conseil" || gameId==="cn4" ? "gouvernance et gestion des risques — notification réglementaire, rançon, communication de crise." : gameId==="cloud" || gameId==="cl5" ? "sécurité du cloud — responsabilité partagée, IAM, moindre privilège." : "opérations de sécurité et réponse à incident — tri, corrélation, escalade.") +'</p>';
  html += '<div class="row" style="gap:9px"><button class="btn" style="flex:1" id="dbHome">Retour</button><button class="btn primary" style="flex:1" id="dbReplay">Rejouer</button></div>';
  $("view-debrief").innerHTML = html;
  $("view-debrief").querySelectorAll(".reward .rv").forEach(function(el){ djCountUp(el); });
  msScoreCount($("view-debrief"));
  msStaggerWhy($("view-debrief"));
  msTypeEl($("dbTw"), gameId==="tri2" ? 'Trois alertes, un seul incident. C\'est ça, le métier : relier, pas compter. Le Collectionneur a eu douze minutes. La prochaine fois, il en aura zéro.' : gameId==="phish2" ? 'Un domaine avec une lettre de travers, et c\'est toute une thèse qui part. Les e-mails ne se jugent pas au ton, ils se jugent à l\'adresse.' : gameId==="defense2" ? 'Tu as protégé le portail sans fermer la porte aux étudiants. Une défense qui bloque le travail, c\'est l\'attaquant qui gagne autrement.' : gameId==="tri3" ? 'Pas un seul échec de connexion, et pourtant le compte est compromis. Un initié n\'a pas besoin de casser la porte : il a la clé. Ce qui a trahi Nicolas Fabre, c\'est la régularité — 400 Mo, trois nuits de suite, à la même heure.' : gameId==="for3" ? 'La frise est claire : 02:14, le compte sort de ses horaires, et tout le reste suit. Tu as les preuves, dans l\'ordre, et tu sais ce qu\'on préserve en premier — avec un initié, la preuve doit tenir devant la direction, pas seulement devant la console.' : gameId==="bq3" ? 'Huit opérations triées, trois décisions tranchées. Le 12 000 € est bloqué, la banque est prévenue, le compte mule est gelé. Retiens la règle : un virement parti ne revient presque jamais — et un libellé rassurant ne prouve rien.' : gameId==="rg4" ? 'La chaîne est complète : le document, la persistance, le beacon, le chiffrement. Tu as coupé le canal de commande — ÉCLIPSE devra revenir par une autre porte, et on la surveille.' : gameId==="cn4" ? 'Cinq décisions, et la direction tient sa ligne : pas de rançon, une notification dans les délais, et des faits vérifiés pour les passagers. Un responsable SOC, ça ne trie pas que des alertes — ça tient une position quand tout le monde veut payer pour que ça s\'arrête.' : gameId==="def4" ? 'Tu as protégé la billetterie sans fermer la porte aux passagers. Une défense qui bloque les vols, c\'est l\'attaquant qui gagne autrement.' : gameId==="dev5" ? 'Huit extraits relus, quatre correctifs posés. Le logiciel part en production avec des requêtes paramétrées et plus aucun secret dans le code. Relire, c\'est déjà protéger — et quand le code vient d\'un prestataire, relire, c\'est aussi vérifier qui l\'a signé.' : gameId==="cl5" ? 'L\'audit est bouclé : les stockages publics sont fermés, les droits réduits au minimum, les journaux allumés. Dans le cloud, on ne délègue pas sa responsabilité — on la partage. Et quand les données sont celles de 120 000 habitants, c\'est la ville qui répond.' : gameId==="ph5" ? 'Un domaine avec une lettre de travers, et c\'est tout un dossier d\'état civil qui part. Les e-mails ne se jugent pas au ton, ils se jugent à l\'adresse — et un maire qui demande le secret par e-mail, ça n\'existe pas.' : gameId==="forensics" ? 'La frise est claire : 03:12, le compte tombe, et tout le reste suit. Tu as les preuves, dans l\'ordre, et tu sais ce qu\'on préserve en premier — c\'est ça qui fait tenir un dossier.' : gameId==="banque" ? 'Huit opérations triées, trois décisions tranchées. Le 48 000 € est bloqué, la banque est prévenue : l\'argent ne bouge plus sans nous. Retiens la règle : un RIB ne change jamais sur un simple e-mail.' : gameId==="rouge" ? 'La chaîne est complète : le document, la persistance, le beacon, l\'exfiltration. Tu as coupé le canal de commande — ÉCLIPSE devra revenir par une autre porte, et on la surveille.' : gameId==="dev" ? 'Huit extraits relus, quatre correctifs posés. Le portail part en production avec des requêtes paramétrées et plus aucun secret dans le code. Relire, c\'est déjà protéger.' : gameId==="conseil" ? 'Cinq décisions, et la direction tient sa ligne : pas de rançon, une notification dans les délais, et des faits vérifiés pour les clients. La technique protège, la gouvernance décide.' : gameId==="cloud" ? 'L\'audit est bouclé : les stockages publics sont fermés, les droits réduits au minimum, les journaux allumés. Dans le cloud, on ne délègue pas sa responsabilité — on la partage.' : 'Bien joué pour Atlas. Mais écoute-moi bien : le même mode opératoire — mêmes heures, même patience — vient d\'être repéré ailleurs dans la ville. Une clinique, puis une mairie. On dirait qu\'ÉCLIPSE répète sa nuit, organisation après organisation. La suite se joue là-bas : Épisode 2, la Clinique Saint-Roch.');
  show("debrief");
  $("dbHome").addEventListener("click", function(){ show("hub"); });
  $("dbReplay").addEventListener("click", function(){ startBriefing(gameId); });
  if(score>=60) sndOk(); else sndBad();
}
function whyRow(ok, cls, title, why){
  var sym = cls==="ok" ? "✓" : cls==="mid" ? "!" : "✗";
  return '<div class="whyitem"><div class="wi2 '+cls+'">'+sym+'</div><div><b>'+title+'</b><span>'+why+'</span></div></div>';
}