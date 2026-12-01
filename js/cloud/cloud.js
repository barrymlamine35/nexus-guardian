"use strict";
/* ================= Cloud — AWS, Terraform, SOC 2 & Prowler =================
   Même flux que Outils SOC (js/soc/soc.js) : carte → liste des leçons →
   leçon (briefing de Meckuine Barry + terminal tapé à la main qui débloque l'exercice
   + QCM / remise en ordre avec le pourquoi). +20 XP SOC et +10 crédits à
   100 %. Progression dans S.cloud. En démo, les leçons sont verrouillées.
   Nommage : `cloudlessons` partout (view, nav, fonctions) car `view-cloud`
   et `renderCloud()` appartiennent déjà à la mission « Ciel Cloud ». */
var clScreen = "map", clSection = "aws", clLessonId = null, clAnswer = null, clOrder = [], clOrderDone = false;
var clQcmOrders = {}; /* ordre mélangé des QCM, par leçon — vidé à l'ouverture / au rejeu */
function clData() {
  return {
    aws: CLOUD_AWS,
    terraform: CLOUD_TERRAFORM,
    soc2: CLOUD_SOC2
  };
}
function clDone(L) { return !!(S.cloud && S.cloud.done && S.cloud.done[L.id]); }
function clDoneCount(section) {
  var d = clData()[section] || [], n = 0;
  d.forEach(function(L) { if (clDone(L)) n++; });
  return n;
}
function renderCloudLessons() {
  clBindDelegation();
  var v = $("view-cloudlessons");
  if (!v) return;
  /* Guidage (chantier 2) : ouverture différée d'une leçon depuis l'accueil. */
  var _pl = (typeof consumePendingLesson === "function") ? consumePendingLesson() : null;
  if (_pl && _pl.track === "cloud" && _pl.id) {
    clSection = _pl.section; clLessonId = _pl.id; clAnswer = null;
    clOrder = []; clOrderDone = false; clScreen = "lesson";
  }
  var d = clData();
  if (clScreen === "map") {
    var tiles = CLOUD_SECTIONS.map(function(sec) {
      var list = d[sec.key] || [], done = clDoneCount(sec.key), total = list.length;
      return '<button class="djtile" data-cl-action="open-list" data-cl-key="' + sec.key + '"><span class="djic">' + sec.icon + '</span><b>' + esc(sec.name) + '</b><span class="djsub">' + done + ' / ' + total + ' leçons · terminal</span></button>';
    }).join("");
    v.innerHTML = '<div class="screen"><div class="secttl">Cloud <span style="color:var(--muted);font-size:12px">· AWS, Terraform, SOC 2 & Prowler</span></div>' +
      '<p class="sub">Le cloud d\'Amazon, l\'infrastructure as code et la conformité — tu les apprends en tapant les vraies commandes, comme un analyste.</p>' +
      '<div class="djgrid">' + tiles + '</div></div>';
  } else if (clScreen === "list") {
    var sec = CLOUD_SECTIONS.find(function(s) { return s.key === clSection; });
    var list = d[clSection] || [];
    var rows = list.map(function(L) {
      var done = clDone(L), best = (S.cloud && S.cloud.best && S.cloud.best[L.id]) || 0;
      var tag = done ? '<span class="pillok">Réussie' + (best ? ' · ' + best + '%' : '') + '</span>' : '';
      return '<div class="ljtile" data-cl-action="open-lesson" data-cl-id="' + L.id + '"><div class="ljmain"><b>' + esc(L.id) + ' — ' + esc(L.t) + '</b><span class="ljsub">terminal + exercice · +20 XP · +10 crédits</span></div>' + tag + '</div>';
    }).join("");
    v.innerHTML = '<div class="screen"><div class="secttl">' + sec.icon + ' ' + esc(sec.name) + '</div>' +
      '<p class="sub">' + (clSection === "aws" ? "Le cloud d'Amazon : régions, VPC, EC2, S3, IAM et journalisation." : clSection === "terraform" ? "Infrastructure as code : écrire, planifier et appliquer son infra." : "Conformité SOC 2 et scan Prowler : contrôles, preuves et remédiation.") + '</p>' +
      '<button class="btn ghost" data-cl-action="to-map">← Toutes les sections</button>' +
      '<div class="ljlist">' + rows + '</div></div>';
  } else if (clScreen === "lesson") {
    var L = clData()[clSection].find(function(x) { return x.id === clLessonId; });
    if (!L) { clScreen = "map"; renderCloudLessons(); return; }
    if (isGuest()) {
      clScreen = "map";
      renderCloudLessons();
      demoLockSheet("Cloud");
      return;
    }
    var reads = (L.read || []).map(function(p) { return '<p class="lessonread">' + esc(p) + '</p>'; }).join("");
    var exHtml = "";
    if (clAnswer === null) {
      if (L.ex.type === "qcm") {
        exHtml = '<div class="jq">' + esc(L.ex.q) + '</div><div class="jopts">' + qcmOrderFor(clQcmOrders, L.id, L.ex.opts.length).map(function(oi) { return '<button class="btn ghost" data-cl-action="answer-qcm" data-cl-idx="' + oi + '">' + esc(L.ex.opts[oi]) + '</button>'; }).join("") + '</div>';
      } else {
        exHtml = '<div class="jq">' + esc(L.ex.q) + '</div><div class="jopts" id="clOrderBox">' + clOrder.map(function(idx, i) { return '<button class="btn ghost" data-cl-action="order-move" data-cl-idx="' + i + '">' + (i + 1) + '. ' + esc(L.ex.items[idx]) + '</button>'; }).join("") + '</div>' +
          '<button class="btn" id="clValidate" data-cl-action="answer-order">Valider l\'ordre</button>';
      }
    } else {
      var pct = clAnswer;
      exHtml = '<div class="conseq">' + (pct >= 100 ? 'Bien vu — leçon validée. +20 XP SOC, +10 crédits.' : 'Pas encore ça — relis le briefing et réessaie.') + '<br><span style="color:var(--muted)">' + esc(L.why || "") + '</span></div>' +
        '<button class="btn ghost" data-cl-action="retry">Rejouer la leçon</button>';
    }
    var done = clDone(L);
    var doneTag = done ? '<span class="pillok">Réussie</span>' : '';
    v.innerHTML = '<div class="screen"><div class="secttl">' + esc(L.id) + ' — ' + esc(L.t) + ' ' + doneTag + '</div>' +
      '<button class="btn ghost" data-cl-action="to-list">← Leçons</button>' +
      reads +
      '<div class="iterm"><div class="itermhead"><b>Terminal Cloud</b><span style="color:var(--muted)">tape les commandes toi-même</span></div>' +
      '<div class="itermhist" id="clTermHist"></div>' +
      '<div class="istep"><span style="color:var(--mut)">À taper :</span> <code id="clTermCmd"></code></div>' +
      '<div class="itermin"><span style="color:var(--cy)">cloud@nexus:~$</span><input id="clTermIn" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ta commande…"><button class="btn sm" id="clTermBtn" data-cl-action="term-submit">Entrée</button></div>' +
      '<div class="itermstatus" id="clTermStatus"></div></div>' +
      '<div id="clEx" style="display:' + (done ? "block" : "none") + '">' + exHtml + '</div></div>';
    clTermNew(L);
    if (done) {
      clTermDone = true;
      var b = $("clTermBtn"); if (b) b.disabled = true;
      var c = $("clTermIn"); if (c) c.disabled = true;
      var st = $("clTermStatus"); if (st) st.innerHTML = "Terminal déjà validé — exercice ouvert.";
      clTermRenderCmd();
    }
  }
}
function clOpenList(key) { clSection = key; clScreen = "list"; renderCloudLessons(); }
function clOpenLesson(id) {
  delete clQcmOrders[id];
  var d = clData();
  for (var k in d) { var L = d[k].find(function(x) { return x.id === id; }); if (L) { clSection = k; break; } }
  clLessonId = id; clAnswer = null;
  var L2 = d[clSection].find(function(x) { return x.id === id; });
  if (L2 && L2.ex.type === "order") { clOrder = (L2.ex.disp || [0, 1, 2, 3]).slice(); clOrderDone = false; }
  clScreen = "lesson";
  renderCloudLessons();
}
function clRetry() {
  clAnswer = null;
  delete clQcmOrders[clLessonId];
  var L = clData()[clSection].find(function(x) { return x.id === clLessonId; });
  if (L && L.ex.type === "order") { clOrder = (L.ex.disp || [0, 1, 2, 3]).slice(); clOrderDone = false; }
  renderCloudLessons();
}
function clFinishLesson(L, pct) {
  if (!S.cloud) S.cloud = { done: {}, best: {} };
  if (pct >= 100) S.cloud.done[L.id] = true;
  var prev = S.cloud.best[L.id] || 0;
  if (pct > prev) S.cloud.best[L.id] = pct;
  if (pct >= 100) { S.xp.soc += 20; S.credits += 10; }
  save();
}
function clAnswerQcm(i) {
  var L = clData()[clSection].find(function(x) { return x.id === clLessonId; });
  var pct = (i === L.ex.ok) ? 100 : 0;
  clAnswer = pct;
  clFinishLesson(L, pct);
  if (pct >= 100) { if (typeof sndOk === "function") sndOk(); } else if (typeof sndBad === "function") sndBad();
  renderCloudLessons();
}
function clOrderMove(i) {
  if (clOrderDone) return;
  if (i > 0) { var t = clOrder[i - 1]; clOrder[i - 1] = clOrder[i]; clOrder[i] = t; }
  renderCloudLessons();
}
function clAnswerOrder() {
  var L = clData()[clSection].find(function(x) { return x.id === clLessonId; });
  var pct = clOrder.every(function(v, i) { return v === i; }) ? 100 : 0;
  clAnswer = pct;
  clOrderDone = true;
  clFinishLesson(L, pct);
  if (pct >= 100) { if (typeof sndOk === "function") sndOk(); } else if (typeof sndBad === "function") sndBad();
  renderCloudLessons();
}

