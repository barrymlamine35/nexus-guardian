"use strict";
/* ================= SYNCHRO CLOUD (FIRESTORE) =================
   Copie la sauvegarde locale (objet S, clé nexus-guardian-v1) dans
   Firestore, un document par utilisateur : saves/{uid}.
   Champs : data (JSON string de S), updatedAtMs (ms client, décide de la
   fusion), updatedAt (serverTimestamp), version (1).
   Règles :
   - le local est chargé immédiatement, le cloud est lu en arrière-plan,
     sans jamais bloquer l'entrée dans le jeu ;
   - fusion « dernier écrivain gagne » sur updatedAtMs (voir design.md) ;
   - écriture cloud différée (~5 s après le dernier save()), flush
     best-effort à la fermeture / au passage en arrière-plan ;
   - hors-ligne ou erreur cloud : on continue en local, silencieusement,
     et on réessaie au prochain save() / à la prochaine connexion ;
   - mode démo (guestMode) : local seulement, JAMAIS de cloud ;
   - l'objet S n'est jamais pollué : le timestamp local vit dans la clé
     séparée nexus-guardian-sync-meta.
   Le jeu ne plante jamais sur Firestore : chaque accès est gardé. */
var SYNC_META_KEY = "nexus-guardian-sync-meta";
var SYNC_DEBOUNCE_MS = 5000;
var syncMeta = { ts: 0, cloudTs: 0 };
var syncState = "off"; /* off | pending | ok | error */
var syncUser = null;
var syncTimer = null;
var syncSkipNextSave = false;
var syncCloudKnownFlag = false;
var syncCloudHasProgressFlag = false;
/* Verse les échecs de synchro dans le journal local (Profil) — lecture
   seule, aucun envoi réseau. */
function syncLogErr(msg){
  try{ if(typeof NGErrorLog !== "undefined" && NGErrorLog && NGErrorLog.log) NGErrorLog.log("firebase", msg); }catch(e){}
}
try{
  var _sm = JSON.parse(localStorage.getItem(SYNC_META_KEY) || "null");
  if(_sm && typeof _sm.ts === "number") syncMeta.ts = _sm.ts;
  if(_sm && typeof _sm.cloudTs === "number") syncMeta.cloudTs = _sm.cloudTs;
}catch(e){ syncMeta = { ts: 0, cloudTs: 0 }; }
function syncMetaWrite(){
  try{ localStorage.setItem(SYNC_META_KEY, JSON.stringify(syncMeta)); }catch(e){}
}
function syncAvailable(){
  try{
    return typeof firebase !== "undefined" && !!firebase.firestore &&
      !!firebase.apps && firebase.apps.length > 0;
  }catch(e){ return false; }
}
function syncCanWrite(){
  return !!syncUser && !guestMode && syncAvailable();
}
function syncCancelTimer(){
  if(syncTimer){ try{ clearTimeout(syncTimer); }catch(e){} syncTimer = null; }
}
function syncScheduleWrite(){
  if(!syncCanWrite()) return;
  if(!(syncMeta.ts > syncMeta.cloudTs)) return;
  syncCancelTimer();
  syncTimer = setTimeout(function(){ syncTimer = null; syncWriteNow(); }, SYNC_DEBOUNCE_MS);
}
function syncWriteNow(){
  syncCancelTimer();
  if(!syncCanWrite()) return Promise.resolve(false);
  if(!(syncMeta.ts > syncMeta.cloudTs)){
    if(syncState !== "ok"){ syncState = "ok"; syncRefreshStatusLine(); }
    return Promise.resolve(false);
  }
  var ts = syncMeta.ts, payload = null;
  try{ payload = JSON.stringify(S); }catch(e){ return Promise.resolve(false); }
  var db = null, stamp = null;
  try{
    db = firebase.firestore();
    stamp = firebase.firestore.FieldValue.serverTimestamp();
  }catch(e){ syncState = "error"; syncRefreshStatusLine(); syncLogErr("Synchro cloud : écriture impossible (Firestore indisponible)."); return Promise.resolve(false); }
  syncState = "pending"; syncRefreshStatusLine();
  var doc = { data: payload, updatedAtMs: ts, updatedAt: stamp, version: 1 };
  var p = null;
  try{ p = db.collection("saves").doc(syncUser.uid).set(doc); }catch(e){
    syncState = "error"; syncRefreshStatusLine(); syncLogErr("Synchro cloud : écriture impossible (envoi refusé)."); return Promise.resolve(false);
  }
  return Promise.resolve(p).then(function(){
    syncMeta.cloudTs = ts; syncMetaWrite();
    syncState = "ok"; syncRefreshStatusLine();
    if(syncMeta.ts > syncMeta.cloudTs) syncScheduleWrite();
    return true;
  }).catch(function(){
    syncState = "error"; syncRefreshStatusLine(); syncLogErr("Synchro cloud : écriture impossible (réseau ou droits)."); return false;
  });
}
/* Hook appelé depuis save() (js/core/state.js) après chaque écriture locale. */
function syncOnSave(){
  if(syncSkipNextSave){ syncSkipNextSave = false; return; }
  if(!syncCanWrite()) return;
  syncMeta.ts = Date.now();
  syncMetaWrite();
  if(syncState !== "pending"){ syncState = "pending"; syncRefreshStatusLine(); }
  syncScheduleWrite();
}
/* Fusion à la connexion — appelée depuis onAuthStateChanged (auth.js).
   Ne bloque jamais l'entrée dans le jeu : la lecture cloud est en
   arrière-plan, le local est déjà chargé. */
