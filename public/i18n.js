'use strict';
// All user-facing text + content banks. Languages: ar (default, RTL), en, fr.
window.APP_NAME = { ar: 'AR Cheriki', en: 'AR Cheriki', fr: 'AR Cheriki' }; // 

const STR = {
ar: {
  tagline: 'مساحتكما الخاصة، مهما بعدت المسافة', start: 'ابدأ', name: 'اسمك', iam: 'أنا', male: 'رجل', female: 'امرأة', language: 'اللغة',
  create: 'إنشاء حسابي', home: 'الرئيسية', express: 'تعبير', games: 'ألعاب', shop: 'المتجر', me: 'أنا',
  myCode: 'رمزك الخاص', myCodeHint: 'أعطِ هذا الرمز لشريكك فقط. لا يراه أحد غيرك.', copy: 'نسخ', copied: 'تم النسخ',
  partnerCode: 'رمز الشريك', enterCode: 'أدخل رمز شريكك أو صديقك', relation: 'العلاقة', couple: 'زوجان / شريكان', friends: 'أصدقاء مقرّبون',
  connect: 'إرسال طلب الربط', wants: 'يريد الربط معك', accept: 'قبول', decline: 'رفض', waiting: 'بانتظار موافقة', cancel: 'إلغاء',
  notFound: 'الرمز غير صحيح', taken: 'هذا الحساب مرتبط بالفعل', rate: 'محاولات كثيرة، انتظر قليلًا', private: 'خصوصية تامة: أنتما فقط من يرى كل شيء هنا.',
  online: 'متصل الآن', lastSeen: 'آخر ظهور', ago: (s) => s, never: 'لم يظهر بعد', localTime: 'الوقت المحلي', you: 'أنت',
  streak: 'أيام متتالية', badge: 'اكتمال اليوم', today: 'اليوم', thinking: 'أفكر فيك 💗', thinkingSent: 'وصلته لمسة التفكير', thinkingGot: 'يفكر فيك الآن',
  countdown: 'العدّ التنازلي للقاء', setDate: 'حدّد موعد اللقاء', days: 'يوم', hours: 'ساعة', minutes: 'دقيقة', meetNow: 'حان وقت اللقاء 🎉', clear: 'مسح',
  daily: 'سؤال اليوم', dailyAnswer: 'اكتب إجابتك', send: 'إرسال', dailyWait: 'بانتظار إجابة شريكك', dailyBoth: 'أجبتما معًا!', dailyReveal: 'ستظهر الإجابتان معًا عندما يجيب الاثنان', yourAnswer: 'إجابتك', theirAnswer: 'إجابته',
  miss: 'اشتقت لك', duas: 'أدعية', stickers: 'ملصقات', locked: 'مقفل', sentOk: 'أُرسلت', lastMsg: 'آخر رسالة', noMsgs: 'لا شيء بعد',
  g_ludo: 'لودو (باتشيسي)', d_ludo: 'نردان وأربع قطع لكل لاعب', roll: 'ارمِ النرد', ludoPick: 'اختر نردًا ثم قطعة', ludoNone: 'لا حركة ممكنة', ludoSixes: 'ثلاث أزواج متتالية: يضيع الدور', ludoCap: 'أُخذت قطعة!', ludoHome: 'وصلت',
  here: '{n} موجود الآن', openPref: 'أخبر شريكي عند فتحي التطبيق أو لعبة', openPrefHint: 'يصله إشعار بسيط فقط. لا تُرسل أي بيانات أخرى.',
  gameWait: '{n} ينتظرك داخل لعبة {g}', joinGame: 'انضم',
  tapDie: 'اضغط على النرد لترميه',
  playing: 'ألعابكما', yourTurn: 'دورك', theirTurn: 'دوره', win: 'فزت! 🎉', lose: 'فاز شريكك', draw: 'تعادل', again: 'جولة جديدة', score: 'النتيجة', back: 'رجوع',
  g_xo: 'إكس أو', g_rps: 'حجر ورقة مقص', g_c4: 'أربعة في صف', g_memory: 'لعبة الذاكرة', g_word: 'خمّن الكلمة', g_quiz: 'كم تعرفني؟', g_draw: 'رسم مشترك',
  d_xo: 'كلاسيكية', d_rps: 'تختاران ثم تظهر النتيجة', d_c4: 'أسقط الأقراص', d_memory: 'اقلبا البطاقات بالتناوب', d_word: 'واحد يضع كلمة والآخر يخمّن', d_quiz: 'خمّن إجابات شريكك', d_draw: 'لوحة واحدة لكما',
  rock: 'حجر', paper: 'ورقة', scissors: 'مقص', revealing: 'جارٍ الكشف...', chosenWait: 'اخترت. بانتظار شريكك...', pick: 'اختر',
  setWord: 'اكتب كلمة ليخمّنها شريكك', setWordBtn: 'تثبيت الكلمة', waitWord: 'شريكك يختار كلمة...', guessLetter: 'خمّن حرفًا', wordWas: 'الكلمة كانت', wrong: 'أخطاء',
  quizIntro: 'أجب عن نفسك ثم خمّن ما أجاب به شريكك', mineQ: 'إجابتي أنا', guessQ: 'تخمين إجابته', next: 'التالي', quizWait: 'بانتظار إنهاء شريكك', quizResult: 'النتيجة', youGuessed: 'خمّنتَ', heSaid: 'قال', correct: 'صحيح',
  undo: 'تراجع', wipe: 'مسح الكل',
  shopTitle: 'المتجر', coins: 'عملات', buy: 'شراء', owned: 'مملوك', needCoins: 'لا تكفي العملات', coinPacks: 'حزم العملات', testPay: '',
  watchAd: 'شاهد إعلانًا مكافئًا', adPremium: 'وقت مميز ساعة واحدة (بلا إعلانات + كل الملصقات)', adStickers: 'ملصقات إضافية لمدة 24 ساعة', premiumOn: 'الوقت المميز فعّال', leftTime: 'متبقٍ',
  adTitle: 'إعلان', adBody: 'شاهد الإعلان لتحصل على المكافأة', adWait: 'انتظر', adClaim: 'احصل على المكافأة', testBanner: 'إعلان', adSpace: 'مساحة إعلانية',
  settings: 'الإعدادات', unlink: 'فك الربط', unlinkSure: 'فك الربط نهائيًا؟ يُحذف كل شيء مشترك.', save: 'حفظ', stubNote: '',
  partnerWord: 'شريكك', husbandNote: '', inviteHint: 'يحتاج شريكك إلى تثبيت التطبيق وإنشاء حساب ليحصل على رمزه.', coinsEarned: '+20 عملة لاكتمال اليوم',
  catexpr: 'رسالة', catdua: 'دعاء', cattap: 'لمسة', catdaily: 'سؤال', catgame: 'لعبة',
},
en: {
  tagline: 'Your private space, however far apart', start: 'Start', name: 'Your name', iam: 'I am', male: 'a man', female: 'a woman', language: 'Language',
  create: 'Create my account', home: 'Home', express: 'Express', games: 'Games', shop: 'Shop', me: 'Me',
  myCode: 'Your private code', myCodeHint: 'Give this code only to your partner. Nobody else sees it.', copy: 'Copy', copied: 'Copied',
  partnerCode: "Partner's code", enterCode: "Enter your partner's or friend's code", relation: 'Relationship', couple: 'Couple / partners', friends: 'Close friends',
  connect: 'Send link request', wants: 'wants to connect with you', accept: 'Accept', decline: 'Decline', waiting: 'Waiting for approval from', cancel: 'Cancel',
  notFound: 'Code not found', taken: 'That account is already linked', rate: 'Too many tries, wait a bit', private: 'Fully private: only the two of you see anything here.',
  online: 'Online now', lastSeen: 'Last seen', never: 'Not seen yet', localTime: 'Local time', you: 'You',
  streak: 'day streak', badge: "Today's completeness", today: 'Today', thinking: 'Thinking of you 💗', thinkingSent: 'Your thought was sent', thinkingGot: 'is thinking of you',
  countdown: 'Countdown to meeting', setDate: 'Set meeting date', days: 'd', hours: 'h', minutes: 'm', meetNow: "It's meeting time 🎉", clear: 'Clear',
  daily: 'Daily question', dailyAnswer: 'Write your answer', send: 'Send', dailyWait: 'Waiting for your partner', dailyBoth: 'You both answered!', dailyReveal: 'Answers appear together once you both answer', yourAnswer: 'Your answer', theirAnswer: 'Their answer',
  miss: 'Miss you', duas: 'Duas', stickers: 'Stickers', locked: 'Locked', sentOk: 'Sent', lastMsg: 'Latest', noMsgs: 'Nothing yet',
  g_ludo: 'Ludo (Parchisi)', d_ludo: 'Two dice and 4 tokens each', roll: 'Roll the dice', ludoPick: 'Pick a die, then a token', ludoNone: 'no move possible', ludoSixes: 'three doubles: turn lost', ludoCap: 'token captured!', ludoHome: 'Home',
  here: '{n} is here now', openPref: 'Tell my partner when I open the app or a game', openPrefHint: 'They only get a simple notice. No other data is shared.',
  gameWait: '{n} is waiting for you in {g}', joinGame: 'Join',
  tapDie: 'Tap the die to roll',
  playing: 'Your games', yourTurn: 'Your turn', theirTurn: 'Their turn', win: 'You won! 🎉', lose: 'Your partner won', draw: 'Draw', again: 'New round', score: 'Score', back: 'Back',
  g_xo: 'Tic-tac-toe', g_rps: 'Rock paper scissors', g_c4: 'Connect 4', g_memory: 'Memory match', g_word: 'Word guess', g_quiz: 'How well do you know me?', g_draw: 'Shared drawing',
  d_xo: 'The classic', d_rps: 'Both pick, then reveal', d_c4: 'Drop the discs', d_memory: 'Flip cards in turns', d_word: 'One sets a word, one guesses', d_quiz: "Guess your partner's answers", d_draw: 'One canvas for both',
  rock: 'Rock', paper: 'Paper', scissors: 'Scissors', revealing: 'Revealing...', chosenWait: 'Picked. Waiting for your partner...', pick: 'Pick',
  setWord: 'Write a word for your partner to guess', setWordBtn: 'Lock word', waitWord: 'Your partner is choosing a word...', guessLetter: 'Guess a letter', wordWas: 'The word was', wrong: 'Misses',
  quizIntro: 'Answer about yourself, then guess your partner\'s answer', mineQ: 'My answer', guessQ: 'My guess for them', next: 'Next', quizWait: 'Waiting for your partner to finish', quizResult: 'Result', youGuessed: 'You guessed', heSaid: 'They said', correct: 'Correct',
  undo: 'Undo', wipe: 'Clear all',
  shopTitle: 'Shop', coins: 'coins', buy: 'Buy', owned: 'Owned', needCoins: 'Not enough coins', coinPacks: 'Coin packs', testPay: '',
  watchAd: 'Watch a rewarded ad', adPremium: '1-hour premium (no ads + all stickers)', adStickers: 'Bonus stickers for 24 hours', premiumOn: 'Premium window active', leftTime: 'left',
  adTitle: 'Ad', adBody: 'Watch the ad to get your reward', adWait: 'Wait', adClaim: 'Claim reward', testBanner: 'Ad', adSpace: 'Ad space',
  settings: 'Settings', unlink: 'Unlink', unlinkSure: 'Unlink for good? Everything shared is deleted.', save: 'Save', stubNote: 'Prototype: ads and payments are fake.',
  partnerWord: 'Your partner', inviteHint: 'Your partner needs to install the app and create an account to get their code.', coinsEarned: '+20 coins for a complete day',
  catexpr: 'Message', catdua: 'Dua', cattap: 'Tap', catdaily: 'Question', catgame: 'Game',
},
fr: {
  tagline: 'Votre espace privé, même à distance', start: 'Commencer', name: 'Votre prénom', iam: 'Je suis', male: 'un homme', female: 'une femme', language: 'Langue',
  create: 'Créer mon compte', home: 'Accueil', express: 'Exprimer', games: 'Jeux', shop: 'Boutique', me: 'Moi',
  myCode: 'Votre code privé', myCodeHint: "Donnez ce code uniquement à votre partenaire. Personne d'autre ne le voit.", copy: 'Copier', copied: 'Copié',
  partnerCode: 'Code du partenaire', enterCode: "Entrez le code de votre partenaire ou ami(e)", relation: 'Relation', couple: 'Couple / conjoints', friends: 'Amis proches',
  connect: 'Envoyer la demande', wants: 'veut se lier à vous', accept: 'Accepter', decline: 'Refuser', waiting: "En attente de l'accord de", cancel: 'Annuler',
  notFound: 'Code introuvable', taken: 'Ce compte est déjà lié', rate: 'Trop d\'essais, patientez', private: 'Totalement privé : vous deux seulement voyez tout ici.',
  online: 'En ligne', lastSeen: 'Vu', never: 'Pas encore vu', localTime: 'Heure locale', you: 'Vous',
  streak: 'jours d\'affilée', badge: 'Complétion du jour', today: "Aujourd'hui", thinking: 'Je pense à toi 💗', thinkingSent: 'Votre pensée est envoyée', thinkingGot: 'pense à vous',
  countdown: 'Compte à rebours des retrouvailles', setDate: 'Fixer la date', days: 'j', hours: 'h', minutes: 'min', meetNow: "C'est le moment de se retrouver 🎉", clear: 'Effacer',
  daily: 'Question du jour', dailyAnswer: 'Écrivez votre réponse', send: 'Envoyer', dailyWait: 'En attente de votre partenaire', dailyBoth: 'Vous avez répondu tous les deux !', dailyReveal: 'Les réponses apparaissent ensemble quand vous avez répondu', yourAnswer: 'Votre réponse', theirAnswer: 'Sa réponse',
  miss: 'Tu me manques', duas: 'Duas', stickers: 'Stickers', locked: 'Verrouillé', sentOk: 'Envoyé', lastMsg: 'Dernier', noMsgs: 'Rien pour l\'instant',
  g_ludo: 'Ludo (Parchis)', d_ludo: 'Deux dés et 4 pions chacun', roll: 'Lancer le dé', ludoPick: 'Choisissez un dé, puis un pion', ludoNone: 'aucun coup possible', ludoSixes: 'trois doubles : tour perdu', ludoCap: 'pion capturé !', ludoHome: 'Arrivés',
  here: '{n} est là', openPref: 'Prévenir mon/ma partenaire quand j\'ouvre l\'app ou un jeu', openPrefHint: 'Il/elle reçoit seulement une notification simple. Aucune autre donnée n\'est partagée.',
  gameWait: '{n} t\'attend dans {g}', joinGame: 'Rejoindre',
  tapDie: 'Touchez le dé pour lancer',
  playing: 'Vos jeux', yourTurn: 'À vous', theirTurn: 'À lui/elle', win: 'Gagné ! 🎉', lose: 'Votre partenaire a gagné', draw: 'Égalité', again: 'Nouvelle manche', score: 'Score', back: 'Retour',
  g_xo: 'Morpion', g_rps: 'Pierre feuille ciseaux', g_c4: 'Puissance 4', g_memory: 'Memory', g_word: 'Devine le mot', g_quiz: 'Me connais-tu bien ?', g_draw: 'Dessin partagé',
  d_xo: 'Le classique', d_rps: 'Choisissez, puis révélation', d_c4: 'Lâchez les jetons', d_memory: 'Retournez les cartes à tour de rôle', d_word: 'L\'un choisit un mot, l\'autre devine', d_quiz: 'Devinez les réponses de l\'autre', d_draw: 'Une toile pour deux',
  rock: 'Pierre', paper: 'Feuille', scissors: 'Ciseaux', revealing: 'Révélation...', chosenWait: 'Choisi. En attente du partenaire...', pick: 'Choisir',
  setWord: 'Écrivez un mot à deviner', setWordBtn: 'Valider le mot', waitWord: 'Votre partenaire choisit un mot...', guessLetter: 'Devinez une lettre', wordWas: 'Le mot était', wrong: 'Erreurs',
  quizIntro: 'Répondez pour vous, puis devinez la réponse de l\'autre', mineQ: 'Ma réponse', guessQ: 'Mon pari pour lui/elle', next: 'Suivant', quizWait: 'En attente que l\'autre termine', quizResult: 'Résultat', youGuessed: 'Vous avez deviné', heSaid: 'Réponse', correct: 'Correct',
  undo: 'Annuler', wipe: 'Tout effacer',
  shopTitle: 'Boutique', coins: 'pièces', buy: 'Acheter', owned: 'Possédé', needCoins: 'Pas assez de pièces', coinPacks: 'Packs de pièces', testPay: '',
  watchAd: 'Regarder une pub récompensée', adPremium: 'Premium 1 h (sans pub + tous les stickers)', adStickers: 'Stickers bonus pendant 24 h', premiumOn: 'Fenêtre premium active', leftTime: 'restant',
  adTitle: 'Pub', adBody: 'Regardez la pub pour recevoir votre récompense', adWait: 'Patientez', adClaim: 'Récupérer la récompense', testBanner: 'Pub', adSpace: 'Espace publicitaire',
  settings: 'Réglages', unlink: 'Délier', unlinkSure: 'Délier définitivement ? Tout le contenu partagé est supprimé.', save: 'Enregistrer', stubNote: 'Prototype : pubs et paiements factices.',
  partnerWord: 'Votre partenaire', inviteHint: 'Votre partenaire doit installer l\'app et créer un compte pour obtenir son code.', coinsEarned: '+20 pièces pour une journée complète',
  catexpr: 'Message', catdua: 'Dua', cattap: 'Geste', catdaily: 'Question', catgame: 'Jeu',
},
};

