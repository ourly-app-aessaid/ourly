(function () {
  var L = localStorage.lang || ((navigator.language || 'en').slice(0, 2)); if (['ar', 'en', 'fr'].indexOf(L) < 0) L = 'en';
  function show(l) { ['ar', 'en', 'fr'].forEach(function (c) { var a = document.getElementById(c); if (a) a.hidden = c !== l; }); document.querySelectorAll('.lg button').forEach(function (b) { b.className = b.getAttribute('data-l') === l ? 'on' : ''; }); document.documentElement.lang = l; document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'; }
  document.querySelectorAll('.lg button').forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-l')); }); });
  show(L);
  document.querySelectorAll('form').forEach(function (f) { f.addEventListener('submit', function (e) { e.preventDefault(); var m = f.querySelector('.msg'); m.textContent = '...';
    fetch('/api/account/delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: f.email.value, password: f.password.value }) }).then(function (r) { return r.json(); }).then(function (j) {
      if (j.ok) { m.style.color = '#1e8e3e'; m.textContent = f.getAttribute('data-ok'); f.password.value = ''; } else { m.style.color = '#c0392b'; m.textContent = j.error === 'rate' ? f.getAttribute('data-rate') : j.error === 'owner' ? 'This account cannot be deleted here.' : f.getAttribute('data-bad'); }
    }).catch(function () { m.style.color = '#c0392b'; m.textContent = f.getAttribute('data-net'); }); }); });
})();
