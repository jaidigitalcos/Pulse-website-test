/* Cardiff Plumbing & Heating — Test Site. Shared script. */
(function () {
  'use strict';
  document.documentElement.classList.add('js');

  /* ---- Mobile navigation (hamburger) ---- */
  var toggle = document.querySelector('.nav-toggle');
  var list = document.getElementById('site-nav');
  if (toggle && list) {
    var setOpen = function (open) {
      list.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.textContent = open ? 'Close' : 'Menu';
    };
    toggle.addEventListener('click', function () { setOpen(!list.classList.contains('open')); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && list.classList.contains('open')) { setOpen(false); toggle.focus(); }
    });
  }

  /* ---- Enquiry form (contact.html only) ----
     HOW THE FORM IS WIRED (test site, no server, no database):
     1. On submit the fields are validated in the browser (names, valid email,
        message are required; phone/postcode checked only if filled in).
     2. A valid enquiry gets a reference like CPH-20260101-ABC1 and is saved to
        localStorage under the key "cphTestEnquiries" (visible in the thank-you
        panel on screen).
     3. The thank-you panel shows the saved details plus an "Email this enquiry"
        mailto: link addressed to pulsemusebot@gmail.com with the enquiry
        pre-filled. The visitor's email app sends it - nothing is sent silently.
     Nothing leaves the browser until the visitor presses that email link. */
  var form = document.getElementById('enquiry-form');
  if (!form) { return; }

  var TO = 'pulsemusebot@gmail.com';
  var STORE = 'cphTestEnquiries';
  var thanks = document.getElementById('thanks');
  var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var phoneRe = /^[0-9 +()\-]{7,20}$/;
  var postcodeRe = /^[A-Za-z]{1,2}[0-9][A-Za-z0-9]?\s*[0-9][A-Za-z]{2}$/;

  var rules = {
    firstName: function (v) { return v.trim().length > 0; },
    lastName: function (v) { return v.trim().length > 0; },
    email: function (v) { return emailRe.test(v.trim()); },
    phone: function (v) { return v.trim() === '' || phoneRe.test(v.trim()); },
    postcode: function (v) { return v.trim() === '' || postcodeRe.test(v.trim()); },
    service: function (v) { return v !== ''; },
    message: function (v) { return v.trim().length >= 10; }
  };

  function check(name) {
    var el = form.elements[name];
    var ok = rules[name](el.value);
    var wrap = el.closest('.field');
    wrap.classList.toggle('invalid', !ok);
    el.setAttribute('aria-invalid', ok ? 'false' : 'true');
    return ok;
  }

  Object.keys(rules).forEach(function (n) {
    var el = form.elements[n];
    el.addEventListener('blur', function () { check(n); });
    /* Re-check as the visitor edits an invalid field, so its error clears before
       they reach the button (otherwise the layout shifts under the click). */
    var live = function () { if (el.closest('.field').classList.contains('invalid')) { check(n); } };
    el.addEventListener('input', live);
    el.addEventListener('change', live);
  });

  function makeRef() {
    var d = new Date();
    var p = function (x) { return String(x).padStart(2, '0'); };
    var rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
    return 'CPH-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + rnd;
  }

  function save(rec) {
    try {
      var all = JSON.parse(localStorage.getItem(STORE) || '[]');
      all.push(rec);
      localStorage.setItem(STORE, JSON.stringify(all));
      return true;
    } catch (e) { return false; }
  }

  function setText(id, text) { document.getElementById(id).textContent = text; }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var firstBad = null;
    Object.keys(rules).forEach(function (n) {
      if (!check(n) && !firstBad) { firstBad = form.elements[n]; }
    });
    if (firstBad) { firstBad.focus(); return; }

    var f = form.elements;
    var rec = {
      ref: makeRef(),
      submitted: new Date().toISOString(),
      firstName: f.firstName.value.trim(),
      lastName: f.lastName.value.trim(),
      email: f.email.value.trim(),
      phone: f.phone.value.trim(),
      postcode: f.postcode.value.trim().toUpperCase(),
      service: f.service.value,
      message: f.message.value.trim()
    };
    var saved = save(rec);

    var body = 'Test enquiry ' + rec.ref + '\n\n' +
      'Name: ' + rec.firstName + ' ' + rec.lastName + '\n' +
      'Email: ' + rec.email + '\n' +
      'Phone: ' + (rec.phone || 'not given') + '\n' +
      'Postcode: ' + (rec.postcode || 'not given') + '\n' +
      'Service: ' + rec.service + '\n\n' + rec.message;
    var href = 'mailto:' + TO + '?subject=' + encodeURIComponent('Website enquiry ' + rec.ref + ' - ' + rec.service) +
      '&body=' + encodeURIComponent(body);

    setText('t-ref', rec.ref);
    setText('t-name', rec.firstName + ' ' + rec.lastName);
    setText('t-email', rec.email);
    setText('t-phone', rec.phone || 'Not given');
    setText('t-postcode', rec.postcode || 'Not given');
    setText('t-service', rec.service);
    setText('t-message', rec.message);
    setText('t-store', saved
      ? 'Saved in this browser (localStorage key "' + STORE + '").'
      : 'Could not save in this browser (storage blocked) - please use the email button.');
    document.getElementById('t-mailto').setAttribute('href', href);

    form.hidden = true;
    thanks.hidden = false;
    thanks.setAttribute('tabindex', '-1');
    thanks.focus();
    thanks.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  document.getElementById('another').addEventListener('click', function () {
    form.reset();
    form.querySelectorAll('.field').forEach(function (w) { w.classList.remove('invalid'); });
    form.hidden = false;
    thanks.hidden = true;
    form.elements.firstName.focus();
  });
})();