// Partner term. g = partner gender, type = couple|friends
function TERM(lang, g, type) {
  const f = g === 'f';
  if (lang === 'ar') return type === 'couple' ? (f ? 'زوجتي' : 'زوجي') : (f ? 'صديقتي' : 'صديقي');
  if (lang === 'fr') return type === 'couple' ? (f ? 'ma femme' : 'mon mari') : (f ? 'mon amie' : 'mon ami');
  return type === 'couple' ? (f ? 'my wife' : 'my husband') : 'my friend';
}
// ctx: {term, f: receiver female, from: sender female}
const MISS = {
ar: [
  (c) => `اشتقت ${c.f ? 'لكِ' : 'لك'} يا ${c.term}، أين ${c.f ? 'أنتِ' : 'أنت'}؟`,
  (c) => `أنا ${c.from ? 'مشتاقة' : 'مشتاق'} ${c.f ? 'إليكِ' : 'إليك'} كثيرًا يا ${c.term} 💕`,
  (c) => `وحشتني ضحكت${c.f ? 'كِ' : 'ك'} يا ${c.term}`,
  (c) => `صباح الخير يا ${c.term}، يوم${c.f ? 'كِ' : 'ك'} سعيد ☀️`,
  (c) => `تصبح${c.f ? 'ين' : ''} على خير يا ${c.term} 🌙`,
  (c) => `أفكر ${c.f ? 'فيكِ' : 'فيك'} الآن يا ${c.term}`,
  (c) => `أنا ${c.from ? 'فخورة' : 'فخور'} ${c.f ? 'بكِ' : 'بك'} يا ${c.term}`,
  (c) => `متى نلتقي يا ${c.term}؟ لا أطيق الانتظار`,
],
en: [
  (c) => `I miss you so much, ${c.term}. Where are you?`,
  (c) => `My heart is with you, ${c.term} 💕`,
  (c) => `I miss your laugh, ${c.term}`,
  (c) => `Good morning, ${c.term}. Have a lovely day ☀️`,
  (c) => `Good night, ${c.term} 🌙`,
  (c) => `Thinking of you right now, ${c.term}`,
  (c) => `I'm so proud of you, ${c.term}`,
  (c) => `When do we meet, ${c.term}? I can't wait`,
],
fr: [
  (c) => `Tu me manques tellement, ${c.term}. Où es-tu ?`,
  (c) => `Mon cœur est avec toi, ${c.term} 💕`,
  (c) => `Ton rire me manque, ${c.term}`,
  (c) => `Bonjour, ${c.term}. Belle journée à toi ☀️`,
  (c) => `Bonne nuit, ${c.term} 🌙`,
  (c) => `Je pense à toi en ce moment, ${c.term}`,
  (c) => `Je suis ${c.from ? 'fière' : 'fier'} de toi, ${c.term}`,
  (c) => `Quand se voit-on, ${c.term} ? J'ai hâte`,
],
};
// Duas are always shown in Arabic (gendered), with a translation line.
const DUAS = [
  { ar: (c) => `اللهم احفظ${c.f ? 'ها' : 'ه'} بعينك التي لا تنام`, en: 'O Allah, protect them with Your eye that never sleeps', fr: 'Ô Allah, protège-le/la de Ton œil qui ne dort jamais' },
  { ar: () => 'اللهم اجمع بيننا على خير في أقرب وقت', en: 'O Allah, bring us together in goodness very soon', fr: 'Ô Allah, réunis-nous dans le bien très bientôt' },
  { ar: (c) => `حفظ${c.f ? 'كِ' : 'ك'} الله ورعا${c.f ? 'كِ' : 'ك'}`, en: 'May Allah keep you safe and watch over you', fr: 'Qu\'Allah te garde et veille sur toi' },
  { ar: () => 'اللهم بارك لنا في أيامنا ويسّر لنا اللقاء', en: 'O Allah, bless our days and ease our meeting', fr: 'Ô Allah, bénis nos jours et facilite nos retrouvailles' },
  { ar: (c) => `اللهم اشرح صدر${c.f ? 'ها' : 'ه'} ويسّر أمر${c.f ? 'ها' : 'ه'}`, en: 'O Allah, open their heart and ease their affairs', fr: 'Ô Allah, apaise son cœur et facilite ses affaires' },
  { ar: (c) => `جزاك${c.f ? 'ِ' : ''} الله خيرًا وبارك الله ${c.f ? 'فيكِ' : 'فيك'}`, en: 'May Allah reward you with goodness and bless you', fr: 'Qu\'Allah te récompense et te bénisse' },
];
const STICKERS = { heart: '❤️', kiss: '😘', hug: '🤗', moon: '🌙', star: '⭐', sparkle: '✨', sun: '☀️', flower: '🌼', rose: '🌹', bouquet: '💐', tulip: '🌷', bunny: '🐰', cat: '🐱', bear: '🐻', fox: '🦊', panda: '🐼', penguin: '🐧', teddy: '🧸', cake: '🍰', perfume: '🧴', belt: '🥋', necklace: '📿', crown: '👑', ring: '💍' };
const FREE_STICKERS = ['heart', 'kiss', 'hug', 'moon'];
const EXTRA_STICKERS = ['star', 'sparkle', 'sun', 'flower', 'bunny', 'cat', 'fire', 'rainbow', 'cloud', 'butterfly', 'ladybug', 'dove', 'swan', 'unicorn', 'dog', 'koala', 'lion', 'tiger', 'frog', 'chick', 'whale', 'dolphin', 'turtle', 'wink', 'blush', 'cry', 'laugh', 'cool', 'loveeyes', 'sleepy', 'pray', 'party', 'strong', 'clap', 'thumbs', 'peace', 'eyes', 'coffee', 'pizza', 'icecream', 'gift2', 'balloon', 'music', 'plane', 'palm', 'kaaba']; // ad reward (24h) or premium window
// Gifts cost coins per send (1 coin = 1 MAD). Keep prices in sync with server.js
const GIFTS = { heart: 3, rose: 5, tulip: 6, bear: 7, bunny: 7, cat: 7, penguin: 7, fox: 8, panda: 8, cake: 10, bouquet: 12, perfume: 15, teddy: 15, belt: 20, necklace: 25, crown: 30, ring: 40 };
const GIFT_GROUPS = { roses: ['rose', 'tulip', 'bouquet'], hearts: ['heart', 'ring', 'necklace'], animals: ['bear', 'bunny', 'cat', 'penguin', 'fox', 'panda', 'teddy'], more: ['cake', 'perfume', 'belt', 'crown'] };
const GIFT_GROUP_NAMES = { roses: { ar: 'ورود', en: 'Roses', fr: 'Roses' }, hearts: { ar: 'قلوب ومجوهرات', en: 'Hearts & jewellery', fr: 'Cœurs & bijoux' }, animals: { ar: 'حيوانات لطيفة', en: 'Cute animals', fr: 'Animaux mignons' }, more: { ar: 'هدايا أخرى', en: 'More gifts', fr: 'Autres cadeaux' } };
const GIFT_NAMES = {
  ar: { heart: 'قلب', rose: 'وردة', tulip: 'توليب', bear: 'دبدوب لطيف', bunny: 'أرنب', cat: 'قطة', penguin: 'بطريق', fox: 'ثعلب', panda: 'باندا', teddy: 'دمية دب', cake: 'كعكة', bouquet: 'باقة ورد', perfume: 'عطر', belt: 'حزام', necklace: 'قلادة', crown: 'تاج', ring: 'خاتم' },
  en: { heart: 'Heart', rose: 'Rose', tulip: 'Tulip', bear: 'Cute bear', bunny: 'Bunny', cat: 'Cat', penguin: 'Penguin', fox: 'Fox', panda: 'Panda', teddy: 'Teddy', cake: 'Cake', bouquet: 'Bouquet', perfume: 'Perfume', belt: 'Belt', necklace: 'Necklace', crown: 'Crown', ring: 'Ring' },
  fr: { heart: 'Cœur', rose: 'Rose', tulip: 'Tulipe', bear: 'Ourson', bunny: 'Lapin', cat: 'Chat', penguin: 'Pingouin', fox: 'Renard', panda: 'Panda', teddy: 'Nounours', cake: 'Gâteau', bouquet: 'Bouquet', perfume: 'Parfum', belt: 'Ceinture', necklace: 'Collier', crown: 'Couronne', ring: 'Bague' },
};
const FREE_GIFT_EVERY = 5, FREE_GIFT_MAX = 10, BADGE_STEPS = [1, 5, 10, 25, 50];
const BADGE_ICONS = { 1: '🎁', 5: '🥉', 10: '🥈', 25: '🥇', 50: '💎' };
const COIN_PACKS = [{ id: 'p10', coins: 10, mad: 10 }, { id: 'p30', coins: 30, mad: 25 }, { id: 'p60', coins: 60, mad: 45 }, { id: 'p100', coins: 100, mad: 70 }, { id: 'p250', coins: 250, mad: 150 }];
const EXTRA = {
  ar: { gifts: 'هدايا', giftsHint: 'كل هدية تكلّف عملات وتصل لشريكك فورًا', sendGift: 'إرسال', sentGiftTo: 'أُرسلت الهدية', mad: 'درهم', buyCoins: 'شراء عملات', mockPay: '', mockNote: '', approve: 'موافقة', payFailed: 'لم يكتمل الدفع', rewards: 'المكافآت', giftsSent: 'هدايا مرسلة', freeGiftCredits: 'هدايا مجانية متاحة', freeGiftRule: 'كل 5 هدايا مدفوعة ترسلها = هدية مجانية (حتى 10 عملات)', useFree: 'مجانًا', badges: 'الأوسمة', newBadge: 'وسام جديد!', freeEarned: 'ربحت هدية مجانية!', got: 'وصلتك هدية', extraStickers: 'ملصقات إضافية (إعلان أو وقت مميز)', cancelPay: 'إلغاء' },
  en: { gifts: 'Gifts', giftsHint: 'Each gift costs coins and reaches your partner instantly', sendGift: 'Send', sentGiftTo: 'Gift sent', mad: 'MAD', buyCoins: 'Buy coins', mockPay: '', mockNote: '', approve: 'Approve', payFailed: 'Payment not completed', rewards: 'Rewards', giftsSent: 'gifts sent', freeGiftCredits: 'free gifts available', freeGiftRule: 'Every 5 paid gifts you send earns 1 free gift (up to 10 coins)', useFree: 'Free', badges: 'Badges', newBadge: 'New badge!', freeEarned: 'You earned a free gift!', got: 'sent you a gift', extraStickers: 'Extra stickers (ad or premium window)', cancelPay: 'Cancel' },
  fr: { gifts: 'Cadeaux', giftsHint: 'Chaque cadeau coûte des pièces et arrive tout de suite', sendGift: 'Envoyer', sentGiftTo: 'Cadeau envoyé', mad: 'MAD', buyCoins: 'Acheter des pièces', mockPay: '', mockNote: '', approve: 'Approuver', payFailed: 'Paiement non abouti', rewards: 'Récompenses', giftsSent: 'cadeaux envoyés', freeGiftCredits: 'cadeaux gratuits dispo', freeGiftRule: 'Tous les 5 cadeaux payants envoyés = 1 cadeau gratuit (jusqu\'à 10 pièces)', useFree: 'Gratuit', badges: 'Badges', newBadge: 'Nouveau badge !', freeEarned: 'Vous gagnez un cadeau gratuit !', got: 'vous a envoyé un cadeau', extraStickers: 'Stickers bonus (pub ou premium)', cancelPay: 'Annuler' },
};
for (const k in EXTRA) Object.assign(STR[k], EXTRA[k]);

