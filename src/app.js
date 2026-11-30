(function () {
  'use strict';
  var HS = window.HS, S = HS.SIGNALS, W = HS.WHISTLE;
  var byId = {}; S.forEach(function (s) { byId[s.id] = s; });
  var view = document.getElementById('view');
  var player = document.getElementById('player');
  var toastEl = document.getElementById('toast');
  var REDUCED = false;
  try { REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var PAIRS = [['s1', 's2'], ['s1', 's7'], ['s3', 's4'], ['s6', 's8']];

  /* ---------- storage (safe) ---------- */
  var mem = {};
  function load(k, d) { try { var v = window.localStorage.getItem('hs_' + k); return v === null ? (k in mem ? mem[k] : d) : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : d; } }
  function save(k, v) { mem[k] = v; try { window.localStorage.setItem('hs_' + k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- helpers ---------- */
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(a, n, not) { return shuffle(a.filter(function (x) { return not.indexOf(x) < 0; })).slice(0, n); }
  var toastT = 0;
  function toast(msg) { toastEl.textContent = msg; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 2600); }

  /* ---------- figures ---------- */
  var frame = 0;
  function figSvg(id, f, arrows) { return HS.svg(id, f, { w: '100%', h: '100%', arrows: arrows }); }
  function fig(id, cls, arrows) {
    arrows = arrows !== false;
    return '<div class="fig ' + (cls || '') + '" data-fig="' + id + '" data-arrows="' + (arrows ? 1 : 0) + '" data-f="0" role="img" aria-label="A Girl Guide leader making a hand signal">' + figSvg(id, 0, arrows) + '</div>';
  }
  function paintFigs(f) {
    var els = document.querySelectorAll('.fig[data-fig]');
    for (var i = 0; i < els.length; i++) {
      var s = byId[els[i].getAttribute('data-fig')];
      if (!s || !s.moving) continue;
      els[i].setAttribute('data-f', f);
      els[i].innerHTML = figSvg(s.id, f, els[i].getAttribute('data-arrows') === '1');
    }
  }
  if (!REDUCED) setInterval(function () { frame = frame ? 0 : 1; paintFigs(frame); }, 700);
  document.addEventListener('click', function (e) {
    if (!REDUCED) return;
    var f = e.target.closest && e.target.closest('.fig[data-fig]');
    if (!f || f.closest('button')) return;
    var s = byId[f.getAttribute('data-fig')]; if (!s || !s.moving) return;
    var nf = f.getAttribute('data-f') === '1' ? 0 : 1; f.setAttribute('data-f', nf);
    f.innerHTML = figSvg(s.id, nf, f.getAttribute('data-arrows') === '1');
  });

  /* ---------- read-aloud: one shared <audio>, speechSynthesis fallback ---------- */
  var sp = { btn: null, mode: null, paused: false };
  function setBtn(state) {
    if (!sp.btn) return;
    sp.btn.innerHTML = state === 'play' ? '⏸ Pause' : state === 'paused' ? '▶ Resume' : '🔊 Listen';
    sp.btn.classList.toggle('on', state !== 'idle');
    sp.btn.setAttribute('aria-pressed', state === 'play' ? 'true' : 'false');
  }
  function stopSpeech() {
    try { player.pause(); player.removeAttribute('src'); } catch (e) {}
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    setBtn('idle'); sp.btn = null; sp.mode = null; sp.paused = false;
  }
  function pickVoice() {
    var vs = []; try { vs = window.speechSynthesis.getVoices() || []; } catch (e) {}
    var gb = vs.filter(function (v) { return /en[-_]GB/i.test(v.lang); });
    var fem = /female|sonia|libby|maisie|kate|serena|martha|hazel|susan|stephanie|fiona/i;
    return gb.filter(function (v) { return fem.test(v.name); })[0] || gb[0] || vs.filter(function (v) { return /^en/i.test(v.lang); })[0] || null;
  }
  function tts(text) {
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') { toast('Read-aloud is not available on this device.'); setBtn('idle'); sp.btn = null; return; }
    try {
      var u = new SpeechSynthesisUtterance(text); u.lang = 'en-GB'; u.rate = 0.9;
      var v = pickVoice(); if (v) u.voice = v;
      var mine = sp.btn;
      u.onend = u.onerror = function () { if (sp.btn === mine) { setBtn('idle'); sp.btn = null; sp.mode = null; } };
      window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
      sp.mode = 'tts'; sp.paused = false; setBtn('play');
    } catch (e) { toast('Read-aloud is not available on this device.'); setBtn('idle'); sp.btn = null; }
  }
  function listen(key, text, btn) {
    if (sp.btn === btn && sp.mode) {
      if (sp.paused) { sp.paused = false; setBtn('play'); if (sp.mode === 'clip') { var p = player.play(); if (p && p.catch) p.catch(function () {}); } else { try { window.speechSynthesis.resume(); } catch (e) {} } }
      else { sp.paused = true; setBtn('paused'); if (sp.mode === 'clip') player.pause(); else { try { window.speechSynthesis.pause(); } catch (e) {} } }
      return;
    }
    stopSpeech(); sp.btn = btn;
    var src = 'audio/app/' + key + '.mp3';
    sp.mode = 'clip'; setBtn('play'); player.src = src;
    var pr; try { pr = player.play(); } catch (e) { tts(text); return; }
    if (pr && pr.catch) pr.catch(function (err) { if (err && err.name === 'AbortError') return; if (sp.btn === btn && sp.mode === 'clip' && !sp.paused) tts(text); });
  }
  player.addEventListener('ended', function () { setBtn('idle'); sp.btn = null; sp.mode = null; });
  player.addEventListener('error', function () { if (sp.btn && sp.mode === 'clip' && player.getAttribute('src')) { var b = sp.btn; tts(b.getAttribute('data-text') || ''); } });
  try { if (window.speechSynthesis) window.speechSynthesis.getVoices(); } catch (e) {}
  function whistleSay(w) { return w.en + '. It means: ' + w.means; }

  /* ---------- whistle (Web Audio) ---------- */
  var actx = null, wnodes = [], wTimer = 0;
  window.__whistleNodes = 0;
  function stopWhistle() { clearTimeout(wTimer); wnodes.forEach(function (n) { try { n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} }); wnodes = []; var b = document.querySelectorAll('[data-wplay].on'); for (var i = 0; i < b.length; i++) b[i].classList.remove('on'); }
  function blast(t, dur) {
    var osc = actx.createOscillator(), lfo = actx.createOscillator(), lg = actx.createGain(), g = actx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(2800, t);
    lfo.type = 'sine'; lfo.frequency.setValueAtTime(7, t); lg.gain.setValueAtTime(40, t);
    lfo.connect(lg); lg.connect(osc.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.22, t + 0.02);
    g.gain.setValueAtTime(0.22, t + dur - 0.04); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(actx.destination);
    osc.start(t); lfo.start(t); osc.stop(t + dur + 0.02); lfo.stop(t + dur + 0.02);
    wnodes.push(osc, lfo); window.__whistleNodes += 4;
  }
  function playWhistle(w, lead, btn) {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { toast('This device cannot play the whistle sound.'); return 0; }
    try {
      if (!actx) actx = new AC();
      if (actx.state === 'suspended') actx.resume();
      stopWhistle();
      var t = actx.currentTime + 0.06, t0 = t;
      if (lead && w.id !== 'w1') { blast(t, 1.0); t += 1.0 + 0.6; }
      w.pattern.split(/\s+/).forEach(function (tok) { var d = tok.indexOf('—') >= 0 ? 1.0 : 0.2; blast(t, d); t += d + 0.18; });
      if (btn) { btn.classList.add('on'); wTimer = setTimeout(function () { btn.classList.remove('on'); }, (t - t0) * 1000); }
      return t - t0;
    } catch (e) { toast('This device cannot play the whistle sound.'); return 0; }
  }
  function patHTML(w, lead) {
    var h = '';
    if (lead && w.id !== 'w1') h += '<span class="pre" title="one long blast first"></span><small>then</small>';
    w.pattern.split(/\s+/).forEach(function (tok) { h += '<span class="' + (tok.indexOf('—') >= 0 ? 'l' : 's') + '"></span>'; });
    return '<div class="pat" aria-label="' + esc(w.en) + '">' + h + '</div>';
  }

  /* ---------- router ---------- */
  var timers = [];
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
  function every(fn, ms) { var t = setInterval(fn, ms); timers.push(t); return t; }
  function clearTimers() { timers.forEach(function (t) { clearTimeout(t); clearInterval(t); }); timers = []; }
  var current = 'home', onKey = null;
  var VIEWS = {};
  function go(name) {
    stopSpeech(); stopWhistle(); clearTimers(); onKey = null;
    current = name;
    var nb = document.querySelectorAll('.nav button');
    for (var i = 0; i < nb.length; i++) { if (nb[i].getAttribute('data-go') === name) nb[i].setAttribute('aria-current', 'page'); else nb[i].removeAttribute('aria-current'); }
    VIEWS[name]();
    window.scrollTo(0, 0);
  }
  function footer() { return '<p class="foot">Girl Guides M2 - Hand signals - T.Chris</p>'; }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-go]');
    if (b) go(b.getAttribute('data-go'));
  });
  document.addEventListener('keydown', function (e) { if (onKey && !e.metaKey && !e.ctrlKey && !e.altKey) onKey(e); });

  /* ---------- theme ---------- */
  (function () {
    var root = document.documentElement, t = load('theme', null);
    if (t === 'light' || t === 'dark') root.setAttribute('data-theme', t);
    document.getElementById('themeBtn').addEventListener('click', function () {
      var cur = root.getAttribute('data-theme');
      if (!cur) { var d = false; try { d = window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) {} cur = d ? 'dark' : 'light'; }
      var n = cur === 'dark' ? 'light' : 'dark'; root.setAttribute('data-theme', n); save('theme', n);
    });
  })();

  /* ---------- HOME ---------- */
  VIEWS.home = function () {
    var bq = load('best_quiz', null), bs = load('best_speed', null), seen = load('seen', []);
    function tile(go, ico, t, d, best) { return '<button class="tile" data-go="' + go + '"><span class="ico" aria-hidden="true">' + ico + '</span><span><b>' + t + '</b><small>' + d + '</small></span>' + (best ? '<span class="best">' + best + '</span>' : '') + '</button>'; }
    view.innerHTML =
      '<section class="hero pop"><div><span class="rule-tag">The golden rule</span>' +
      '<h1>Stop. Look. <em>Then move.</em></h1>' +
      '<p>At camp the leader does not shout. She uses her arms. When you see a signal, freeze, read it, and then move with your patrol.</p>' +
      '<div class="steps"><span>1 Stop</span><span>2 Look</span><span>3 Then move</span></div></div>' +
      fig('s1', '', false) + '</section>' +
      '<div class="row" style="margin-top:12px"><button class="btn gold" id="ruleBtn" data-text="The golden rule. Stop. Look. Then move." aria-pressed="false">🔊 Listen</button><span class="ctrl-lab">Hear the golden rule</span></div>' +
      '<div class="tiles">' +
      tile('learn', '📖', 'Learn', 'The 8 hand signals, one card each', seen.length ? seen.length + ' / 8 seen' : '') +
      tile('quiz', '🎯', 'Quiz', 'What is the leader telling you?', bq !== null ? 'Best ' + bq + ' / 100' : '') +
      tile('speed', '⚡', 'Speed round', '45 seconds. How many can you name?', bs !== null ? 'Best ' + bs : '') +
      tile('leader', '🙋‍♀️', 'Leader says', 'Big-screen game for the whole class', '') +
      tile('whistle', '📣', 'Whistle', 'Bonus: 5 whistle signals to hear', '') +
      '</div>' + footer();
    document.getElementById('ruleBtn').onclick = function () { listen('rule', 'The golden rule. Stop. Look. Then move.', this); };
  };

  /* ---------- LEARN ---------- */
  var learnI = 0;
  VIEWS.learn = function () {
    function draw() {
      stopSpeech();
      var s = S[learnI], seen = load('seen', []);
      if (seen.indexOf(s.id) < 0) { seen.push(s.id); save('seen', seen); }
      var dots = S.map(function (x, i) { return '<button data-dot="' + i + '" class="' + (i === learnI ? 'cur' : seen.indexOf(x.id) >= 0 ? 'seen' : '') + '" aria-label="Signal ' + x.n + (i === learnI ? ', showing now' : '') + '"><i></i></button>'; }).join('');
      view.innerHTML =
        '<h1 class="view-title">Learn the signals</h1><p class="lead">Watch the leader. Read how she does it and what it means.</p>' +
        '<article class="card learn pop"><div><div class="figwrap">' + fig(s.id) + '<span class="num" aria-hidden="true">' + s.n + '</span></div>' +
        (s.moving ? '<p class="tapnote">Tap the picture to see the second position.</p>' : '') + '</div>' +
        '<div><span class="kicker">Signal ' + s.n + ' of ' + S.length + (s.moving ? ' · moving signal' : ' · still signal') + '</span>' +
        '<h2>' + esc(s.en) + '</h2><p class="th" lang="th">' + esc(s.th) + '</p>' +
        '<div class="fact"><span class="kicker">How</span><p>' + esc(s.how) + '</p></div>' +
        '<div class="fact means"><span class="kicker">Means</span><p>' + esc(s.means) + '</p></div>' +
        '<div class="note"><span class="tag rem">Remember</span><p>' + esc(s.memory) + '</p></div>' +
        '<div class="note"><span class="tag watch">Watch out</span><p>' + esc(s.mistake) + '</p></div>' +
        '<div class="row" style="margin-top:8px"><button class="btn gold" id="listenBtn" data-text="' + esc(s.say) + '" aria-pressed="false">🔊 Listen</button></div>' +
        '</div></article>' +
        '<div class="dots">' + dots + '</div>' +
        '<div class="pn"><button class="btn" id="prevBtn"' + (learnI === 0 ? ' disabled' : '') + '>← Back</button><span class="count">' + (learnI + 1) + ' / ' + S.length + '</span>' +
        (learnI === S.length - 1 ? '<button class="btn primary" data-go="quiz">Try the quiz →</button>' : '<button class="btn primary" id="nextBtn">Next →</button>') + '</div>' + footer();
      paintFigs(frame);
      document.getElementById('listenBtn').onclick = function () { listen(s.id, s.say, this); };
      var p = document.getElementById('prevBtn'), n = document.getElementById('nextBtn');
      p.onclick = function () { if (learnI > 0) { learnI--; draw(); } };
      if (n) n.onclick = function () { learnI++; draw(); };
      var d = view.querySelectorAll('[data-dot]');
      for (var i = 0; i < d.length; i++) d[i].onclick = function () { learnI = +this.getAttribute('data-dot'); draw(); };
    }
    onKey = function (e) { if (e.key === 'ArrowRight' && learnI < S.length - 1) { learnI++; draw(); } else if (e.key === 'ArrowLeft' && learnI > 0) { learnI--; draw(); } };
    draw();
  };

  /* ---------- QUIZ ---------- */
  function buildRound() {
    var ids = shuffle(S.map(function (s) { return s.id; })), qs = [], i;
    for (i = 0; i < 4; i++) (function (s) {
      var others = pick(S, 3, [s]);
      qs.push({ type: 'A', tag: '', prompt: 'What is the leader telling you?', stem: '<div class="qstem">' + fig(s.id) + '</div>',
        opts: shuffle([{ h: esc(s.means), ok: true }].concat(others.map(function (o) { return { h: esc(o.means), ok: false }; }))),
        hint: s.memory, explain: '<b>' + esc(s.en) + '</b>' + esc(s.means) });
    })(byId[ids[i]]);
    for (i = 4; i < 7; i++) (function (s) {
      var others = pick(S, 3, [s]);
      qs.push({ type: 'B', tag: '', prompt: 'Which signal is “' + esc(s.en) + '”?', stem: '', figs: true,
        opts: shuffle([{ h: fig(s.id), ok: true, label: 'Picture' }].concat(others.map(function (o) { return { h: fig(o.id), ok: false, label: 'Picture' }; }))),
        hint: s.memory, explain: '<b>' + esc(s.en) + '</b>' + esc(s.means) });
    })(byId[ids[i]]);
    shuffle(PAIRS).slice(0, 3).forEach(function (p) {
      var pr = shuffle(p), a = byId[pr[0]], b = byId[pr[1]];
      qs.push({ type: 'C', tag: 'Tricky pair', prompt: 'Which is different? Look closely, then choose the true sentence.',
        stem: '<div class="qstem"><div class="pair"><div><span class="lab">A</span>' + fig(a.id) + '</div><div><span class="lab">B</span>' + fig(b.id) + '</div></div></div>',
        opts: shuffle([
          { h: 'A is “' + esc(a.en) + '”. B is “' + esc(b.en) + '”.', ok: true },
          { h: 'A is “' + esc(b.en) + '”. B is “' + esc(a.en) + '”.', ok: false },
          { h: 'A and B are both “' + esc(a.en) + '”.', ok: false },
          { h: 'A and B are both “' + esc(b.en) + '”.', ok: false }]),
        hint: a.memory + ' ' + b.memory,
        explain: '<b>A: ' + esc(a.en) + '</b>' + esc(a.means) + '<b style="margin-top:6px">B: ' + esc(b.en) + '</b>' + esc(b.means) });
    });
    return shuffle(qs);
  }
  function starsHTML(pct) { var n = pct >= 100 ? 3 : pct >= 75 ? 2 : pct >= 50 ? 1 : 0, h = ''; for (var i = 0; i < 3; i++) h += '<span class="' + (i < n ? '' : 'off') + '">⭐</span>'; return '<div class="stars" aria-label="' + n + ' out of 3 stars">' + h + '</div>'; }
  VIEWS.quiz = function () {
    var qs, qi, score, firstTry, tries, done;
    function intro() {
      var best = load('best_quiz', null);
      view.innerHTML = '<h1 class="view-title">Quiz</h1><p class="lead">What is the leader telling you?</p>' +
        '<div class="card pop"><p><b>10 questions.</b> Right first time = 10 points. If you miss, you get a hint and one more try for 5 points.</p>' +
        '<p style="margin-top:8px">Stars: ⭐ 50 points · ⭐⭐ 75 points · ⭐⭐⭐ 100 points.</p>' +
        (best !== null ? '<p style="margin-top:8px" class="pill" id="bestPill">Your best: ' + best + ' / 100</p>' : '') +
        '<div class="row" style="margin-top:14px"><button class="btn primary big" id="startQuiz">Start the quiz</button><button class="btn" data-go="learn">Learn first</button></div></div>' + footer();
      document.getElementById('startQuiz').onclick = start;
    }
    function start() { qs = buildRound(); qi = 0; score = 0; firstTry = 0; show(); }
    function show() {
      var q = qs[qi]; tries = 0; done = false;
      view.innerHTML =
        '<div class="qhead"><span class="pill" id="qcount">Question ' + (qi + 1) + ' / ' + qs.length + '</span><div class="bar"><i style="width:' + (qi / qs.length * 100) + '%"></i></div><span class="pill" id="qscore">' + score + ' pts</span></div>' +
        '<div class="card pop" id="qcard" data-type="' + q.type + '">' + (q.tag ? '<span class="qtag">' + q.tag + '</span>' : '') +
        '<h2 class="qprompt">' + q.prompt + '</h2>' +
        '<div class="qgrid' + (q.stem ? ' split' : '') + '">' + q.stem +
        '<div><div class="opts' + (q.figs ? ' figs' : '') + '">' + q.opts.map(function (o, i) { return '<button class="opt" data-i="' + i + '"' + (o.ok ? ' data-ok="1"' : '') + (o.label ? ' aria-label="' + o.label + ' ' + (i + 1) + '"' : '') + '>' + o.h + '</button>'; }).join('') + '</div>' +
        '<div id="fb" aria-live="polite"></div></div></div></div>' + footer();
      paintFigs(frame);
      var bs = view.querySelectorAll('.opt');
      for (var i = 0; i < bs.length; i++) bs[i].onclick = answer;
    }
    function answer() {
      if (done || this.disabled) return;
      var q = qs[qi], ok = q.opts[+this.getAttribute('data-i')].ok, fb = document.getElementById('fb');
      if (ok) {
        var pts = tries === 0 ? 10 : 5; score += pts; if (tries === 0) firstTry++; Net.add('quiz', pts, tries === 0);
        finish('<div class="fb good"><b>' + (tries === 0 ? 'Yes! +10 points' : 'Got it. +5 points') + '</b>' + q.explain + '</div>');
      } else if (tries === 0) {
        tries = 1; this.classList.add('wrong'); this.disabled = true;
        fb.innerHTML = '<div class="fb hint"><b>Not this one. Here is a hint:</b>' + esc(q.hint) + '<br>Try once more for 5 points.</div>';
      } else {
        this.classList.add('wrong'); Net.add('quiz', 0, false);
        finish('<div class="fb bad"><b>Not quite. Look at the green answer.</b>' + q.explain + '</div>');
      }
    }
    function finish(html) {
      done = true;
      var bs = view.querySelectorAll('.opt');
      for (var i = 0; i < bs.length; i++) { if (bs[i].getAttribute('data-ok')) bs[i].classList.add('right'); bs[i].disabled = true; }
      document.getElementById('qscore').textContent = score + ' pts';
      document.getElementById('fb').innerHTML = html + '<div class="row" style="margin-top:12px"><button class="btn primary" id="qnext">' + (qi === qs.length - 1 ? 'See my score' : 'Next question →') + '</button></div>';
      var n = document.getElementById('qnext'); n.onclick = function () { qi++; if (qi >= qs.length) results(); else { show(); window.scrollTo(0, 0); } };
      try { n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' }); } catch (e) {}
    }
    function results() {
      var max = qs.length * 10, pct = score / max * 100, best = load('best_quiz', null), isBest = best === null || score > best;
      if (isBest) save('best_quiz', score); Net.round();
      var msg = pct >= 100 ? 'Perfect! You read every signal.' : pct >= 75 ? 'Great work. Your patrol can trust you.' : pct >= 50 ? 'Good start. One more round?' : 'Keep going. Look at the cards again, then try once more.';
      view.innerHTML = '<div class="card pop center" style="text-align:center" id="results">' + starsHTML(pct) +
        '<div class="bigscore" id="finalScore">' + score + '<span style="font-size:28px"> / ' + max + '</span></div>' +
        '<p style="font-weight:800;font-size:19px;margin-top:6px">' + msg + '</p>' +
        '<p class="lead" style="margin-top:6px">Right first time: ' + firstTry + ' of ' + qs.length + '. ' + (isBest ? 'New best score!' : 'Your best: ' + best + ' / ' + max + '.') + '</p>' +
        '<div class="row center"><button class="btn primary big" id="again">Play again</button><button class="btn" data-go="learn">Back to the cards</button><button class="btn" data-go="speed">Speed round</button></div></div>' + footer();
      document.getElementById('again').onclick = start;
    }
    intro();
  };

  /* ---------- SPEED ---------- */
  VIEWS.speed = function () {
    var SECS = window.__speedSecs || 45, score, streak, bestStreak, wrong, endAt, cur, lock, last;
    function intro() {
      var best = load('best_speed', null);
      view.innerHTML = '<h1 class="view-title">Speed round</h1><p class="lead">A signal appears. Tap its name as fast as you can.</p>' +
        '<div class="card pop"><p><b>' + SECS + ' seconds.</b> One point for every right answer. Keep your streak alive!</p>' +
        (best !== null ? '<p style="margin-top:8px" class="pill">Your best: ' + best + '</p>' : '') +
        '<div class="row" style="margin-top:14px"><button class="btn primary big" id="startSpeed">Ready, steady, go!</button></div></div>' + footer();
      document.getElementById('startSpeed').onclick = start;
    }
    function start() {
      score = 0; streak = 0; bestStreak = 0; wrong = 0; last = null; lock = false;
      view.innerHTML = '<div class="speed"><div class="qhead"><span class="pill" id="spTime">' + SECS + ' s</span><div class="bar timer"><i id="spBar" style="width:100%"></i></div><span class="pill" id="spScore">0</span><span class="pill streak" id="spStreak">🔥 0</span></div>' +
        '<div class="card"><div class="inner"><div id="spFig"></div><div class="opts" id="spOpts"></div></div></div></div>' + footer();
      endAt = Date.now() + SECS * 1000;
      every(tick, 100); next();
    }
    function tick() {
      var left = Math.max(0, endAt - Date.now());
      var t = document.getElementById('spTime'); if (!t) return;
      t.textContent = Math.ceil(left / 1000) + ' s';
      document.getElementById('spBar').style.width = (left / (SECS * 10)) + '%';
      if (left <= 0) end();
    }
    function next() {
      lock = false;
      var pool = S.filter(function (s) { return s !== last; }); cur = pool[Math.floor(Math.random() * pool.length)]; last = cur;
      var opts = shuffle([cur].concat(pick(S, 3, [cur])));
      document.getElementById('spFig').innerHTML = fig(cur.id);
      paintFigs(frame);
      var box = document.getElementById('spOpts');
      box.innerHTML = opts.map(function (o) { return '<button class="opt" data-id="' + o.id + '">' + esc(o.en) + '</button>'; }).join('');
      var bs = box.querySelectorAll('.opt'); for (var i = 0; i < bs.length; i++) bs[i].onclick = tap;
    }
    function tap() {
      if (lock) return; lock = true;
      var ok = this.getAttribute('data-id') === cur.id;
      Net.add('speed', ok ? 5 : 0, ok);
      if (ok) { score++; streak++; if (streak > bestStreak) bestStreak = streak; this.classList.add('right'); }
      else { wrong++; streak = 0; this.classList.add('wrong'); var r = view.querySelector('.opt[data-id="' + cur.id + '"]'); if (r) r.classList.add('right'); }
      document.getElementById('spScore').textContent = score;
      document.getElementById('spStreak').textContent = '🔥 ' + streak;
      later(function () { if (document.getElementById('spOpts')) next(); }, ok ? 220 : 800);
    }
    function end() {
      clearTimers();
      var best = load('best_speed', null), isBest = best === null || score > best; if (isBest) save('best_speed', score); Net.round();
      view.innerHTML = '<div class="card pop" style="text-align:center" id="speedEnd"><span class="kicker">Time is up</span>' +
        '<div class="bigscore" id="speedScore">' + score + '</div><p style="font-weight:800;font-size:19px">signals named in ' + SECS + ' seconds</p>' +
        '<p class="lead" style="margin-top:6px">Longest streak: ' + bestStreak + ' · Misses: ' + wrong + '. ' + (isBest ? 'New best score!' : 'Your best: ' + best + '.') + '</p>' +
        '<div class="row center"><button class="btn primary big" id="again">Go again</button><button class="btn" data-go="quiz">Quiz</button></div></div>' + footer();
      document.getElementById('again').onclick = start;
    }
    intro();
  };

  /* ---------- LEADER SAYS ---------- */
  var L = { secs: 5, auto: false, shown: false };
  VIEWS.leader = function () {
    var bag = [], cur = null, revealed = false, t0 = 0, raf = 0, round = 0;
    view.innerHTML = '<div class="leader" id="leaderWrap"><h1 class="view-title">Leader says</h1><p class="lead">For the whole class. The signal appears with no name. Everyone does it or responds. Then the name appears.</p>' +
      '<div class="stage"><div id="ldFig"></div><div class="cd" aria-hidden="true"><i id="ldBar"></i></div><div class="name" id="ldName" aria-live="polite"></div></div>' +
      '<div class="row ctrl center">' +
      '<button class="btn primary big" id="ldNext">Next signal →</button>' +
      '<button class="btn" id="ldReveal">Show the name now</button>' +
      '<button class="btn" id="ldAuto" aria-pressed="false">Auto-play: off</button>' +
      '<button class="btn" id="ldNames" aria-pressed="false">Names hidden</button>' +
      '<span class="ctrl-lab">Wait</span><span class="seg" id="ldSeg">' + [3, 5, 8].map(function (n) { return '<button data-s="' + n + '">' + n + ' s</button>'; }).join('') + '</span>' +
      '<button class="btn" id="ldFs">Full screen</button>' +
      '</div><p class="safety" id="ldSafe"><b>Safety:</b> In class: crouch low instead of lying down, and walk faster on the spot instead of running.</p></div>' + footer();
    var bar = document.getElementById('ldBar'), nameEl = document.getElementById('ldName');
    function ui() {
      var a = document.getElementById('ldAuto'), n = document.getElementById('ldNames');
      a.textContent = 'Auto-play: ' + (L.auto ? 'on' : 'off'); a.classList.toggle('on', L.auto); a.setAttribute('aria-pressed', L.auto);
      n.textContent = L.shown ? 'Names shown' : 'Names hidden'; n.classList.toggle('on', L.shown); n.setAttribute('aria-pressed', L.shown);
      var sb = document.querySelectorAll('#ldSeg button'); for (var i = 0; i < sb.length; i++) sb[i].classList.toggle('on', +sb[i].getAttribute('data-s') === L.secs);
    }
    function nameHTML() { return '<h2 id="ldTitle">' + esc(cur.en) + '</h2><p>' + esc(cur.means) + '</p>'; }
    function reveal() {
      if (revealed || !cur) return; revealed = true; cancelAnimationFrame(raf); bar.style.transform = 'scaleX(0)';
      nameEl.innerHTML = nameHTML(); nameEl.setAttribute('data-revealed', '1');
      if (L.auto) { var r = round; later(function () { if (r === round && L.auto) next(); }, 3000); }
    }
    function next() {
      round++; clearTimers(); cancelAnimationFrame(raf);
      if (!bag.length) bag = shuffle(S.filter(function (s) { return s !== cur; })).concat([]);
      cur = bag.pop(); revealed = false;
      document.getElementById('ldFig').innerHTML = fig(cur.id); paintFigs(frame);
      nameEl.removeAttribute('data-revealed');
      nameEl.innerHTML = L.shown ? nameHTML() : '<span class="q">Do it, or say what it means!</span>';
      t0 = Date.now(); bar.style.transform = 'scaleX(1)';
      var r = round;
      (function step() { if (r !== round || revealed) return; var k = 1 - (Date.now() - t0) / (L.secs * 1000); bar.style.transform = 'scaleX(' + Math.max(0, k) + ')'; if (k > 0) raf = requestAnimationFrame(step); })();
      later(function () { if (r === round) { if (L.shown) { revealed = false; reveal(); } else reveal(); } }, L.secs * 1000);
    }
    document.getElementById('ldNext').onclick = next;
    document.getElementById('ldReveal').onclick = reveal;
    document.getElementById('ldAuto').onclick = function () { L.auto = !L.auto; ui(); if (L.auto && revealed) next(); };
    document.getElementById('ldNames').onclick = function () { L.shown = !L.shown; ui(); if (L.shown && cur) nameEl.innerHTML = nameHTML(); else if (cur && !revealed) nameEl.innerHTML = '<span class="q">Do it, or say what it means!</span>'; };
    document.getElementById('ldSeg').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; L.secs = +b.getAttribute('data-s'); ui(); next(); };
    document.getElementById('ldFs').onclick = function () {
      var w = document.getElementById('leaderWrap');
      try { if (document.fullscreenElement) document.exitFullscreen(); else if (w.requestFullscreen) { var p = w.requestFullscreen(); if (p && p.catch) p.catch(function () { toast('Full screen is not available here.'); }); w.classList.add('is-fs'); } else toast('Full screen is not available here.'); } catch (e) { toast('Full screen is not available here.'); }
    };
    onKey = function (e) { if (e.key === ' ' || e.key === 'ArrowRight') { if (e.target && e.target.tagName === 'BUTTON' && e.key === ' ') return; e.preventDefault(); next(); } else if (e.key === 'Enter' && !(e.target && e.target.tagName === 'BUTTON')) reveal(); };
    ui(); next();
  };

  /* ---------- WHISTLE ---------- */
  var wLead = false;
  VIEWS.whistle = function () {
    var order, qi, score, cur, answered;
    function draw() {
      view.innerHTML = '<h1 class="view-title">Whistle signals</h1><p class="lead">Bonus. When the leader is far away, she uses a whistle. A long line is a long blast. A dot is a short blast.</p>' +
        '<div class="row" style="margin-bottom:12px"><button class="btn" id="wLead" aria-pressed="' + wLead + '">' + (wLead ? '✓ ' : '') + 'One long blast first</button><span class="ctrl-lab" style="flex:1;min-width:200px">Turn this on to hear each signal with the long blast first.</span></div>' +
        '<p class="fact means" id="wRule" style="font-weight:800">Before signals 2 to 5, the leader first blows one long blast.</p><div class="wlist">' + W.map(function (w, i) {
          return '<div class="card wcard"><span class="kicker">Whistle ' + (i + 1) + '</span><h3>' + esc(w.en) + '</h3>' + patHTML(w, wLead) +
            '<p class="wmeans">' + esc(w.means) + '</p><p class="th" lang="th" style="margin:0">' + esc(w.th) + '</p>' +
            '<div class="row"><button class="btn primary" data-wplay="' + w.id + '">▶ Play</button><button class="btn gold" data-wsay="' + w.id + '" data-text="' + esc(whistleSay(w)) + '">🔊 Listen</button></div></div>';
        }).join('') + '</div>' +
        '<div class="card" style="margin-top:16px" id="wQuiz"><h3 style="font-size:24px;color:var(--head)">Match quiz</h3><p class="lead" style="margin-bottom:10px">Listen to the whistle. What does it mean? 5 questions.</p>' +
        '<button class="btn primary big" id="wStart">Start the match quiz</button></div>' + footer();
      document.getElementById('wLead').onclick = function () { wLead = !wLead; stopWhistle(); stopSpeech(); draw(); };
      document.getElementById('wStart').onclick = function () { order = shuffle(W); qi = 0; score = 0; ask(); };
      var pb = view.querySelectorAll('[data-wplay]'), i;
      for (i = 0; i < pb.length; i++) pb[i].onclick = function () { stopSpeech(); var id = this.getAttribute('data-wplay'); playWhistle(W.filter(function (w) { return w.id === id; })[0], wLead, this); };
      var sb = view.querySelectorAll('[data-wsay]');
      for (i = 0; i < sb.length; i++) sb[i].onclick = function () { stopWhistle(); var id = this.getAttribute('data-wsay'); var w = W.filter(function (x) { return x.id === id; })[0]; listen(id, whistleSay(w), this); };
    }
    function ask() {
      cur = order[qi]; answered = false; stopSpeech();
      var opts = shuffle([cur].concat(pick(W, 3, [cur]))), box = document.getElementById('wQuiz');
      box.innerHTML = '<div class="qhead"><span class="pill">Whistle ' + (qi + 1) + ' / ' + order.length + '</span><span class="sp" style="flex:1"></span><span class="pill" id="wScore">' + score + ' right</span></div>' +
        '<h3 class="qprompt">Listen. What does this whistle mean?</h3>' +
        '<div class="row" style="margin-bottom:12px"><button class="btn gold big" id="wAgain">▶ Play the whistle</button></div>' +
        '<div class="opts">' + opts.map(function (o) { return '<button class="opt" data-id="' + o.id + '">' + esc(o.means) + '</button>'; }).join('') + '</div><div id="wfb" aria-live="polite"></div>';
      document.getElementById('wAgain').onclick = function () { playWhistle(cur, wLead, this); };
      var bs = box.querySelectorAll('.opt'); for (var i = 0; i < bs.length; i++) bs[i].onclick = pickAns;
      playWhistle(cur, wLead, document.getElementById('wAgain'));
      try { box.scrollIntoView({ block: 'start' }); } catch (e) {}
    }
    function pickAns() {
      if (answered) return; answered = true;
      var ok = this.getAttribute('data-id') === cur.id; if (ok) score++; Net.add('whistle', ok ? 10 : 0, ok);
      var bs = document.querySelectorAll('#wQuiz .opt');
      for (var i = 0; i < bs.length; i++) { bs[i].disabled = true; if (bs[i].getAttribute('data-id') === cur.id) bs[i].classList.add('right'); }
      if (!ok) this.classList.add('wrong');
      document.getElementById('wScore').textContent = score + ' right';
      document.getElementById('wfb').innerHTML = '<div class="fb ' + (ok ? 'good' : 'bad') + '"><b>' + (ok ? 'Yes!' : 'Not quite.') + ' ' + esc(cur.en) + '</b>' + patHTML(cur, false) + esc(cur.means) + '</div>' +
        '<div class="row" style="margin-top:12px"><button class="btn primary" id="wNext">' + (qi === order.length - 1 ? 'See my score' : 'Next whistle →') + '</button></div>';
      document.getElementById('wNext').onclick = function () {
        stopWhistle(); qi++;
        if (qi < order.length) return ask();
        var best = load('best_whistle', null); if (best === null || score > best) save('best_whistle', score); Net.round();
        document.getElementById('wQuiz').innerHTML = '<div style="text-align:center" id="wEnd">' + starsHTML(score / order.length * 100) + '<div class="bigscore">' + score + '<span style="font-size:28px"> / ' + order.length + '</span></div><p style="font-weight:800;margin:6px 0 12px">' + (score === order.length ? 'Sharp ears! Every whistle matched.' : 'Play the cards again, then have another go.') + '</p><button class="btn primary big" id="wStart2">Play again</button></div>';
        document.getElementById('wStart2').onclick = function () { order = shuffle(W); qi = 0; score = 0; ask(); };
      };
    }
    draw();
  };


  /* ---------- CLASS BOARD: name sign-in and live scores ---------- */
  var API = String(window.API_URL || '').trim();
  var ZERO = { score: 0, asked: 0, first: 0, bestStreak: 0, cases: 0, quiz: 0, speed: 0, whistle: 0 };
  var N = load('net', null) || { name: '', solo: false, epoch: '' };
  var nt = { streak: 0, busy: false, dirty: false, timer: null, off: 0, closed: false, deb: null, warned: false };
  function zero() { for (var k in ZERO) N[k] = 0; nt.streak = 0; }
  if (typeof N.score !== 'number') zero();
  var meBtn = document.getElementById('meBtn'), signEl = document.getElementById('signin');
  function call(method, body, qs) {
    var o = { method: method, redirect: 'follow' };
    if (method === 'POST') { o.headers = { 'Content-Type': 'text/plain;charset=utf-8' }; o.body = JSON.stringify(body); }
    return fetch(API + (qs ? (API.indexOf('?') > -1 ? '&' : '?') + qs : ''), o).then(function (r) { return r.json(); });
  }
  function onBoard() { return !!(API && N.name && !N.solo); }
  function clockTxt() {
    if (!nt.timer || !nt.timer.started) return '';
    if (nt.closed) return ' · Round over';
    var left = Math.max(0, Math.round((nt.timer.expirationMs - (Date.now() + nt.off)) / 1000));
    return ' · ⏱ ' + Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2);
  }
  function paintMe() {
    if (!API) { meBtn.hidden = true; return; }
    meBtn.hidden = false;
    meBtn.textContent = onBoard() ? '👤 ' + N.name + ' · ' + N.score + ' pts' + clockTxt() : '👤 Sign in';
  }
  function state(r) {
    if (!r) return;
    if (r.now) nt.off = r.now - Date.now();
    if (r.timer) {
      var t = r.timer, was = nt.closed;
      if (t.running && t.expirationMs && Date.now() + nt.off > t.expirationMs) t.running = false;
      nt.timer = t; nt.closed = !!(t.started && !t.running);
      if (nt.closed && !was && onBoard()) toast('Time is up! Look at the class board.');
    }
    if (r.epoch && onBoard() && String(r.epoch) !== String(N.epoch)) {
      var fresh = N.epoch !== '';
      N.epoch = String(r.epoch); zero(); save('net', N);
      if (fresh) toast('New round! Your camp points start from 0.');
      call('POST', { action: 'register', team: N.name }).catch(function () {});
    }
    paintMe();
  }
  function push() {
    if (!onBoard()) return;
    if (nt.busy) { nt.dirty = true; return; }
    nt.busy = true; nt.dirty = false;
    var b = { action: 'score', team: N.name, epoch: N.epoch }; for (var k in ZERO) b[k] = N[k];
    call('POST', b).then(function (r) { nt.warned = false; state(r); }).catch(function () {
      if (!nt.warned) { nt.warned = true; toast('No connection to the class board. Keep playing.'); } nt.dirty = true;
    }).then(function () { nt.busy = false; if (nt.dirty) { clearTimeout(nt.deb); nt.deb = setTimeout(push, 1500); } });
  }
  var Net = {
    add: function (kind, pts, first) {
      if (!onBoard() || nt.closed) return;
      N.asked++; if (first) { N.first++; nt.streak++; if (nt.streak > N.bestStreak) N.bestStreak = nt.streak; } else nt.streak = 0;
      N.score += pts; N[kind] += pts; save('net', N); paintMe();
      clearTimeout(nt.deb); nt.deb = setTimeout(push, 400);
    },
    round: function () { if (!onBoard() || nt.closed) return; N.cases++; save('net', N); clearTimeout(nt.deb); nt.deb = setTimeout(push, 400); }
  };
  function showSign() {
    stopSpeech(); stopWhistle();
    var inp = document.getElementById('siName'), msg = document.getElementById('siMsg'), list = document.getElementById('siList');
    inp.value = N.name || ''; msg.textContent = ''; list.innerHTML = '';
    document.getElementById('siSolo').textContent = N.name ? 'Cancel' : 'Play without the class board';
    signEl.hidden = false; try { inp.focus(); } catch (e) {}
    call('GET', null, 'action=names').then(function (r) {
      if (!r || !r.names || !r.names.length) return;
      list.innerHTML = '<p>Been here before? Tap your name:</p>' + r.names.map(function (n) { return '<button type="button" class="pill">' + esc(n) + '</button>'; }).join('');
    }).catch(function () {});
  }
  function join(name) {
    var msg = document.getElementById('siMsg'), btn = document.getElementById('siJoin');
    name = String(name || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
    if (!name) { msg.textContent = 'Type your name first.'; return; }
    btn.disabled = true; msg.textContent = 'Joining…';
    call('POST', { action: 'register', team: name }).then(function (r) {
      btn.disabled = false;
      if (!r || !r.ok) { msg.textContent = r && r.error === 'full' ? 'The class list is full. Ask your teacher.' : 'That did not work. Try again.'; return; }
      N.name = r.me || name; N.solo = false; N.epoch = String(r.epoch || ''); zero();
      if (r.saved) for (var k in ZERO) N[k] = Number(r.saved[k]) || 0;
      save('net', N); signEl.hidden = true; state(r); toast('Welcome, ' + N.name + '! Your points go to the class board.');
    }).catch(function () { btn.disabled = false; msg.textContent = 'No connection. Check the Wi-Fi and try again, or play without the board.'; });
  }
  if (API) {
    document.getElementById('siForm').addEventListener('submit', function (e) { e.preventDefault(); join(document.getElementById('siName').value); });
    document.getElementById('siList').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) join(b.textContent); });
    document.getElementById('siSolo').addEventListener('click', function () { if (!N.name) { N.solo = true; save('net', N); } signEl.hidden = true; paintMe(); });
    meBtn.addEventListener('click', showSign);
    setInterval(paintMe, 1000);
    setInterval(function () { if (onBoard() && !document.hidden && !nt.busy) call('GET').then(state).catch(function () {}); }, 10000);
    if (onBoard()) call('GET').then(state).catch(function () {});
    else if (!N.solo) showSign();
  }
  paintMe();

  document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement) { var w = document.getElementById('leaderWrap'); if (w) w.classList.remove('is-fs'); } });
  window.addEventListener('pagehide', function () { stopSpeech(); stopWhistle(); });
  go('home');
})();
