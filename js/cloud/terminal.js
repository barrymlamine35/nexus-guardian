"use strict";
/* ================= Cloud — terminal interactif =================
   Même mécanique que le terminal Outils SOC (js/soc/terminal.js) :
   l'utilisateur TAPE les vraies commandes (AWS CLI, Terraform, Prowler…),
   les sorties sont simulées à partir du transcript de la leçon. Les sorties
   ne sont jamais affichées à l'avance : valider les étapes débloque
   l'exercice. */
var clSteps = [], clIdx = 0, clCmd = "", clTermDone = false, clCur = null;
function clTermParse(L) {
  var lines = L.term.split("\n"), steps = [], cmd = "", out = [];
  lines.forEach(function(ln) {
    var m = ln.match(/^(?:\$|cloud@nexus:~\$)\s+(.*)$/);
    if (m) {
      if (cmd) {
        if (cmd.slice(-1) === "\\" && out.length === 0) { cmd = cmd.slice(0, -1) + m[1]; return; }
        steps.push({ cmd: cmd.trim(), out: out.slice() });
      }
      cmd = m[1]; out = [];
    } else if (cmd) out.push(ln);
  });
  if (cmd) steps.push({ cmd: cmd.trim(), out: out.slice() });
  return steps.slice(0, 3);
}
function clTermNew(L) {
  clCur = L; clSteps = clTermParse(L); clIdx = 0; clCmd = ""; clTermDone = false;
  var c = $("clTermIn"); if (c) { c.value = ""; c.disabled = false; c.focus(); }
  var b = $("clTermBtn"); if (b) b.disabled = false;
  var st = $("clTermStatus"); if (st) st.innerHTML = "Étape 1 sur " + clSteps.length + " — tape la commande ci-dessous, puis Entrée.";
  var h = $("clTermHist"); if (h) h.innerHTML = "";
  clTermRenderCmd();
}
function clTermRenderCmd() {
  var el = $("clTermCmd"); if (!el || clIdx >= clSteps.length) { if (el) el.innerHTML = ""; return; }
  el.innerHTML = esc(clSteps[clIdx].cmd) + ' <span style="color:var(--muted)">· ' + (clIdx + 1) + '/' + clSteps.length + '</span>';
}
function clTermSubmit() {
  var c = $("clTermIn"); if (!c || c.disabled || !clCur || clTermDone) return;
  var raw = c.value, typed = djNormCmd(raw);
  var h = $("clTermHist"); if (h) h.innerHTML += '<div class="itermline"><span style="color:var(--cy)">cloud@nexus:~$</span> ' + esc(raw) + '</div>';
  if (!typed) { clTermStatus('Tape une commande, puis Entrée.'); c.value = ""; return; }
  if (typed === "help") { clTermExecBuiltIn("help", h); c.value = ""; return; }
  if (typed === "clear") { if (h) h.innerHTML = ""; c.value = ""; return; }
  var step = clSteps[clIdx];
  var expected = step ? djNormCmd(step.cmd) : "";
  if (typed === expected) {
    if (h) h.innerHTML += clTermOutHtml(step.out);
    clIdx++;
    if (clIdx >= clSteps.length) {
      clTermDone = true;
      clTermStatus("Terminal validé — l'exercice est débloqué ci-dessous.");
      var b = $("clTermBtn"); if (b) b.disabled = true;
      if (c) c.disabled = true;
      var ex = $("clEx"); if (ex) ex.style.display = "block";
      if (typeof sndOk === "function") sndOk();
      toast("Bien vu — exercice débloqué");
    } else {
      clTermStatus("Étape " + (clIdx + 1) + " sur " + clSteps.length + " — tape la commande ci-dessous, puis Entrée.");
      clTermRenderCmd();
    }
  } else {
    var hint = clTermExec(typed);
    if (h) h.innerHTML += '<div class="itermline" style="color:var(--bad)">✕ ' + esc(hint) + '</div>';
    clTermStatus("Ce n'est pas la commande attendue — regarde bien l'étape ci-dessus. Tape « help » pour revoir les commandes.");
    if (typeof sndBad === "function") sndBad();
  }
  c.value = "";
  var box = $("clTermHist"); if (box) box.scrollTop = box.scrollHeight;
}
function clTermStatus(txt) { var st = $("clTermStatus"); if (st) st.innerHTML = esc(txt); }
function clTermOutHtml(out) {
  if (!out || !out.length) return '<div class="itermline" style="color:var(--mut)">(aucune sortie)</div>';
  return out.map(function(l) { return '<div class="itermline">' + esc(l) + '</div>'; }).join("");
}
function clTermHelpHtml() {
  var out = "<b>Commandes de cette leçon :</b><br>";
  clSteps.forEach(function(s, i) {
    out += (i + 1) + ". " + esc(s.cmd) + "<br>";
  });
  out += "<br><b>Et aussi :</b> help · clear · pwd · whoami · ls · cd · echo · history · man · cat";
  return out;
}
function clTermExecBuiltIn(cmd, h) {
  if (cmd === "help") {
    if (h) h.innerHTML += '<div class="itermline">' + clTermHelpHtml() + '</div>';
    return;
  }
  if (h) h.innerHTML += '<div class="itermline">' + esc(clTermExec(cmd)) + '</div>';
}
function clTermExec(cmd) {
  var toks = cmd.split(/\s+/).filter(Boolean), base = toks[0] || "";
  if (["pwd", "whoami", "ls", "cd", "echo", "history", "man", "cat"].indexOf(base) < 0) {
    var knownBase = clSteps.some(function(s) {
      return s.cmd.replace(/^[^ ]+\s+/, "").split(/\s+/)[0] === base || s.cmd.split(/\s+/)[0] === base;
    });
    if (knownBase) return "Sortie simulée : la version exacte de cette commande est affichée dans l'étape ci-dessus.";
    return "commande introuvable : " + base + " — tape « help » pour revoir les commandes de la leçon.";
  }
  if (base === "pwd") return "/home/cloud";
  if (base === "whoami") return "cloud";
  if (base === "history") return clSteps.map(function(s, i) { return (i + 1) + "  " + s.cmd; }).join("\n");
  if (base === "man") return "Usage : man <commande> — pas de manuel ici, les étapes sont affichées ci-dessus.";
  if (base === "echo") return toks.slice(1).join(" ");
  if (base === "cd") return "";
  if (base === "cat") {
    var f = toks[1] || "";
    var found = clSteps.map(function(s) { return s.cmd; }).join(" ").match(/[^\s]+\.(?:tf|tfvars|csv|log|txt|json|conf)/g);
    if (f && found && found.indexOf(f) >= 0) return "Fichier de la leçon : " + f + " — son contenu apparaît dans les étapes ci-dessus.";
    return "cat: " + (f || "fichier") + " : aucun fichier de ce nom ici.";
  }
  var files = [];
  clSteps.forEach(function(s) {
    (s.cmd.match(/[^\s]+\.(?:tf|tfvars|csv|log|txt|json|conf)/g) || []).forEach(function(f) { if (files.indexOf(f) < 0) files.push(f); });
    (s.out.join(" ").match(/[^\s]+\.(?:tf|tfvars|csv|log|txt|json|conf)/g) || []).forEach(function(f) { if (files.indexOf(f) < 0) files.push(f); });
  });
  return files.length ? files.join("  ") : "main.tf  rapport-prowler.txt";
}
function clTermEnter(e) { if (e && e.key === "Enter") { e.preventDefault(); clTermSubmit(); } }