const DAILY_Q = [
  ['ما أجمل ذكرى جمعتنا؟', 'What is our most beautiful memory together?', 'Quel est notre plus beau souvenir ensemble ?'],
  ['ما الشيء الذي أفتقده فيك أكثر اليوم؟', 'What do you miss most about me today?', "Qu'est-ce qui te manque le plus chez moi aujourd'hui ?"],
  ['أين تحلم أن نسافر معًا؟', 'Where do you dream of travelling together?', 'Où rêves-tu de voyager ensemble ?'],
  ['ما الأكلة التي تذكّرك بي؟', 'Which food reminds you of me?', 'Quel plat te fait penser à moi ?'],
  ['ما أول شيء سنفعله حين نلتقي؟', 'What is the first thing we will do when we meet?', 'Quelle est la première chose que nous ferons en nous retrouvant ?'],
  ['صِف يومك بثلاث كلمات', 'Describe your day in three words', 'Décris ta journée en trois mots'],
  ['ما الصفة التي تحبها فيّ؟', 'What quality do you love in me?', "Quelle qualité aimes-tu chez moi ?"],
  ['ما الأغنية التي تذكّرك بنا؟', 'Which song reminds you of us?', 'Quelle chanson te rappelle nous ?'],
  ['ما الشيء الصغير الذي يُسعدك اليوم؟', 'What small thing made you happy today?', "Quelle petite chose t'a rendu(e) heureux(se) aujourd'hui ?"],
  ['ما هدفنا الذي نريد تحقيقه معًا هذا العام؟', 'What goal do we want to reach together this year?', "Quel objectif voulons-nous atteindre ensemble cette année ?"],
  ['ما أكثر موقف مضحك مرّ بنا؟', 'What is the funniest moment we shared?', 'Quel est le moment le plus drôle que nous avons vécu ?'],
  ['لو كنا معًا الآن، ماذا نفعل؟', 'If we were together right now, what would we do?', 'Si nous étions ensemble maintenant, que ferions-nous ?'],
  ['ما الذي تتمنى أن أعرفه عنك أكثر؟', 'What do you wish I knew more about you?', 'Que souhaites-tu que je sache de plus sur toi ?'],
  ['ما الذي تشكر عليه الله اليوم؟', 'What are you grateful for today?', "De quoi es-tu reconnaissant(e) aujourd'hui ?"],
];
const Q3 = (a, b, c) => ({ ar: a, en: b, fr: c });
const QUIZ = [
  { q: Q3('ما لوني المفضّل؟', 'What is my favourite colour?', 'Quelle est ma couleur préférée ?'), o: Q3(['الأحمر', 'الأزرق', 'الأخضر', 'البنفسجي'], ['Red', 'Blue', 'Green', 'Purple'], ['Rouge', 'Bleu', 'Vert', 'Violet']) },
  { q: Q3('ماذا أفضّل في الصباح؟', 'What do I prefer in the morning?', 'Que préfère-je le matin ?'), o: Q3(['قهوة', 'شاي', 'عصير', 'ماء'], ['Coffee', 'Tea', 'Juice', 'Water'], ['Café', 'Thé', 'Jus', 'Eau']) },
  { q: Q3('وجهتي المفضّلة للسفر؟', 'My favourite kind of trip?', 'Mon voyage préféré ?'), o: Q3(['بحر', 'جبل', 'مدينة', 'صحراء'], ['Beach', 'Mountains', 'City', 'Desert'], ['Plage', 'Montagne', 'Ville', 'Désert']) },
  { q: Q3('أي وقت أكثر نشاطًا فيه؟', 'When am I most energetic?', 'Quand suis-je le plus en forme ?'), o: Q3(['الفجر', 'الصباح', 'المساء', 'الليل'], ['Dawn', 'Morning', 'Evening', 'Night'], ['Aube', 'Matin', 'Soir', 'Nuit']) },
  { q: Q3('طعامي المفضّل؟', 'My favourite food?', 'Mon plat préféré ?'), o: Q3(['كسكس', 'بيتزا', 'مشاوي', 'حلويات'], ['Couscous', 'Pizza', 'Grilled meat', 'Sweets'], ['Couscous', 'Pizza', 'Grillades', 'Desserts']) },
  { q: Q3('كيف أقضي عطلة نهاية الأسبوع؟', 'How do I spend a weekend?', 'Comment je passe un week-end ?'), o: Q3(['نوم', 'خروج مع الأصدقاء', 'أفلام', 'رياضة'], ['Sleeping', 'Going out', 'Movies', 'Sports'], ['Dormir', 'Sortir', 'Films', 'Sport']) },
  { q: Q3('أكثر ما يضحكني؟', 'What makes me laugh most?', 'Ce qui me fait le plus rire ?'), o: Q3(['النكت', 'الفيديوهات', 'المواقف', 'أنت'], ['Jokes', 'Videos', 'Awkward moments', 'You'], ['Blagues', 'Vidéos', 'Situations gênantes', 'Toi']) },
  { q: Q3('حيواني المفضّل؟', 'My favourite animal?', 'Mon animal préféré ?'), o: Q3(['قط', 'كلب', 'حصان', 'عصفور'], ['Cat', 'Dog', 'Horse', 'Bird'], ['Chat', 'Chien', 'Cheval', 'Oiseau']) },
  { q: Q3('أكثر ما يقلقني؟', 'What worries me most?', 'Ce qui m\'inquiète le plus ?'), o: Q3(['المستقبل', 'العمل أو الدراسة', 'الصحة', 'البعد'], ['The future', 'Work or study', 'Health', 'Distance'], ['L\'avenir', 'Travail ou études', 'Santé', 'La distance']) },
  { q: Q3('هديتي المثالية؟', 'My ideal gift?', 'Mon cadeau idéal ?'), o: Q3(['وردة', 'كتاب', 'رسالة', 'عطر'], ['A flower', 'A book', 'A letter', 'Perfume'], ['Une fleur', 'Un livre', 'Une lettre', 'Un parfum']) },
];

