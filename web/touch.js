// touch.js - on-screen controls for phones and tablets.
//
// Each control sends the same keyboard events the game already reads
// (arrow keys, Shift, Space, Z, X, P, Escape), so no game code changes.
// Taps on the game itself still work for the menus: SDL turns touches on
// the canvas into mouse clicks.
(function () {
  'use strict';

  var params = new URLSearchParams(location.search);
  var forced = params.get('touch');
  var hasTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 ||
    (window.matchMedia ? window.matchMedia('(pointer: coarse)').matches : false);
  var enabled = forced === '1' ? true : (forced === '0' ? false : hasTouch);
  if (!enabled) return;

  // DOM key codes for each game action, with the matching legacy keyCode.
  var KEYS = {
    ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39],
    ArrowUp: ['ArrowUp', 38], ArrowDown: ['ArrowDown', 40],
    ShiftLeft: ['Shift', 16], Space: [' ', 32], KeyZ: ['z', 90], KeyX: ['x', 88],
    KeyP: ['p', 80], Escape: ['Escape', 27]
  };
  var down = {};

  // Haptics: a short vibration when a control is pressed. On by default where
  // the browser supports it (Android); the Touch controls page turns it off.
  var canBuzz = typeof navigator.vibrate === 'function';
  var buzzOn = true;
  function readHaptics() {
    try { buzzOn = localStorage.getItem('rd-touch-haptics') !== 'off'; } catch (e) {}
  }
  readHaptics();
  function buzz() {
    if (canBuzz && buzzOn) { try { navigator.vibrate(12); } catch (e) {} }
  }

  function send(type, code) {
    var k = KEYS[code];
    var ev = new KeyboardEvent(type, { key: k[0], code: code, bubbles: true, cancelable: true });
    // Emscripten reads keyCode and which, which the constructor cannot set.
    Object.defineProperty(ev, 'keyCode', { get: function () { return k[1]; } });
    Object.defineProperty(ev, 'which', { get: function () { return k[1]; } });
    window.dispatchEvent(ev);
  }
  function press(code) {
    if (down[code]) return;
    down[code] = true;
    buzz();
    send('keydown', code);
  }
  function release(code) {
    if (!down[code]) return;
    down[code] = false;
    send('keyup', code);
  }
  function releaseAll() {
    Object.keys(down).forEach(release);
    Array.prototype.forEach.call(document.querySelectorAll('#touch .on'), function (el) {
      el.classList.remove('on');
    });
  }

  function el(tag, cls, parent, label) {
    var e = document.createElement(tag);
    e.className = cls;
    if (label) e.textContent = label;
    if (parent) parent.appendChild(e);
    return e;
  }

  // A plain button holds its key while a finger is on it.
  function button(cls, code, label) {
    var b = el('div', 'btn ' + cls, layer, label);
    b.setAttribute('aria-label', label);
    b.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      b.classList.add('on');
      press(code);
    });
    function up() { b.classList.remove('on'); release(code); }
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('lostpointercapture', up);
    return b;
  }

  // The layer lives in #frame so it is still shown when the frame goes
  // fullscreen; it is fixed to the window either way.
  var layer = el('div', '', document.getElementById('frame') || document.body);
  layer.id = 'touch';
  function group(cls, parent) { return el('div', cls, parent || layer); }
  function inGroup(g, fn) { var keep = layer; layer = g; fn(); layer = keep; }

  // Thumbstick layout: one stick drives and steers. The knob follows the
  // thumb; pushing past the dead zone holds the matching arrow keys, so
  // diagonals give gas or brake plus steering at the same time.
  var stick = group('stick');
  var knob = el('div', 'knob', stick);
  stick.setAttribute('aria-label', 'Drive and steer');
  var stickPointer = null;
  var DEAD = 0.3;
  function set(code, on) { if (on) press(code); else release(code); }
  function stickTo(x, y) {
    var r = stick.getBoundingClientRect();
    var rad = r.width / 2;
    var dx = (x - (r.left + rad)) / rad, dy = (y - (r.top + rad)) / rad;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len > 1) { dx /= len; dy /= len; }
    knob.style.transform = 'translate(' + (dx * rad * 0.55) + 'px,' + (dy * rad * 0.55) + 'px)';
    set('ArrowLeft', dx < -DEAD); set('ArrowRight', dx > DEAD);
    set('ArrowUp', dy < -DEAD); set('ArrowDown', dy > DEAD);
    stick.classList.add('on');
  }
  function stickEnd(e) {
    if (e.pointerId !== stickPointer) return;
    stickPointer = null;
    knob.style.transform = '';
    stick.classList.remove('on');
    ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].forEach(release);
  }
  stick.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    stick.setPointerCapture(e.pointerId);
    stickPointer = e.pointerId;
    stickTo(e.clientX, e.clientY);
  });
  stick.addEventListener('pointermove', function (e) {
    if (e.pointerId === stickPointer) stickTo(e.clientX, e.clientY);
  });
  stick.addEventListener('pointerup', stickEnd);
  stick.addEventListener('pointercancel', stickEnd);
  stick.addEventListener('lostpointercapture', stickEnd);

  // Thumbstick layout: the four action buttons on the other side.
  var actions = group('actions');
  inGroup(actions, function () {
    button('mine', 'KeyZ', 'Mine');
    button('missile', 'KeyX', 'Missile');
    button('boost', 'ShiftLeft', 'Boost');
    button('hand', 'Space', 'Handbrake').textContent = 'Hand';
  });

  // Split layout, steering side: mine and missile above a left/right pad.
  // The half under the finger is held; sliding switches sides.
  var steerSide = group('steerside');
  inGroup(group('weapons', steerSide), function () {
    button('mine', 'KeyZ', 'Mine');
    button('missile', 'KeyX', 'Missile');
  });
  var steer = group('steer', steerSide);
  var left = el('div', 'half l', steer); el('span', 'arrow', left);
  var right = el('div', 'half r', steer); el('span', 'arrow', right);
  steer.setAttribute('aria-label', 'Steer');
  var steerPointer = null;
  function steerTo(x) {
    var r = steer.getBoundingClientRect();
    var goLeft = x < r.left + r.width / 2;
    left.classList.toggle('on', goLeft);
    right.classList.toggle('on', !goLeft);
    set('ArrowLeft', goLeft); set('ArrowRight', !goLeft);
  }
  function steerEnd(e) {
    if (e.pointerId !== steerPointer) return;
    steerPointer = null;
    left.classList.remove('on'); right.classList.remove('on');
    release('ArrowLeft'); release('ArrowRight');
  }
  steer.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    steer.setPointerCapture(e.pointerId);
    steerPointer = e.pointerId;
    steerTo(e.clientX);
  });
  steer.addEventListener('pointermove', function (e) {
    if (e.pointerId === steerPointer) steerTo(e.clientX);
  });
  steer.addEventListener('pointerup', steerEnd);
  steer.addEventListener('pointercancel', steerEnd);
  steer.addEventListener('lostpointercapture', steerEnd);

  // Split layout, pedal side: gas over brake, with boost and handbrake
  // beside them on the inner edge.
  var pedalSide = group('pedalside');
  inGroup(group('extras', pedalSide), function () {
    button('boost', 'ShiftLeft', 'Boost');
    button('hand', 'Space', 'Handbrake').textContent = 'Hand';
  });
  inGroup(group('pedals', pedalSide), function () {
    el('span', 'arrow', button('gas', 'ArrowUp', 'Gas'));
    el('span', 'arrow', button('brake', 'ArrowDown', 'Brake / reverse'));
  });
  Array.prototype.forEach.call(pedalSide.querySelectorAll('.pedals .btn'), function (b) {
    b.firstChild.nodeType === 3 && b.removeChild(b.firstChild);
  });

  button('pause', 'KeyP', 'Pause');
  button('quit', 'Escape', 'Quit race').textContent = 'Quit';

  // Layout settings come from the Touch controls page (touch.html):
  // mode "stick" or "split", and side "left" or "right" for the stick or
  // for the steering pad. A change made in another tab applies right away.
  function applyLayout() {
    var cfg = {};
    try { cfg = JSON.parse(localStorage.getItem('rd-touch-layout')) || {}; } catch (e) {}
    releaseAll();
    // Default: Split pads, steering on the right, gas and brake on the left.
    document.body.classList.toggle('touch-split', cfg.mode !== 'stick');
    document.body.classList.toggle('touch-right', cfg.side !== 'left');
  }
  applyLayout();
  window.addEventListener('storage', function (e) {
    if (e.key === 'rd-touch-layout') applyLayout();
    if (e.key === 'rd-touch-haptics') readHaptics();
  });

  // Link to the Touch controls page next to Fullscreen and About.
  var toolbar = document.getElementById('toolbar');
  if (toolbar) {
    var link = el('a', '', null, 'Touch controls');
    link.href = 'touch.html';
    link.setAttribute('data-panel', '');
    toolbar.insertBefore(link, toolbar.lastElementChild);
  }
  // The same link in the fullscreen bar, since the toolbar is hidden there.
  var fsbar = document.getElementById('fsbar');
  if (fsbar) {
    var fsLink = el('a', '', null, 'Touch controls');
    fsLink.href = 'touch.html';
    fsLink.setAttribute('data-panel', '');
    fsbar.insertBefore(fsLink, fsbar.lastElementChild);
  }

  // Keyboard: types into the game with the phone's keyboard, for the high
  // score name. A text field opens the phone keyboard; what is typed there is
  // passed on as keystrokes, the same way the controls send keys. Letters go
  // as keypress events (SDL turns those into typed text); Delete and Enter go
  // as key presses.
  function sendChar(ch) {
    var code = ch.charCodeAt(0);
    var ev = new KeyboardEvent('keypress', { key: ch, bubbles: true, cancelable: true });
    Object.defineProperty(ev, 'charCode', { get: function () { return code; } });
    Object.defineProperty(ev, 'keyCode', { get: function () { return code; } });
    Object.defineProperty(ev, 'which', { get: function () { return code; } });
    window.dispatchEvent(ev);
  }
  function tapKey(code) { send('keydown', code); send('keyup', code); }
  KEYS.Backspace = ['Backspace', 8];
  KEYS.Enter = ['Enter', 13];

  // The field is invisible: it only exists so the browser shows the phone
  // keyboard. It holds a run of spaces in front of the caret so that the
  // keyboard's backspace always has something to delete (an empty field
  // reports nothing), which lets backspace clear the name the game fills in.
  var PAD = ' '.repeat(20);
  var kb = el('form', '', document.getElementById('frame') || document.body);
  kb.id = 'kbform';
  kb.setAttribute('autocomplete', 'off');
  var kbInput = el('input', '', kb);
  kbInput.type = 'text';
  kbInput.setAttribute('aria-label', 'Type into the game');
  kbInput.setAttribute('autocapitalize', 'words');
  kbInput.setAttribute('autocorrect', 'off');
  kbInput.setAttribute('spellcheck', 'false');
  kbInput.setAttribute('enterkeyhint', 'enter');
  var sent = PAD, composing = false;
  function resetField() {
    kbInput.value = PAD; sent = PAD;
    try { kbInput.setSelectionRange(PAD.length, PAD.length); } catch (e) {}
  }
  // Compare the field with what was already passed on: removed characters
  // become backspace presses, new ones are typed. This also handles keyboards
  // that replace whole words (autocomplete) and send no usable key events.
  kbInput.addEventListener('input', function () {
    var now = kbInput.value, k = 0;
    while (k < sent.length && k < now.length && sent[k] === now[k]) k++;
    for (var d = sent.length; d > k; d--) tapKey('Backspace');
    for (var a = k; a < now.length; a++) {
      var c = now.charCodeAt(a);
      if (c >= 32 && c <= 126) sendChar(now[a]);
    }
    sent = now;
    if (!composing && (now.length < PAD.length / 2 || now.length > 200)) resetField();
  });
  kbInput.addEventListener('compositionstart', function () { composing = true; });
  kbInput.addEventListener('compositionend', function () { composing = false; });
  function openKeyboard() {
    releaseAll();
    kbInput.blur();
    resetField();
    document.body.classList.add('text-prompt');
    kbInput.focus();
  }
  function closeKeyboard() {
    if (!document.body.classList.contains('text-prompt')) return;
    document.body.classList.remove('text-prompt');
    kbInput.blur();
    var c = document.getElementById('canvas');
    if (c) c.focus();
  }
  // The keyboard's Enter key presses Enter in the game and closes the keyboard.
  kb.addEventListener('submit', function (e) { e.preventDefault(); tapKey('Enter'); closeKeyboard(); });
  kbInput.addEventListener('blur', closeKeyboard);
  // Hiding the phone keyboard (back gesture or its own hide key) often leaves
  // the field focused; notice the screen growing back and close.
  if (window.visualViewport) {
    var tallest = window.visualViewport.height;
    window.visualViewport.addEventListener('resize', function () {
      var h = window.visualViewport.height;
      if (!document.body.classList.contains('text-prompt')) { tallest = Math.max(tallest, h); return; }
      if (h >= tallest - 40) closeKeyboard();
    });
  }
  // A tap on the game closes the keyboard too.
  var canvasEl = document.getElementById('canvas');
  if (canvasEl) canvasEl.addEventListener('pointerdown', closeKeyboard);
  // Keep the field's own key events away from the game; only what is sent
  // above reaches it.
  ['keydown', 'keypress', 'keyup'].forEach(function (t) {
    kbInput.addEventListener(t, function (e) { e.stopPropagation(); });
  });
  // The Keyboard button sits with the other page buttons during a race, and
  // in the fullscreen bar.
  function kbButton(parent, before) {
    var b = el('button', 'kb-open', null, 'Keyboard');
    b.type = 'button';
    b.addEventListener('click', function (e) { e.stopPropagation(); openKeyboard(); });
    parent.insertBefore(b, before);
  }
  if (toolbar) kbButton(toolbar, toolbar.firstChild);
  if (fsbar) kbButton(fsbar, fsbar.firstChild);

  document.body.classList.add('touch-on');

  // Show the controls only while the start overlay is hidden.
  var overlay = document.getElementById('overlay');
  function sync() {
    var playing = overlay.classList.contains('hidden');
    document.body.classList.toggle('playing', playing);
    if (!playing) releaseAll();
  }
  new MutationObserver(sync).observe(overlay, { attributes: true, attributeFilter: ['class'] });
  sync();

  // Replace the keyboard list in the start overlay with a touch hint.
  var keys = document.getElementById('keys');
  if (keys) {
    var hint = el('div', '', null,
      'On-screen controls appear during a race. Choose a layout under Touch controls. ' +
      'Tap the plates on the menu to choose.');
    hint.id = 'touch-hint';
    keys.parentNode.insertBefore(hint, keys.nextSibling);
  }

  // Never leave a key held when the page loses focus or is hidden.
  window.addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', function () { if (document.hidden) releaseAll(); });
  // Block long-press menus and double-tap zoom on the controls.
  layer.addEventListener('contextmenu', function (e) { e.preventDefault(); });
})();
