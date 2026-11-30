/* Shared signal list + figure drawing for the M2 Girl Guides "Hand signals" lesson.
   Works in the browser (window.HS) and in Node (module.exports). ONE source for deck, video and app. */
(function (root) {
  var SIGNALS = [
    { id: 's1', n: 1, en: 'Ready / Stop', short: 'Ready', th: 'เตรียม คอยฟังคำสั่ง หรือ หยุด', view: 'front',
      how: 'Right arm straight up above the head. Palm open, facing forward, fingers together.',
      means: 'Stop what you are doing, stand still, be quiet and wait for the next order.',
      say: 'Ready, or stop. The leader lifts her right arm straight up above her head. Her palm is open and faces forward, with the fingers together. It means: stop, stand still, be quiet, and wait for the next order.',
      memory: 'One tall arm = one clear message: STOP and LOOK.', moving: false,
      mistake: 'Do not keep walking or talking. Stop first, then look at the leader.' },
    { id: 's2', n: 2, en: 'Assemble / Come back', short: 'Assemble', th: 'รวม หรือ กลับมา', view: 'front',
      how: 'Right arm straight up, palm open and facing forward. The hand turns in a circle above the head.',
      means: 'Everyone come to the leader and gather together.',
      say: 'Assemble, or come back. The leader lifts her right arm straight up and turns her open hand in a circle above her head. It means: everyone, come to me and gather together.',
      memory: 'The circle calls everyone in.', moving: true,
      mistake: 'Do not mix it up with Ready. In Ready the hand is still. In Assemble the hand moves in a circle.' },
    { id: 's3', n: 3, en: 'Form a line', short: 'Line', th: 'จัดแถวหน้ากระดาน', view: 'front',
      how: 'Both arms out to the sides at shoulder height. Palms open, facing forward.',
      means: 'Stand side by side in a line, facing the leader.',
      say: 'Form a line. The leader holds both arms out to the sides at shoulder height, with open palms facing forward. It means: stand side by side in a line, facing the leader.',
      memory: 'Her arms make the line you must make.', moving: false,
      mistake: 'A line is side by side, not one behind another.' },
    { id: 's4', n: 4, en: 'Form a column', short: 'Column', th: 'จัดแถวตอน', view: 'side',
      how: 'Both arms straight out in front at shoulder height, parallel. Palms face each other.',
      means: 'Stand one behind another in a column, in front of the leader.',
      say: 'Form a column. The leader holds both arms straight out in front of her at shoulder height. The arms are parallel and the palms face each other. It means: stand one behind another in a column, in front of the leader.',
      memory: 'Two arms like two rails: stand one behind another between the rails.', moving: false,
      mistake: 'A column is one behind another, not side by side.' },
    { id: 's5', n: 5, en: 'Move this way', short: 'Move', th: 'เคลื่อนที่ไปยังทิศที่ต้องการ', view: 'side',
      how: 'The leader faces the direction to go. Right arm up above the head, then down to shoulder height, pointing that way.',
      means: 'Move in the direction the leader is pointing.',
      say: 'Move this way. The leader turns to face the direction she wants. She lifts her right arm above her head, then brings it down to shoulder height, pointing that way. It means: move in the direction the leader is pointing.',
      memory: 'Up, then point: follow the arm.', moving: true,
      mistake: 'Watch where her body faces as well as her arm.' },
    { id: 's6', n: 6, en: 'Lie down / Take cover', short: 'Down', th: 'นอนลง หรือ เข้าที่กำบัง', view: 'side',
      how: 'Right arm out in front at shoulder height, palm facing down. The arm goes down and up several times.',
      means: 'Lie down, or get behind cover.',
      say: 'Lie down, or take cover. The leader holds her right arm out in front at shoulder height, with the palm facing down. She moves the arm down and up several times. It means: lie down, or get behind cover.',
      memory: 'Palm down pushes you down.', moving: true,
      mistake: 'Palm DOWN = lie down. Palm UP = stand up.' },
    { id: 's7', n: 7, en: 'Hurry up', short: 'Hurry', th: 'เร่งจังหวะ หรือ ทำให้เร็วขึ้น', view: 'front',
      how: 'Right hand in a fist at the shoulder. The fist goes straight up and down several times.',
      means: 'Go faster. Do it more quickly.',
      say: 'Hurry up. The leader makes a fist with her right hand at her shoulder. She pushes the fist straight up and brings it down, several times. It means: go faster. Do it more quickly.',
      memory: 'Fist up and down = speed up.', moving: true,
      mistake: 'It is a FIST. An open hand straight up means Ready / Stop.' },
    { id: 's8', n: 8, en: 'Stand up', short: 'Up', th: 'ลุกขึ้น', view: 'side',
      how: 'Right arm out in front at shoulder height, palm facing up. The arm goes up and back down several times.',
      means: 'Stand up again.',
      say: 'Stand up. The leader holds her right arm out in front at shoulder height, with the palm facing up. She lifts the arm and brings it back down, several times. It means: stand up again.',
      memory: 'Palm up lifts you up.', moving: true,
      mistake: 'Palm UP = stand up. Palm DOWN = lie down.' }
  ];
  /* Whistle signals: bonus (verified against two Thai teacher sources, 30 Nov 2026). Signals w2-w5 follow one long blast first. */
  var WHISTLE = [
    { id: 'w1', pattern: '———', en: 'One long blast', means: 'Stop and listen for the next order.', th: 'หยุด คอยฟังคำสั่ง' },
    { id: 'w2', pattern: '——— ———', en: 'Two long blasts', means: 'Carry on working, walking or moving.', th: 'ทำต่อไป เดินต่อไป' },
    { id: 'w3', pattern: '• ——— • ———', en: 'One short, one long, again and again', means: 'Emergency. Danger.', th: 'เกิดเหตุ' },
    { id: 'w4', pattern: '• • • ———', en: 'Three short, one long, again and again', means: 'Patrol leaders, come and get your orders.', th: 'เรียกนายหมู่มารับคำสั่ง' },
    { id: 'w5', pattern: '• • • • • •', en: 'Many short blasts', means: 'Everyone assemble.', th: 'รวม ประชุม' }
  ];

  var C = { skin: '#F2C6A0', hair: '#1E1A1A', green: '#1F5C3A', greenD: '#174A2E', scarf: '#F2B705', bow: '#FFFFFF',
            shoe: '#16181C', sock: '#FFFFFF', arrow: '#E4572E', line: '#16181C' };

  function arm(pts, fist, palm) {
    // pts = [[sx,sy],[ex,ey],[hx,hy]]; sleeve on first half of the upper arm
    var s = pts[0], e = pts[1], h = pts[2];
    var mx = (s[0] + e[0]) / 2, my = (s[1] + e[1]) / 2;
    var o = '<path d="M' + s[0] + ' ' + s[1] + ' L' + e[0] + ' ' + e[1] + ' L' + h[0] + ' ' + h[1] + '" fill="none" stroke="' + C.skin + '" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>';
    o += '<path d="M' + s[0] + ' ' + s[1] + ' L' + mx + ' ' + my + '" fill="none" stroke="' + C.green + '" stroke-width="19" stroke-linecap="round"/>';
    if (fist) o += '<circle cx="' + h[0] + '" cy="' + h[1] + '" r="11" fill="' + C.skin + '" stroke="' + C.line + '" stroke-width="1.5"/>';
    else {
      // open hand: ellipse along the forearm direction (palm='flat' = thin, seen edge-on / palm down)
      var ang = Math.atan2(h[1] - e[1], h[0] - e[0]) * 180 / Math.PI;
      var rx = 14, ry = palm === 'flat' ? 5 : 9;
      var cx = h[0] + Math.cos(ang * Math.PI / 180) * 8, cy = h[1] + Math.sin(ang * Math.PI / 180) * 8;
      o += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" transform="rotate(' + ang + ' ' + cx + ' ' + cy + ')" fill="' + C.skin + '" stroke="' + C.line + '" stroke-width="1.5"/>';
    }
    return o;
  }
  function arrow(d, dbl) {
    return '<path d="' + d + '" fill="none" stroke="' + C.arrow + '" stroke-width="5" stroke-linecap="round" marker-end="url(#ah)"' + (dbl ? ' marker-start="url(#ah)"' : '') + '/>';
  }
  function bodyFront() {
    return '<rect x="131" y="290" width="13" height="72" rx="6" fill="' + C.skin + '"/><rect x="156" y="290" width="13" height="72" rx="6" fill="' + C.skin + '"/>' +
      '<rect x="129" y="338" width="17" height="26" rx="4" fill="' + C.sock + '" stroke="#ccc"/><rect x="154" y="338" width="17" height="26" rx="4" fill="' + C.sock + '" stroke="#ccc"/>' +
      '<ellipse cx="136" cy="368" rx="14" ry="7" fill="' + C.shoe + '"/><ellipse cx="164" cy="368" rx="14" ry="7" fill="' + C.shoe + '"/>' +
      '<path d="M116 212 L184 212 L200 296 L100 296 Z" fill="' + C.greenD + '"/>' +
      '<path d="M112 112 Q150 100 188 112 L184 216 L116 216 Z" fill="' + C.green + '"/>' +
      '<rect x="114" y="206" width="72" height="10" fill="#3B2A1A"/><rect x="143" y="204" width="14" height="14" rx="2" fill="#C9A227"/>' +
      '<path d="M128 108 L150 150 L172 108 L160 104 L150 122 L140 104 Z" fill="' + C.scarf + '"/><circle cx="150" cy="150" r="5" fill="#8A5A00"/>' +
      '<path d="M176 70 Q200 96 190 128" fill="none" stroke="' + C.hair + '" stroke-width="12" stroke-linecap="round"/>' +
      '<rect x="142" y="92" width="16" height="16" fill="' + C.skin + '"/>' +
      '<circle cx="150" cy="70" r="28" fill="' + C.skin + '"/>' +
      '<path d="M122 68 Q124 38 150 38 Q176 38 178 68 Q164 52 150 52 Q136 52 122 68 Z" fill="' + C.hair + '"/>' +
      '<path d="M170 44 l14 -9 l0 18 z M170 44 l-12 -8 l2 15 z" fill="' + C.bow + '" stroke="#bbb"/>' +
      '<circle cx="140" cy="72" r="2.6" fill="' + C.line + '"/><circle cx="160" cy="72" r="2.6" fill="' + C.line + '"/>' +
      '<path d="M141 83 Q150 90 159 83" fill="none" stroke="' + C.line + '" stroke-width="2" stroke-linecap="round"/>';
  }
  function bodySide() { // facing right
    return '<rect x="139" y="290" width="14" height="72" rx="6" fill="' + C.skin + '"/>' +
      '<rect x="137" y="338" width="18" height="26" rx="4" fill="' + C.sock + '" stroke="#ccc"/>' +
      '<ellipse cx="152" cy="368" rx="18" ry="7" fill="' + C.shoe + '"/>' +
      '<path d="M124 212 L166 212 L176 296 L116 296 Z" fill="' + C.greenD + '"/>' +
      '<path d="M124 114 Q146 102 164 114 L166 216 L124 216 Z" fill="' + C.green + '"/>' +
      '<rect x="123" y="206" width="44" height="10" fill="#3B2A1A"/>' +
      '<path d="M130 108 L166 112 L160 140 Z" fill="' + C.scarf + '"/>' +
      '<path d="M118 66 Q96 92 106 128" fill="none" stroke="' + C.hair + '" stroke-width="12" stroke-linecap="round"/>' +
      '<rect x="138" y="92" width="15" height="16" fill="' + C.skin + '"/>' +
      '<circle cx="146" cy="70" r="28" fill="' + C.skin + '"/>' +
      '<path d="M118 74 Q112 38 146 38 Q172 40 172 58 Q156 50 144 56 Q134 62 132 80 Z" fill="' + C.hair + '"/>' +
      '<path d="M122 44 l-14 -9 l0 18 z M122 44 l12 -8 l-2 15 z" fill="' + C.bow + '" stroke="#bbb"/>' +
      '<circle cx="162" cy="72" r="2.6" fill="' + C.line + '"/>' +
      '<path d="M174 72 l5 5 l-5 2" fill="none" stroke="#C99A78" stroke-width="2"/>' +
      '<path d="M160 85 Q166 88 170 84" fill="none" stroke="' + C.line + '" stroke-width="2" stroke-linecap="round"/>';
  }
  var RD = [[118, 126], [108, 170], [104, 212]], LD = [[182, 126], [192, 170], [196, 212]];
  var RUP = [[118, 126], [114, 80], [112, 34]];
  var SSH = [145, 128];
  /* frame 0 = start / still pose, frame 1 = second pose of a moving signal. showArrows adds motion arrows. */
  function inner(id, frame, showArrows) {
    var o = '';
    if (id === 's1') { o = bodyFront() + arm(LD) + arm(RUP); }
    else if (id === 's2') {
      var hx = frame ? 132 : 94;
      o = bodyFront() + arm(LD) + arm([[118, 126], [114, 80], [hx, 36]]);
      if (showArrows) o += arrow('M78 30 A36 16 0 1 1 82 44');
    }
    else if (id === 's3') { o = bodyFront() + arm([[182, 126], [230, 126], [272, 126]]) + arm([[118, 126], [70, 126], [28, 126]]); }
    else if (id === 's4') {
      o = arm([SSH, [196, 138], [240, 138]], false, 'flat') + bodySide() + arm([SSH, [196, 124], [240, 124]], false, 'flat');
    }
    else if (id === 's5') {
      o = bodySide() + (frame ? arm([SSH, [196, 128], [242, 128]]) : arm([SSH, [150, 80], [152, 34]]));
      if (showArrows) o += arrow('M176 30 Q246 36 258 104') + arrow('M196 170 L270 170');
    }
    else if (id === 's6') {
      o = bodySide() + (frame ? arm([SSH, [190, 156], [232, 184]], false, 'flat') : arm([SSH, [196, 128], [242, 128]], false, 'flat'));
      if (showArrows) o += arrow('M270 122 L270 190', true);
    }
    else if (id === 's8') {
      o = bodySide() + (frame ? arm([SSH, [192, 106], [236, 84]], false, 'flat') : arm([SSH, [196, 128], [242, 128]], false, 'flat'));
      if (showArrows) o += arrow('M270 64 L270 132', true);
    }
    else if (id === 's7') {
      o = bodyFront() + arm(LD) + (frame ? arm([[118, 126], [112, 82], [110, 40]], true) : arm([[118, 126], [92, 150], [102, 112]], true));
      if (showArrows) o += arrow('M72 44 L72 116', true);
    }
    return o;
  }
  function svg(id, frame, opts) {
    opts = opts || {};
    var bg = opts.bg === undefined ? '#FFF8E7' : opts.bg;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 390" width="' + (opts.w || 300) + '" height="' + (opts.h || 390) + '">' +
      '<defs><marker id="ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="' + C.arrow + '"/></marker></defs>' +
      (bg ? '<rect width="300" height="390" rx="18" fill="' + bg + '"/>' : '') +
      '<ellipse cx="150" cy="374" rx="70" ry="8" fill="rgba(0,0,0,.10)"/>' +
      inner(id, frame ? 1 : 0, opts.arrows !== false) + '</svg>';
  }
  var HS = { SIGNALS: SIGNALS, WHISTLE: WHISTLE, svg: svg, COLORS: C };
  if (typeof module !== 'undefined' && module.exports) module.exports = HS; else root.HS = HS;
})(typeof window !== 'undefined' ? window : globalThis);