const AUTH = {
  ar: { email: 'البريد الإلكتروني', password: 'كلمة المرور (8 أحرف على الأقل)', login: 'تسجيل الدخول', signup: 'حساب جديد', haveAcc: 'لدي حساب', noAcc: 'ليس لدي حساب', forgot: 'نسيت كلمة المرور؟', resetCode: 'الرمز المؤقت', newPw: 'كلمة مرور جديدة', sendReset: 'إرسال الرمز', doReset: 'تغيير كلمة المرور', resetDone: 'تم تغيير كلمة المرور، سجّل الدخول', resetStub: 'تجريبي: لا يُرسل بريد. الرمز', logout: 'تسجيل الخروج', e_email: 'بريد غير صالح', e_password_short: 'كلمة المرور قصيرة', e_email_taken: 'هذا البريد مسجّل بالفعل', e_bad_login: 'البريد أو كلمة المرور غير صحيحة', e_rate: 'محاولات كثيرة، انتظر قليلًا', e_name: 'اكتب اسمك', e_invalid_code: 'الرمز غير صحيح أو منتهي', e_net: 'تعذّر الاتصال', account: 'الحساب' },
  en: { email: 'Email', password: 'Password (min 8 characters)', login: 'Log in', signup: 'Sign up', haveAcc: 'I have an account', noAcc: "I don't have an account", forgot: 'Forgot password?', resetCode: 'Temporary code', newPw: 'New password', sendReset: 'Send code', doReset: 'Change password', resetDone: 'Password changed, please log in', resetStub: 'Demo: no email is sent. Code', logout: 'Log out', e_email: 'Invalid email', e_password_short: 'Password too short', e_email_taken: 'That email is already registered', e_bad_login: 'Wrong email or password', e_rate: 'Too many tries, wait a bit', e_name: 'Enter your name', e_invalid_code: 'Wrong or expired code', e_net: 'Cannot connect', account: 'Account' },
  fr: { email: 'E-mail', password: 'Mot de passe (8 caractères min.)', login: 'Se connecter', signup: "S'inscrire", haveAcc: "J'ai un compte", noAcc: "Je n'ai pas de compte", forgot: 'Mot de passe oublié ?', resetCode: 'Code temporaire', newPw: 'Nouveau mot de passe', sendReset: 'Envoyer le code', doReset: 'Changer le mot de passe', resetDone: 'Mot de passe changé, connectez-vous', resetStub: "Démo : aucun e-mail envoyé. Code", logout: 'Se déconnecter', e_email: 'E-mail invalide', e_password_short: 'Mot de passe trop court', e_email_taken: 'Cet e-mail est déjà inscrit', e_bad_login: 'E-mail ou mot de passe incorrect', e_rate: "Trop d'essais, patientez", e_name: 'Entrez votre prénom', e_invalid_code: 'Code incorrect ou expiré', e_net: 'Connexion impossible', account: 'Compte' },
};
for (const k in AUTH) Object.assign(STR[k], AUTH[k]);
// ---- extra gifts (categories) ----
Object.assign(GIFTS, {"sunflower": 4, "hibiscus": 4, "blossom": 3, "lily": 6, "chocolate": 4, "candy": 2, "icecream": 3, "cookie": 2, "donut": 3, "cupcake": 5, "gem": 30, "watch": 22, "lipstick": 12, "sunglasses": 9, "bag": 18, "loveletter": 4, "arrowheart": 6, "twohearts": 5, "giftheart": 8, "sparkheart": 6, "balloon": 3, "giftbox": 12, "toast": 10, "coffee": 4, "pizza": 6, "rainbow": 5, "unicorn": 14, "music": 3});
Object.assign(STICKERS, {"sunflower": "🌻", "hibiscus": "🌺", "blossom": "🌸", "lily": "🪷", "chocolate": "🍫", "candy": "🍬", "icecream": "🍦", "cookie": "🍪", "donut": "🍩", "cupcake": "🧁", "gem": "💎", "watch": "⌚", "lipstick": "💄", "sunglasses": "🕶️", "bag": "👜", "loveletter": "💌", "arrowheart": "💘", "twohearts": "💞", "giftheart": "💝", "sparkheart": "💖", "balloon": "🎈", "giftbox": "🎁", "toast": "🥂", "coffee": "☕", "pizza": "🍕", "rainbow": "🌈", "unicorn": "🦄", "music": "🎵"});
for (const k in GIFT_GROUPS) delete GIFT_GROUPS[k];
Object.assign(GIFT_GROUPS, {"flowers": ["rose", "tulip", "bouquet", "sunflower", "hibiscus", "blossom", "lily"], "sweets": ["cake", "chocolate", "candy", "icecream", "cookie", "donut", "cupcake"], "bears": ["bear", "teddy", "bunny", "cat", "penguin", "fox", "panda"], "jewelry": ["necklace", "ring", "crown", "belt", "gem", "watch", "lipstick", "sunglasses", "bag", "perfume"], "love": ["heart", "loveletter", "arrowheart", "twohearts", "giftheart", "sparkheart"], "fun": ["balloon", "giftbox", "toast", "coffee", "pizza", "rainbow", "unicorn", "music"]});
for (const k in GIFT_GROUP_NAMES) delete GIFT_GROUP_NAMES[k];
Object.assign(GIFT_GROUP_NAMES, {"flowers": {"ar": "ورود وزهور", "en": "Flowers", "fr": "Fleurs"}, "sweets": {"ar": "حلويات", "en": "Sweets", "fr": "Douceurs"}, "bears": {"ar": "دببة وحيوانات لطيفة", "en": "Teddy bears & cute animals", "fr": "Oursons & animaux"}, "jewelry": {"ar": "مجوهرات وأناقة", "en": "Jewelry & style", "fr": "Bijoux & style"}, "love": {"ar": "رموز الحب", "en": "Love symbols", "fr": "Symboles d'amour"}, "fun": {"ar": "مرح وهدايا", "en": "Fun & treats", "fr": "Fun & surprises"}});
Object.assign(GIFT_NAMES.ar, {"sunflower": "عباد الشمس", "hibiscus": "زهرة الكركديه", "blossom": "زهر الكرز", "lily": "زهرة اللوتس", "chocolate": "شوكولاتة", "candy": "حلوى", "icecream": "آيس كريم", "cookie": "بسكويت", "donut": "دونات", "cupcake": "كب كيك", "gem": "ماسة", "watch": "ساعة", "lipstick": "أحمر شفاه", "sunglasses": "نظارة شمسية", "bag": "حقيبة", "loveletter": "رسالة حب", "arrowheart": "قلب وسهم", "twohearts": "قلبان", "giftheart": "قلب هدية", "sparkheart": "قلب لامع", "balloon": "بالون", "giftbox": "علبة هدية", "toast": "نخب", "coffee": "قهوة", "pizza": "بيتزا", "rainbow": "قوس قزح", "unicorn": "حصان أحادي القرن", "music": "أغنية لك"});
Object.assign(GIFT_NAMES.en, {"sunflower": "Sunflower", "hibiscus": "Hibiscus", "blossom": "Cherry blossom", "lily": "Lotus", "chocolate": "Chocolate", "candy": "Candy", "icecream": "Ice cream", "cookie": "Cookie", "donut": "Donut", "cupcake": "Cupcake", "gem": "Diamond", "watch": "Watch", "lipstick": "Lipstick", "sunglasses": "Sunglasses", "bag": "Handbag", "loveletter": "Love letter", "arrowheart": "Heart with arrow", "twohearts": "Two hearts", "giftheart": "Gift heart", "sparkheart": "Sparkling heart", "balloon": "Balloon", "giftbox": "Gift box", "toast": "Toast", "coffee": "Coffee", "pizza": "Pizza", "rainbow": "Rainbow", "unicorn": "Unicorn", "music": "A song for you"});
Object.assign(GIFT_NAMES.fr, {"sunflower": "Tournesol", "hibiscus": "Hibiscus", "blossom": "Fleur de cerisier", "lily": "Lotus", "chocolate": "Chocolat", "candy": "Bonbon", "icecream": "Glace", "cookie": "Biscuit", "donut": "Donut", "cupcake": "Cupcake", "gem": "Diamant", "watch": "Montre", "lipstick": "Rouge à lèvres", "sunglasses": "Lunettes de soleil", "bag": "Sac à main", "loveletter": "Lettre d'amour", "arrowheart": "Cœur et flèche", "twohearts": "Deux cœurs", "giftheart": "Cœur cadeau", "sparkheart": "Cœur étincelant", "balloon": "Ballon", "giftbox": "Boîte cadeau", "toast": "Toast", "coffee": "Café", "pizza": "Pizza", "rainbow": "Arc-en-ciel", "unicorn": "Licorne", "music": "Une chanson pour toi"});

