(function () {
  if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) { location.replace('/app'); return; }
  var T = {
    ar: { tag: 'مساحتكما الخاصة، مهما بعدت المسافة', dl: 'تحميل للأندرويد (APK)', dls: 'حجمه صغير. قد يطلب هاتفك السماح بالتثبيت من هذا المصدر.', web: 'افتح في المتصفح', fh: 'ماذا تجد فيه',
      feat: [['💬', 'محادثة خاصة بينكما: نص وملصقات ورسائل صوتية'], ['🎮', 'ألعاب لشخصين: إكس أو، أربعة في صف، ذاكرة، كلمات والمزيد'], ['💌', 'تعبيرات سريعة وهدايا بصندوق مفاجأة 🎁'], ['❓', 'سؤال اليوم لكما معًا'], ['⏳', 'عدّاد اللقاء والوقت المحلي عند كل واحد منكما'], ['🔥', 'سلسلة أيام متتالية وشارة اكتمال اليوم'], ['✍️', 'الكتابة والرسم مباشرة على شاشة الطرف الآخر']],
      ih: 'طريقة التثبيت', steps: [['أندرويد (الأسهل)', ['اضغط زر التحميل أعلاه', 'افتح الملف بعد التحميل', 'اسمح بالتثبيت من هذا المصدر عند الطلب، ثم ثبّت']], ['أندرويد (من المتصفح)', ['افتح الموقع في Chrome', 'القائمة ⋮ ثم «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»']], ['آيفون', ['افتح الموقع في Safari', 'اضغط زر المشاركة', 'اختر «إضافة إلى الشاشة الرئيسية»']]],
      ph: 'خصوصيتكما أولاً', pt: 'لا يوجد خلاصة عامة. تربطان حسابيكما برمز خاص فقط، ولا يرى محادثتكما أحد غيركما.' },
    en: { tag: 'Your private space, however far apart', dl: 'Download for Android (APK)', dls: 'Small file. Your phone may ask you to allow installs from this source.', web: 'Open in browser', fh: 'What is inside',
      feat: [['💬', 'Private chat for two: text, stickers, voice notes'], ['🎮', 'Two-player games: tic-tac-toe, connect four, memory, word games and more'], ['💌', 'Quick expressions and gifts in a surprise box 🎁'], ['❓', 'A daily question for both of you'], ['⏳', 'Countdown to your next meeting and each other\'s local time'], ['🔥', 'Daily streak and a completeness badge'], ['✍️', 'Write or draw live on your partner\'s screen']],
      ih: 'How to install', steps: [['Android (easiest)', ['Tap the download button above', 'Open the file when it finishes', 'Allow installs from this source if asked, then install']], ['Android (from the browser)', ['Open this site in Chrome', 'Menu ⋮ then "Install app" or "Add to Home screen"']], ['iPhone', ['Open this site in Safari', 'Tap the Share button', 'Choose "Add to Home Screen"']]],
      ph: 'Your privacy comes first', pt: 'There is no public feed. You connect only with a private code, and nobody else can see your chat.' },
    fr: { tag: 'Votre espace privé, même à distance', dl: 'Télécharger pour Android (APK)', dls: 'Petit fichier. Votre téléphone peut demander d\'autoriser l\'installation depuis cette source.', web: 'Ouvrir dans le navigateur', fh: 'Ce que vous y trouverez',
      feat: [['💬', 'Discussion privée à deux : texte, stickers, messages vocaux'], ['🎮', 'Jeux à deux : morpion, puissance 4, memory, jeux de mots et plus'], ['💌', 'Expressions rapides et cadeaux dans une boîte surprise 🎁'], ['❓', 'Une question du jour pour vous deux'], ['⏳', 'Compte à rebours avant les retrouvailles et heure locale de chacun'], ['🔥', 'Série de jours et badge de complétude'], ['✍️', 'Écrire ou dessiner en direct sur l\'écran de l\'autre']],
      ih: 'Comment installer', steps: [['Android (le plus simple)', ['Touchez le bouton de téléchargement ci-dessus', 'Ouvrez le fichier une fois téléchargé', 'Autorisez l\'installation depuis cette source si demandé, puis installez']], ['Android (depuis le navigateur)', ['Ouvrez ce site dans Chrome', 'Menu ⋮ puis « Installer l\'application » ou « Ajouter à l\'écran d\'accueil »']], ['iPhone', ['Ouvrez ce site dans Safari', 'Touchez le bouton Partager', 'Choisissez « Sur l\'écran d\'accueil »']]],
      ph: 'Votre vie privée d\'abord', pt: 'Pas de fil public. Vous vous connectez uniquement avec un code privé, et personne d\'autre ne voit votre discussion.' }
  };
  var lang = localStorage.lang; if (!T[lang]) lang = (navigator.language || 'ar').slice(0, 2); if (!T[lang]) lang = 'ar';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function draw() {
    var t = T[lang]; document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.getElementById('lg').innerHTML = ['ar', 'en', 'fr'].map(function (c) { return '<button data-l="' + c + '" class="' + (c === lang ? 'on' : '') + '">' + c.toUpperCase() + '</button>'; }).join('');
    ['tag', 'dls', 'web', 'fh', 'ih', 'ph', 'pt'].forEach(function (k) { var id = k === 'fh' ? 'fh' : k; document.getElementById(id).textContent = t[k]; });
    document.getElementById('dlt').textContent = t.dl;
    document.getElementById('dl').style.display = IOS ? 'none' : ''; document.getElementById('dls').style.display = IOS ? 'none' : '';
    document.getElementById('feat').innerHTML = t.feat.map(function (f) { return '<li><i>' + f[0] + '</i><span>' + esc(f[1]) + '</span></li>'; }).join('');
    var st = t.steps.slice(); if (IOS) st.unshift(st.pop());
    document.getElementById('steps').innerHTML = st.map(function (s) { return '<div class="step"><b>' + esc(s[0]) + '</b><ol>' + s[1].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></div>'; }).join('');
  }
  document.getElementById('lg').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; lang = b.dataset.l; localStorage.lang = lang; draw(); });
  draw();
})();
