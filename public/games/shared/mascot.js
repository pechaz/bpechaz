/* Pip: the shared mascot for every game on the site.
 * Pure vector. Works as SVG markup (maze), as pre-rendered canvases (runner) and as static images (hub).
 *
 *   PipMascot.svg({view,frame,pose})      -> full <svg> string
 *   PipMascot.inner({view,frame,pose})    -> inner markup, no <defs> (use with PipMascot.defs)
 *   PipMascot.canvas(opts,height)         -> Promise<HTMLCanvasElement> (cached)
 *
 * view : 'front' | 'back' | 'left' | 'right'
 * pose : 'idle' | 'walk' | 'jump' | 'hit' | 'cheer'
 * frame: walk-cycle phase, any number (one full cycle = 4)
 *
 * ViewBox is 0 -8 120 148 and the feet rest on y = 130 (about 93% of the height).
 */
(function (root) {
  'use strict';

  var VIEW_W = 120;
  var VIEW_Y = -8;
  var VIEW_H = 148;
  var INK = '#1d1466';

  var defs =
    '<linearGradient id="pip-body" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#a5b0ff"/><stop offset=".55" stop-color="#7a67f7"/><stop offset="1" stop-color="#5233d8"/></linearGradient>' +
    '<linearGradient id="pip-belly" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#f1f4ff"/><stop offset="1" stop-color="#b9c5ff"/></linearGradient>' +
    '<linearGradient id="pip-pack" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#67e8f9"/><stop offset="1" stop-color="#2f7df0"/></linearGradient>' +
    '<radialGradient id="pip-bulb" cx=".4" cy=".35" r=".7">' +
    '<stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#7bf1ff"/><stop offset="1" stop-color="#18b6d8"/></radialGradient>';

  function n(v) {
    return Math.round(v * 100) / 100;
  }

  function leg(x, y, lift, shoeDx) {
    // y is the top of the leg, lift raises the whole leg off the ground
    var top = y - lift;
    return (
      '<g>' +
      '<rect x="' + n(x - 7) + '" y="' + n(top) + '" width="14" height="' + n(130 - y - 2) + '" rx="6" fill="#4328c4" stroke="' + INK + '" stroke-width="3"/>' +
      '<path d="M' + n(x - 12 + shoeDx) + ',' + n(130 - lift) +
      ' q0,-9 11,-9 q13,0 13,9 q0,4 -4,4 h-17 q-3,0 -3,-4z" fill="#fb923c" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '</g>'
    );
  }

  function arm(x, y, r) {
    return '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + r + '" fill="#8574ff" stroke="' + INK + '" stroke-width="3"/>';
  }

  function antenna(tilt, glow) {
    var dx = tilt;
    return (
      '<path d="M60,32 Q' + n(60 + dx * 0.4) + ',20 ' + n(60 + dx) + ',12" fill="none" stroke="' + INK + '" stroke-width="3.5" stroke-linecap="round"/>' +
      (glow ? '<circle cx="' + n(60 + dx) + '" cy="10" r="11" fill="#22d3ee" opacity=".28"/>' : '') +
      '<circle cx="' + n(60 + dx) + '" cy="10" r="6.2" fill="url(#pip-bulb)" stroke="' + INK + '" stroke-width="3"/>'
    );
  }

  var BODY_PATH =
    'M20,82 C20,48 38,30 60,30 C82,30 100,48 100,82 C100,100 84,112 60,112 C36,112 20,100 20,82Z';

  function eyes(opts) {
    if (opts.pose === 'hit') {
      var x = function (cx) {
        return (
          '<path d="M' + (cx - 6) + ',60 l12,12 M' + (cx + 6) + ',60 l-12,12" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>'
        );
      };
      return x(46) + x(74);
    }
    var look = opts.look || 0;
    var blink = opts.blink;
    if (blink) {
      return (
        '<path d="M37,67 q9,-8 18,0 M65,67 q9,-8 18,0" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>'
      );
    }
    var e = function (cx) {
      return (
        '<ellipse cx="' + cx + '" cy="66" rx="11" ry="13.5" fill="#fff" stroke="' + INK + '" stroke-width="3"/>' +
        '<ellipse cx="' + n(cx + look * 3) + '" cy="68" rx="6" ry="8" fill="' + INK + '"/>' +
        '<circle cx="' + n(cx + look * 3 + 2) + '" cy="64" r="2.3" fill="#fff"/>'
      );
    };
    return e(46) + e(74);
  }

  function mouth(opts) {
    if (opts.pose === 'hit') {
      return '<ellipse cx="60" cy="90" rx="6" ry="5" fill="' + INK + '"/>';
    }
    if (opts.pose === 'cheer' || opts.pose === 'jump') {
      return '<path d="M50,84 q10,16 20,0z" fill="' + INK + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/><path d="M54,89 q6,6 12,0" fill="#f472b6"/>';
    }
    return '<path d="M52,85 q8,8 16,0" fill="none" stroke="' + INK + '" stroke-width="3.5" stroke-linecap="round"/>';
  }

  function stars() {
    var s = function (x, y, r, c) {
      return (
        '<path transform="translate(' + x + ' ' + y + ')" d="M0,' + -r + ' L' + r * 0.3 + ',' + -r * 0.3 + ' L' + r + ',0 L' + r * 0.3 + ',' + r * 0.3 + ' L0,' + r + ' L' + -r * 0.3 + ',' + r * 0.3 + ' L' + -r + ',0 L' + -r * 0.3 + ',' + -r * 0.3 + 'Z" fill="' + c + '"/>'
      );
    };
    return s(18, 22, 8, '#fde047') + s(104, 30, 6, '#f9a8d4') + s(96, 12, 5, '#67e8f9');
  }

  function front(o) {
    var ph = (o.frame || 0) * (Math.PI / 2);
    var walking = o.pose === 'walk';
    var s = walking ? Math.sin(ph) : 0;
    var bob = walking ? Math.abs(Math.sin(ph)) * -2.5 : 0;
    var cheer = o.pose === 'cheer' || o.pose === 'jump';
    var legs =
      leg(44, 100, walking ? Math.max(0, s) * 6 : cheer ? 4 : 0, 0) +
      leg(76, 100, walking ? Math.max(0, -s) * 6 : cheer ? 4 : 0, 0);
    var aL = cheer ? [14, 64] : [16, 90 + (walking ? -s * 4 : 0)];
    var aR = cheer ? [106, 64] : [104, 90 + (walking ? s * 4 : 0)];
    var squash = o.pose === 'hit' ? 'transform="translate(60 112) scale(1.08 .92) translate(-60 -112)"' : '';
    return (
      '<g transform="translate(0 ' + n(bob) + ')">' + legs +
      '<g ' + squash + '>' +
      arm(aL[0], aL[1], 9) + arm(aR[0], aR[1], 9) +
      '<path d="' + BODY_PATH + '" fill="url(#pip-body)" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M32,94 C38,107 82,107 88,94 C84,78 36,78 32,94Z" fill="url(#pip-belly)" opacity=".9"/>' +
      '<path d="M32,52 C40,38 54,34 62,34" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="31" cy="82" r="5.5" fill="#f472b6" opacity=".55"/><circle cx="89" cy="82" r="5.5" fill="#f472b6" opacity=".55"/>' +
      eyes(o) + mouth(o) +
      antenna(0, true) +
      '</g></g>' + (o.pose === 'hit' ? stars() : '')
    );
  }

  function back(o) {
    var ph = (o.frame || 0) * (Math.PI / 2);
    var walking = o.pose === 'walk';
    var s = walking ? Math.sin(ph) : 0;
    var bob = walking ? Math.abs(Math.sin(ph)) * -2.5 : 0;
    var up = o.pose === 'jump' || o.pose === 'cheer';
    var legs =
      leg(44, 100, up ? 8 : walking ? Math.max(0, s) * 9 : 0, 0) +
      leg(76, 100, up ? 8 : walking ? Math.max(0, -s) * 9 : 0, 0);
    var aL = up ? [12, 62] : [16, 88 + (walking ? s * 7 : 0)];
    var aR = up ? [108, 62] : [104, 88 + (walking ? -s * 7 : 0)];
    var squash = o.pose === 'hit' ? 'transform="translate(60 112) scale(1.1 .9) translate(-60 -112)"' : '';
    return (
      '<g transform="translate(0 ' + n(bob) + ')">' + legs +
      '<g ' + squash + '>' +
      arm(aL[0], aL[1], 9) + arm(aR[0], aR[1], 9) +
      '<path d="' + BODY_PATH + '" fill="url(#pip-body)" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M32,52 C40,38 54,34 62,34" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="5" stroke-linecap="round"/>' +
      '<rect x="36" y="58" width="48" height="44" rx="14" fill="url(#pip-pack)" stroke="' + INK + '" stroke-width="3.5"/>' +
      '<path d="M44,66 h32" stroke="#fff" stroke-opacity=".55" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="60" cy="86" r="6.5" fill="#fde047" stroke="' + INK + '" stroke-width="3"/>' +
      '<circle cx="60" cy="86" r="2.4" fill="#fff"/>' +
      antenna(o.pose === 'jump' ? 6 : (walking ? s * 4 : 0), true) +
      '</g></g>' + (o.pose === 'hit' ? stars() : '')
    );
  }

  function side(o, dir) {
    var ph = (o.frame || 0) * (Math.PI / 2);
    var walking = o.pose === 'walk';
    var s = walking ? Math.sin(ph) : 0;
    var bob = walking ? Math.abs(Math.sin(ph)) * -2.5 : 0;
    // legs swing along x; right-facing is drawn, left-facing is mirrored
    var swing = walking ? s * 11 : 0;
    var legsMarkup =
      '<g transform="translate(' + n(-swing) + ' 0)">' + leg(54, 100, walking ? Math.max(0, -s) * 4 : 0, 4) + '</g>' +
      '<g transform="translate(' + n(swing) + ' 0)">' + leg(66, 100, walking ? Math.max(0, s) * 4 : 0, 4) + '</g>';
    var armSwing = walking ? -s * 9 : 0;
    var body = '<path d="M24,84 C24,50 40,30 62,30 C84,30 98,50 98,84 C98,100 84,112 62,112 C40,112 24,100 24,84Z"';
    var markup =
      '<g transform="translate(0 ' + n(bob) + ')">' +
      '<g transform="translate(' + n(armSwing * 0.6) + ' 0)">' + arm(46, 90, 8) + '</g>' +
      legsMarkup +
      body + ' fill="url(#pip-body)" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M38,52 C46,38 58,34 66,34" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round"/>' +
      '<rect x="22" y="62" width="17" height="34" rx="8" fill="url(#pip-pack)" stroke="' + INK + '" stroke-width="3"/>' +
      '<ellipse cx="78" cy="66" rx="11" ry="13.5" fill="#fff" stroke="' + INK + '" stroke-width="3"/>' +
      '<ellipse cx="82" cy="68" rx="6" ry="8" fill="' + INK + '"/><circle cx="84" cy="64" r="2.3" fill="#fff"/>' +
      '<circle cx="86" cy="84" r="5" fill="#f472b6" opacity=".55"/>' +
      '<path d="M76,87 q7,7 14,0" fill="none" stroke="' + INK + '" stroke-width="3.5" stroke-linecap="round"/>' +
      '<g transform="translate(' + n(armSwing * -0.6) + ' 0)">' + arm(62, 92, 8) + '</g>' +
      antenna(-4, true) +
      '</g>';
    return dir === 'left' ? '<g transform="translate(120 0) scale(-1 1)">' + markup + '</g>' : markup;
  }

  function inner(opts) {
    var o = opts || {};
    var view = o.view || 'front';
    if (view === 'back') return back(o);
    if (view === 'left' || view === 'right') return side(o, view);
    return front(o);
  }

  function svg(opts, size) {
    var h = size || VIEW_H;
    var w = Math.round((h * VIEW_W) / VIEW_H);
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ' + VIEW_Y + ' ' + VIEW_W + ' ' + VIEW_H + '" width="' + w + '" height="' + h + '">' +
      '<defs>' + defs + '</defs>' + inner(opts) + '</svg>'
    );
  }

  var cache = {};
  function canvas(opts, height) {
    var key = JSON.stringify(opts) + '@' + height;
    if (cache[key]) return cache[key];
    cache[key] = new Promise(function (resolve, reject) {
      var img = new Image();
      var h = height || 280;
      var w = Math.round((h * VIEW_W) / VIEW_H);
      img.onload = function () {
        var c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(c);
      };
      img.onerror = reject;
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg(opts, h));
    });
    return cache[key];
  }

  root.PipMascot = {
    VIEW_W: VIEW_W,
    VIEW_Y: VIEW_Y,
    VIEW_H: VIEW_H,
    defs: defs,
    inner: inner,
    svg: svg,
    canvas: canvas,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.PipMascot;
})(typeof window !== 'undefined' ? window : globalThis);
