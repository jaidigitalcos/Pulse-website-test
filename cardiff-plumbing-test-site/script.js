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
     HOW THE FORM IS WIRED (test site, no server of our own):
     1. Endpoint: Formspree free plan, https://formspree.io/f/xbgoezvr (the
        form's action attribute; a public form URL by design).
     2. Fields are validated in the browser first (names, valid email, service
        and a message of 10+ characters are required).
     3. AJAX: a valid form is POSTed with fetch() (Accept: application/json) so
        the visitor stays on our own thank-you panel and is not redirected to
        Formspree. Hidden fields: _subject, _replyto (copied from the visitor's
        email so replies go to them) and the _gotcha spam honeypot.
     4. On success the thank-you panel says the enquiry was sent, and a copy is
        saved to localStorage ("cphTestEnquiries") as a backup.
     5. On failure (network or Formspree error) the panel says it was NOT sent
        and shows a mailto: fallback to pulsemusebot@gmail.com with the enquiry
        pre-filled. The localStorage copy is saved only if the visitor uses that
        mailto button. */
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

  var ENDPOINT = form.getAttribute('action');
  var heading = thanks.querySelector('h2');
  var sending = false;

  function show(rec, ok) {
    heading.textContent = ok ? 'Thanks, we received your enquiry' : 'We could not send your enquiry automatically';
    setText('t-ref', rec.ref);
    setText('t-name', rec.firstName + ' ' + rec.lastName);
    setText('t-email', rec.email);
    setText('t-phone', rec.phone || 'Not given');
    setText('t-postcode', rec.postcode || 'Not given');
    setText('t-service', rec.service);
    setText('t-message', rec.message);
    setText('t-status', ok
      ? 'Your enquiry has been sent to Cardiff Plumbing & Heating (test site). We will reply to the email address you gave. Quote this reference if you get in touch.'
      : 'Sorry, something went wrong and your enquiry has not been sent yet.');
    document.getElementById('t-fallback').hidden = ok;
    form.hidden = true;
    thanks.hidden = false;
    thanks.setAttribute('tabindex', '-1');
    thanks.focus();
    thanks.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) { return; }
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
    f._replyto.value = rec.email;

    var body = 'Test enquiry ' + rec.ref + '\n\n' +
      'Name: ' + rec.firstName + ' ' + rec.lastName + '\n' +
      'Email: ' + rec.email + '\n' +
      'Phone: ' + (rec.phone || 'not given') + '\n' +
      'Postcode: ' + (rec.postcode || 'not given') + '\n' +
      'Service: ' + rec.service + '\n\n' + rec.message;
    var mail = document.getElementById('t-mailto');
    mail.setAttribute('href', 'mailto:' + TO + '?subject=' +
      encodeURIComponent('Website enquiry ' + rec.ref + ' - ' + rec.service) +
      '&body=' + encodeURIComponent(body));
    mail.onclick = function () { save(rec); };

    var btn = form.querySelector('button[type=submit]');
    sending = true; btn.disabled = true; btn.textContent = 'Sending…';

    fetch(ENDPOINT, { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' } })
      .then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } save(rec); show(rec, true); })
      .catch(function () { show(rec, false); })
      .then(function () { sending = false; btn.disabled = false; btn.textContent = 'Send enquiry'; });
  });

  document.getElementById('another').addEventListener('click', function () {
    form.reset();
    form.querySelectorAll('.field').forEach(function (w) { w.classList.remove('invalid'); });
    form.hidden = false;
    thanks.hidden = true;
    form.elements.firstName.focus();
  });
})();