function syncOnAuth(user){
  syncCancelTimer();
  /* La garde de migration démo repart de zéro à chaque connexion : sans
     ça, les attentes s'accumuleraient d'une connexion à l'autre et la
     garde ne patienterait plus jamais. */
  try{ if(typeof demoMigResetWaits === "function") demoMigResetWaits(); }catch(e){}
  syncUser = user || null;
  if(!user){ syncState = "off"; syncRefreshStatusLine(); return Promise.resolve(false); }
  if(guestMode){ syncState = "off"; syncRefreshStatusLine(); return Promise.resolve(false); }
  if(!syncAvailable()){ syncState = "error"; syncRefreshStatusLine(); syncLogErr("Synchro cloud : Firestore indisponible à la connexion."); return Promise.resolve(false); }
  syncState = "pending"; syncRefreshStatusLine();
  var db = null;
  try{ db = firebase.firestore(); }catch(e){
    syncState = "error"; syncRefreshStatusLine(); syncLogErr("Synchro cloud : Firestore indisponible à la connexion."); return Promise.resolve(false);
  }
  var p = null;
  try{ p = db.collection("saves").doc(user.uid).get(); }catch(e){
    syncState = "error"; syncRefreshStatusLine(); syncLogErr("Synchro cloud : lecture impossible."); return Promise.resolve(false);
  }
  return Promise.resolve(p).then(function(doc){
    syncCloudKnownFlag = true;
    if(!doc || !doc.exists){
      syncCloudHasProgressFlag = false;
      /* Cloud vide : le local est la seule copie — on l'envoie. Sans méta,
         on date le contenu local de maintenant (premier sync). */
      if(syncMeta.ts === 0){ syncMeta.ts = Date.now(); syncMetaWrite(); }
      syncScheduleWrite();
      syncRefreshStatusLine();
      return false;
    }
    var d = null;
    try{ d = doc.data(); }catch(e){ d = null; }
    if(!d || typeof d.data !== "string" || typeof d.updatedAtMs !== "number"){
      syncState = "error"; syncRefreshStatusLine(); syncLogErr("Synchro cloud : sauvegarde cloud illisible."); return false;
    }
    var cloudTs = d.updatedAtMs;
    var localTs = syncMeta.ts || 0;
    var localHas = false;
    try{ localHas = hasRealProgress(S); }catch(e){ localHas = false; }
    var cloudHas = false;
    try{
      var probe = JSON.parse(d.data);
      cloudHas = validateSave(probe) && hasRealProgress(probe);
    }catch(e){ cloudHas = false; }
    syncCloudHasProgressFlag = cloudHas;
    /* Ancienne sauvegarde locale sans méta : sans date, on ne peut pas
       comparer — une vraie progression locale ne se jette jamais. */
    if(localTs === 0 && localHas){
      syncMeta.ts = Date.now(); syncMetaWrite();
      syncScheduleWrite();
      syncRefreshStatusLine();
      return false;
    }
    if(cloudTs > localTs){
      var obj = null;
      try{ obj = JSON.parse(d.data); }catch(e){ obj = null; }
      if(!validateSave(obj)){ syncState = "error"; syncRefreshStatusLine(); syncLogErr("Synchro cloud : sauvegarde cloud invalide."); return false; }
      var snd = S.sound;
      S = normalizeState(obj);
      S.sound = snd;
      syncMeta.ts = cloudTs; syncMeta.cloudTs = cloudTs; syncMetaWrite();
      syncSkipNextSave = true;
      try{ save(); }catch(e){}
      syncState = "ok"; syncRefreshStatusLine(); syncRefreshViews();
      return true;
    }
    if(localTs > cloudTs){
      syncScheduleWrite();
      syncRefreshStatusLine();
      return false;
    }
    syncMeta.cloudTs = cloudTs; syncMetaWrite();
    syncState = "ok"; syncRefreshStatusLine();
    return false;
  }).catch(function(){
    syncState = "error"; syncRefreshStatusLine(); syncLogErr("Synchro cloud : lecture impossible (réseau ou droits)."); return false;
  });
}
function syncCloudKnown(){ return syncCloudKnownFlag; }
function syncCloudHasProgress(){ return syncCloudHasProgressFlag; }
function syncHasPendingTimer(){ return !!syncTimer; }
function syncGetState(){ return syncState; }
function syncStatusText(){
  if(guestMode) return "Sauvegarde cloud : indisponible en démo.";
  if(!syncUser) return "Sauvegarde cloud : indisponible.";
  if(syncState === "ok") return "Sauvegarde cloud : à jour.";
  if(syncState === "pending") return "Sauvegarde cloud : en attente…";
  return "Sauvegarde cloud : indisponible.";
}
function syncRefreshStatusLine(){
  try{
    var el = $("syncStateLine");
    if(el) el.textContent = syncStatusText();
  }catch(e){}
}
function syncRefreshViews(){
  try{ renderTop(); }catch(e){}
  try{
    if(typeof curView !== "undefined" && curView === "hub" && typeof renderHub === "function") renderHub();
    else if(typeof curView !== "undefined" && curView === "menu" && typeof renderMenu === "function") renderMenu();
    else if(typeof curView !== "undefined" && curView === "profil" && typeof renderProfil === "function") renderProfil();
  }catch(e){}
}
/* Flush best-effort : fermeture de l'onglet / passage en arrière-plan. */
if(typeof document !== "undefined" && document.addEventListener){
  document.addEventListener("visibilitychange", function(){
    try{ if(document.hidden) syncWriteNow(); }catch(e){}
  });
}
if(typeof window !== "undefined" && window.addEventListener){
  window.addEventListener("pagehide", function(){ try{ syncWriteNow(); }catch(e){} });
  window.addEventListener("online", function(){
    try{ if(syncMeta.ts > syncMeta.cloudTs) syncScheduleWrite(); }catch(e){}
  });
}
