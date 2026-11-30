/* Hand Signals Camp backend (M2 Girl Guides) - Apps Script web app (Execute as: Me, Access: Anyone).
   No Sheet: everything lives in Script Properties.
     names      names typed at sign-in (kept, served to the sign-in list)
     T:<name>   one per student: her running camp points for this round
     timer      {expirationMs, running, started}
     epoch      raised by Reset, so old phones start again at 0
     pin        teacher passcode (default below; change it on the board)
   Students write only their own T: key, so nobody queues on a lock (only a new name takes one). */
var VERSION = '2026-11-30a';
var P = PropertiesService.getScriptProperties();
var DEFAULT_PIN = 'camp2026';
function out(o){ return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function J(s, d){ try { return s ? JSON.parse(s) : d; } catch (e) { return d; } }
function nm_(n){ return String(n || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24); }
function timer_(all){ var t = J(all.timer, {expirationMs: 0, running: false, started: false});
  if (t.running && t.expirationMs && Date.now() > t.expirationMs) t.running = false; return t; }
function num_(v, max){ return Math.max(0, Math.min(max, Math.round(Number(v) || 0))); }

function doGet(e){
  var a = e && e.parameter && e.parameter.action, all = P.getProperties();
  if (a === 'names') return out({ok: true, v: VERSION, names: J(all.names, [])});
  var teams = [];
  for (var k in all) if (k.indexOf('T:') === 0) { var r = J(all[k], null); if (r) teams.push(r); }
  return out({ok: true, v: VERSION, teams: teams, timer: timer_(all), epoch: all.epoch || '1', now: Date.now()});
}

function doPost(e){
  var b = {}; try { b = JSON.parse(e.postData.contents); } catch (err) { return out({ok: false, error: 'bad json'}); }
  var a = b.action, all = P.getProperties(), ep = all.epoch || '1', t = timer_(all);
  if (a === 'register' || a === 'score') {
    var team = nm_(b.team); if (!team) return out({ok: false, error: 'no name'});
    var key = 'T:' + team.toLowerCase(), cur = J(all[key], null);
    if (a === 'register') {
      var names = J(all.names, []);
      var known = names.filter(function(n){ return n.toLowerCase() === team.toLowerCase(); })[0];
      if (known) team = known;
      else { var lock = LockService.getScriptLock(); try { lock.waitLock(10000); } catch (err2) { return out({ok: false, error: 'busy'}); }
        try { names = J(P.getProperty('names'), []);
          if (names.length >= 200) return out({ok: false, error: 'full'});
          if (!names.filter(function(n){ return n.toLowerCase() === team.toLowerCase(); }).length) { names.push(team);
            names.sort(function(x, y){ return x.toLowerCase() < y.toLowerCase() ? -1 : 1; }); P.setProperty('names', JSON.stringify(names)); }
        } finally { lock.releaseLock(); } }
      if (!cur) { cur = {team: team, score: 0, asked: 0, first: 0, accuracy: 0, bestStreak: 0, cases: 0, quiz: 0, speed: 0, whistle: 0};
        P.setProperty(key, JSON.stringify(cur)); }
      return out({ok: true, me: cur.team, epoch: ep, timer: t, now: Date.now(), saved: cur});
    }
    if (String(b.epoch) !== ep) return out({ok: true, stale: true, epoch: ep, timer: t, now: Date.now()});
    if (t.started && !t.running) return out({ok: true, closed: true, epoch: ep, timer: t, now: Date.now(), score: cur ? cur.score : 0});
    var asked = num_(b.asked, 5000), first = num_(b.first, 5000);
    var rec = {team: cur ? cur.team : team, score: num_(b.score, 20000), asked: asked, first: Math.min(first, asked),
      accuracy: asked ? Math.round(Math.min(first, asked) / asked * 100) : 0, bestStreak: num_(b.bestStreak, 999), cases: num_(b.cases, 999),
      quiz: num_(b.quiz, 20000), speed: num_(b.speed, 20000), whistle: num_(b.whistle, 20000)};
    P.setProperty(key, JSON.stringify(rec));
    return out({ok: true, epoch: ep, timer: t, now: Date.now(), score: rec.score});
  }
  /* teacher actions need the passcode */
  if (String(b.pin || '') !== (all.pin || DEFAULT_PIN)) return out({ok: false, error: 'pin'});
  if (a === 'check') return out({ok: true});
  if (a === 'start') { var m = Math.max(1, Math.min(60, Number(b.minutes) || 10));
    P.setProperty('timer', JSON.stringify({expirationMs: Date.now() + m * 60000, running: true, started: true})); return out({ok: true}); }
  if (a === 'stop') { t.running = false; t.started = true; P.setProperty('timer', JSON.stringify(t)); return out({ok: true}); }
  if (a === 'reset') { /* clears scores and the timer; keeps the name list and the passcode */
    var keep = {epoch: String(Number(ep) + 1)}; if (all.names) keep.names = all.names; if (all.pin) keep.pin = all.pin;
    P.setProperties(keep, true); return out({ok: true}); }
  if (a === 'delName') { var nn = J(all.names, []).filter(function(x){ return x.toLowerCase() !== nm_(b.name).toLowerCase(); });
    P.setProperty('names', JSON.stringify(nn)); P.deleteProperty('T:' + nm_(b.name).toLowerCase()); return out({ok: true, names: nn}); }
  if (a === 'setPin') { var np = String(b.newPin || '').trim(); if (np.length < 4) return out({ok: false, error: 'short'}); P.setProperty('pin', np); return out({ok: true}); }
  return out({ok: false, error: 'unknown action'});
}