Object.assign(STICKERS, {'fire': '🔥', 'rainbow': '🌈', 'cloud': '☁️', 'butterfly': '🦋', 'ladybug': '🐞', 'dove': '🕊️', 'swan': '🦢', 'unicorn': '🦄', 'dog': '🐶', 'koala': '🐨', 'lion': '🦁', 'tiger': '🐯', 'frog': '🐸', 'chick': '🐥', 'whale': '🐳', 'dolphin': '🐬', 'turtle': '🐢', 'wink': '😉', 'blush': '😊', 'cry': '😢', 'laugh': '😂', 'cool': '😎', 'loveeyes': '😍', 'sleepy': '😴', 'pray': '🤲', 'party': '🥳', 'strong': '💪', 'clap': '👏', 'thumbs': '👍', 'peace': '✌️', 'eyes': '👀', 'coffee': '☕', 'pizza': '🍕', 'icecream': '🍦', 'gift2': '🎀', 'balloon': '🎈', 'music': '🎵', 'plane': '✈️', 'palm': '🌴', 'kaaba': '🕋'});
Object.assign(STR.ar, {stPick:'اختر ملصقًا واحدًا (شاهدت إعلانًا)', stAd:'شاهد إعلانًا لفتح ملصق واحد'});
Object.assign(STR.en, {stPick:'Pick one sticker (ad watched)', stAd:'Watch an ad to unlock one sticker'});
Object.assign(STR.fr, {stPick:'Choisis un sticker (pub vue)', stAd:'Regarde une pub pour débloquer un sticker'});