/* ---- Point 5 (2026-12-01) : délégation d'événements sur #view-cloudlessons ----
   Miroir exact de js/soc/soc.js : les boutons portent data-cl-action
   (+ data-cl-key / data-cl-id / data-cl-idx), un seul écouteur click +
   un seul écouteur keydown (Entrée dans le terminal), branchés une fois
   au premier rendu — la vue est rendue dynamiquement, le conteneur
   #view-cloudlessons est stable (index.html). */
var clDelegated = false;
function clBindDelegation() {
  if (clDelegated) return;
  var v = $("view-cloudlessons");
  if (!v) return;
  clDelegated = true;
  v.addEventListener("click", function(e) {
    var t = (e.target && e.target.closest) ? e.target.closest("[data-cl-action]") : null;
    if (!t) return;
    var a = t.getAttribute("data-cl-action");
    if (a === "open-list") clOpenList(t.getAttribute("data-cl-key"));
    else if (a === "open-lesson") clOpenLesson(t.getAttribute("data-cl-id"));
    else if (a === "to-map") { clScreen = "map"; renderCloudLessons(); }
    else if (a === "to-list") { clScreen = "list"; renderCloudLessons(); }
    else if (a === "answer-qcm") clAnswerQcm(+t.getAttribute("data-cl-idx"));
    else if (a === "order-move") clOrderMove(+t.getAttribute("data-cl-idx"));
    else if (a === "answer-order") clAnswerOrder();
    else if (a === "retry") clRetry();
    else if (a === "term-submit") clTermSubmit();
  });
  v.addEventListener("keydown", function(e) {
    if (e.key === "Enter" && e.target && e.target.id === "clTermIn") { e.preventDefault(); clTermSubmit(); }
  });
}