Object.assign(STR.ar, { inviteWa: 'دعوة عبر واتساب', photos: 'الصور', myPhoto: 'صورتي', couplePhoto: 'صورتنا معًا', dailyReward: '+5 عملات لكما' });
Object.assign(STR.en, { inviteWa: 'Invite via WhatsApp', photos: 'Photos', myPhoto: 'My photo', couplePhoto: 'Our photo', dailyReward: '+5 coins each' });
Object.assign(STR.fr, { inviteWa: 'Inviter via WhatsApp', photos: 'Photos', myPhoto: 'Ma photo', couplePhoto: 'Notre photo', dailyReward: '+5 pièces chacun' });

Object.assign(STR.ar, { g_album: 'ألبوم صورنا', albumHint: 'صور مشتركة بينكما فقط', addPhoto: 'إضافة صورة', albumEmpty: 'لا توجد صور بعد', premium: 'الاشتراك المميز', premiumPerks: 'بلا إعلانات + كل الملصقات + عملات هدية', month: 'شهر', year: 'سنة', pushOn: 'تفعيل الإشعارات', pushOff: 'إيقاف الإشعارات', pushNo: 'الإشعارات غير متاحة على هذا الجهاز/المتصفح' });
Object.assign(STR.en, { g_album: 'Our album', albumHint: 'Photos shared only between you two', addPhoto: 'Add photo', albumEmpty: 'No photos yet', premium: 'Premium', premiumPerks: 'No ads + all stickers + bonus coins', month: 'Month', year: 'Year', pushOn: 'Enable notifications', pushOff: 'Turn off notifications', pushNo: 'Notifications are not available on this device/browser' });
Object.assign(STR.fr, { g_album: 'Notre album', albumHint: 'Photos partagées rien que vous deux', addPhoto: 'Ajouter une photo', albumEmpty: 'Aucune photo', premium: 'Premium', premiumPerks: 'Sans pub + tous les stickers + pièces bonus', month: 'Mois', year: 'An', pushOn: 'Activer les notifications', pushOff: 'Désactiver les notifications', pushNo: "Notifications indisponibles sur cet appareil/navigateur" });

Object.assign(STR.ar, { giftRecv: 'وصلتك هدية! هل تفتحها؟', open: 'افتحها', later: 'لاحقًا', liveTitle: 'اكتب أو ارسم على شاشة شريكك', liveHint: 'يظهر مباشرة عنده', writeText: 'اكتب النص' });
Object.assign(STR.en, { giftRecv: 'You received a gift! Open it?', open: 'Open', later: 'Later', liveTitle: "Write or draw on your partner's screen", liveHint: 'Appears live on their phone', writeText: 'Type your text' });
Object.assign(STR.fr, { giftRecv: 'Tu as reçu un cadeau ! Ouvrir ?', open: 'Ouvrir', later: 'Plus tard', liveTitle: "Écris ou dessine sur l'écran de ton partenaire", liveHint: 'Apparaît en direct sur son téléphone', writeText: 'Saisis le texte' });

Object.assign(STR.ar, { pickAvatar: 'اختر صورتك الرمزية' });
Object.assign(STR.en, { pickAvatar: 'Pick your avatar' });
Object.assign(STR.fr, { pickAvatar: 'Choisis ton avatar' });
Object.assign(STR.ar, { chat: 'المحادثة', typeMsg: 'اكتب رسالة...', typing: 'يكتب الآن...', chatEmpty: 'ابدأ المحادثة 💬', voiceGone: 'الرسالة الصوتية لم تعد متاحة', micDenied: 'اسمح بالميكروفون', voiceBig: 'الرسالة الصوتية طويلة' });
Object.assign(STR.en, { chat: 'Chat', typeMsg: 'Type a message...', typing: 'typing...', chatEmpty: 'Start the conversation 💬', voiceGone: 'Voice note no longer available', micDenied: 'Allow the microphone', voiceBig: 'Voice note too long' });
Object.assign(STR.fr, { chat: 'Discussion', typeMsg: 'Écris un message...', typing: 'écrit...', chatEmpty: 'Commence la discussion 💬', voiceGone: 'Message vocal indisponible', micDenied: 'Autorise le micro', voiceBig: 'Message vocal trop long' });
