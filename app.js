'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('infaq-' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('infaq-' + k, JSON.stringify(v)); } catch {} }
};
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Effets sonores (Web Audio) ---------- */
let fx = store.get('fx', true), ctx;
function tone(notes, vol = .12) {
  if (!fx) return;
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  notes.forEach(([f, at, len]) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.frequency.value = f; o.type = 'sine';
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
  });
}
const sfx = {
  coin: () => tone([[1318, 0, .15], [1760, .08, .5]]),
  ok: () => tone([[660, 0, .15], [880, .1, .3]]),
  no: () => tone([[220, 0, .25], [185, .12, .3]]),
  win: () => tone([[523, 0, .3], [659, .13, .3], [784, .26, .3], [1047, .39, .8]])
};
function showFx() { $('#sound').textContent = fx ? '🔊 الأصوات مفعّلة' : '🔇 الأصوات متوقفة'; }
$('#sound').onclick = () => { fx = !fx; store.set('fx', fx); showFx(); sfx.ok(); };
showFx();

function confetti() {
  if (calm) return;
  for (let i = 0; i < 45; i++) {
    const c = document.createElement('i');
    c.className = 'confetti'; c.style.left = Math.random() * 100 + 'vw'; c.style.animationDelay = Math.random() * .8 + 's';
    document.body.append(c); setTimeout(() => c.remove(), 3600);
  }
}

/* ---------- Lecteur audio des récits ---------- */
const player = new Audio(), speeds = [1, 1.25, .75];
player.preload = 'metadata';
const clock = s => `${s / 60 | 0}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const playerHtml = `<div class="player" dir="ltr" role="group" aria-label="مشغل القصة">
  <button data-p="start" aria-label="من البداية">⏮&#xFE0E;</button>
  <button data-p="back" aria-label="رجوع 5 ثوان">−5</button>
  <button data-p="play" class="main" aria-label="تشغيل"></button>
  <button data-p="fwd" aria-label="تقدم 5 ثوان">+5</button>
  <button data-p="speed" aria-label="سرعة الصوت"></button>
  <input type="range" min="0" max="100" step="0.1" value="0" aria-label="موضع القصة">
  <span class="time"></span></div>`;
function drawPlayer() {
  const d = player.duration || 0, r = $('.player input'), b = $('.player .main');
  r.max = d || 100; r.value = player.currentTime;
  r.style.setProperty('--p', (d ? player.currentTime / d * 100 : 0) + '%');
  $('.player .time').textContent = clock(player.currentTime) + ' / ' + clock(d);
  b.classList.toggle('on', !player.paused); b.setAttribute('aria-label', player.paused ? 'تشغيل' : 'إيقاف مؤقت');
  $('.player [data-p=speed]').textContent = '×' + player.playbackRate;
}
function seek(s) { player.currentTime = Math.min(player.duration || 0, Math.max(0, s)); drawPlayer(); }
function loadStory(name) {
  const v = player.playbackRate; player.pause();
  player.src = `audio/${name}.mp3`; player.defaultPlaybackRate = player.playbackRate = v; drawPlayer();
}
document.addEventListener('click', e => {
  const b = e.target.closest('.player button'); if (!b) return;
  ({
    start: () => seek(0), back: () => seek(player.currentTime - 5), fwd: () => seek(player.currentTime + 5),
    play: () => player.paused ? player.play().catch(() => {}) : player.pause(),
    speed: () => { player.playbackRate = speeds[(speeds.indexOf(player.playbackRate) + 1) % speeds.length]; }
  })[b.dataset.p]();
});
document.addEventListener('input', e => { if (e.target.closest('.player')) seek(+e.target.value); });
['timeupdate', 'loadedmetadata', 'play', 'pause', 'ended', 'ratechange', 'seeked'].forEach(n => player.addEventListener(n, drawPlayer));

/* ---------- Accueil ---------- */
const root = document.documentElement;
if (store.get('night', false)) root.dataset.night = '';
$$('.lantern').forEach(l => l.onclick = () => { root.toggleAttribute('data-night'); store.set('night', root.hasAttribute('data-night')); sfx.ok(); });
const wishes = ['ابتسامة في وجه أخيك صدقة', 'ساعة من وقتك قد تغيّر يوم إنسان', 'علّم غيرك شيئًا تعرفه', 'القليل الدائم خير كبير', 'أخلص النية، فالله يعلم ما في قلبك', 'كلمة طيبة تجبر خاطرًا', 'أعطِ مما تحب', 'ساعد دون أن يطلب منك أحد'];
let wi = 0;
$('#box').onclick = () => {
  const c = $('#coin'); c.classList.remove('drop'); void c.offsetWidth; c.classList.add('drop');
  setTimeout(() => { sfx.coin(); $('#wish').textContent = wishes[wi++ % wishes.length]; }, calm ? 0 : 480);
};

/* ---------- Choix simples ---------- */
function choices(box, items, show, first = 0) {
  box.innerHTML = items.map(t => `<button class="chip" aria-pressed="false">${t}</button>`).join('');
  const bs = [...box.children];
  const pick = i => { bs.forEach((b, j) => b.setAttribute('aria-pressed', i === j)); show(i); };
  bs.forEach((b, i) => b.onclick = () => pick(i)); pick(first);
}
const own = [
  ['المال', 'ولو كان قليلًا: جزء من مصروفك لمحتاج، أو مساهمة في قفة غذائية.', '«اتقوا النار ولو بشق تمرة»', 'رواه البخاري (1417)'],
  ['الوقت', 'زيارة مريض، أو مرافقة شخص مسن، أو التطوع في جمعية الحي.', '«كل معروف صدقة»', 'رواه البخاري (6021)'],
  ['الجهد', 'حمل الأغراض عن غيرك، أو تنظيف الحي، أو إزالة ما يؤذي الناس من الطريق.', '«وإماطتك الحجر والشوكة والعظم عن الطريق لك صدقة»', 'رواه الترمذي (1956)'],
  ['العلم', 'شرح درس لزميل، أو تعليم مهارة، أو نشر معلومة نافعة وصحيحة.', '«أو علم ينتفع به»', 'من حديث رواه مسلم (1631)']
];
choices($('#own'), own.map(o => o[0]), i => {
  const [t, x, h, r] = own[i];
  $('#ownOut').innerHTML = `<h3>${t}</h3><p>${x}</p><p class="hadith">${h}</p><p class="small">${r}</p>`;
});

/* ---------- Jeu de tri ---------- */
const cards = [
  ['زكاة المال', 'w', 'الزكاة ركن من أركان الإسلام.'], ['زكاة الفطر', 'w', 'تُخرج في آخر رمضان قبل صلاة العيد.'],
  ['التبرع لجمعية خيرية', 'm', 'صدقة تطوعية يؤجر عليها صاحبها.'], ['نفقة الأب على أولاده الصغار', 'w', 'هي من النفقة الواجبة.'],
  ['حفر بئر ينتفع بها الناس', 'm', 'هي صدقة جارية.'], ['هدية لصديقك', 'm', 'الهدية تمليك دون مقابل.'],
  ['إطعام المساكين كفارةً عن اليمين', 'w', 'الكفارة تلزم من وجبت عليه.'], ['الوفاء بنذر مالي', 'w', 'من نذر طاعة لزمه الوفاء بها.'],
  ['إقراض محتاج دون فائدة', 'm', 'هو القرض الحسن.'], ['شرح درس لزميلك', 'm', 'هو إنفاق غير مالي من العلم والوقت.']
];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
let deck, gi, gs, busy;
function drawCard() {
  $('#gScore').textContent = `البطاقة ${gi + 1} من ${deck.length} · النقاط: ${gs}`;
  $('#card').className = 'card'; $('#card').textContent = deck[gi][0]; busy = false;
}
function startGame() { deck = shuffle(cards); gi = gs = 0; $('#gMsg').textContent = ''; $('#gAgain').hidden = true; $('#baskets').hidden = false; drawCard(); }
$$('#baskets button').forEach(b => b.onclick = () => {
  if (busy) return; busy = true;
  const [, k, why] = deck[gi], good = b.dataset.k === k;
  $('#gMsg').innerHTML = `<span class="${good ? 'ok' : 'ko'}">${good ? 'أحسنت!' : 'ليس تمامًا: هو إنفاق ' + (k === 'w' ? 'واجب.' : 'مستحب.')}</span> ${why}`;
  if (good) { gs++; sfx.ok(); $('#card').classList.add(k === 'w' ? 'right' : 'left'); } else { sfx.no(); $('#card').classList.add('no'); }
  setTimeout(() => {
    if (++gi < deck.length) return drawCard();
    $('#card').className = 'card'; $('#card').textContent = `نتيجتك: ${gs} من ${deck.length}`;
    $('#gScore').textContent = 'انتهت البطاقات'; $('#baskets').hidden = true; $('#gAgain').hidden = false;
    if (gs >= 8) { sfx.win(); confetti(); }
  }, good ? 700 : 1500);
});
$('#gAgain').onclick = startGame; startGame();

/* ---------- 1 grain → 7 épis → 700 grains ---------- */
const field = $('#field');
(() => {
  let s = '<ellipse cx="400" cy="372" rx="8" ry="6" fill="#d99b20" stroke="#5c3b06"/>', g = '';
  for (let k = 0; k < 7; k++) {
    const x = 400 + (k - 3) * 108, y = 185 + Math.abs(k - 3) * 14, a = (k - 3) * 6;
    s += `<path class="stalk" pathLength="1" d="M400 372Q${400 + (k - 3) * 30} 270 ${x} ${y}"/>`;
    g += `<g transform="translate(${x} ${y}) rotate(${a})">`;
    for (let i = 0; i < 100; i++) {           // 25 rangées de 4 grains
      const r = i / 4 | 0, c = i % 4 - 1.5, w = 10.5 * Math.min(1, (26 - r) / 16 + .1, .5 + r / 7);
      g += `<ellipse class="g" cx="${(c * w).toFixed(1)}" cy="${(-r * 5.7 + Math.abs(c) * -3).toFixed(1)}" rx="4" ry="6" transform="rotate(${c * 14} ${(c * w).toFixed(1)} ${-r * 5.7})"/>`;
    }
    g += '</g>';
  }
  field.innerHTML = s + g;
})();
const grains = [...field.querySelectorAll('.g')]; let stage = 0;
$('#plant').onclick = () => {
  const b = $('#plant'), n = $('#count'), m = $('#seedMsg');
  if (stage === 0) {
    stage = 1; field.classList.add('s1'); n.textContent = 7; m.textContent = 'أنبتت الحبة سبع سنابل. في كل سنبلة مائة حبة.'; b.textContent = 'املأ السنابل'; sfx.ok();
  } else if (stage === 1) {
    b.disabled = true; const t0 = performance.now(), T = calm ? 1 : 3000; let shown = 0;
    (function step(t) {
      const k = Math.min(700, Math.max(0, (t - t0) / T * 700 | 0));
      while (shown < k) grains[shown++].classList.add('v');
      n.textContent = k;
      if (k < 700) return requestAnimationFrame(step);
      m.textContent = '7 × 100 = 700 حبة من حبة واحدة، والله يضاعف لمن يشاء.'; b.textContent = 'أعد الزراعة'; b.disabled = false; stage = 2; sfx.win();
    })(t0);
  } else {
    stage = 0; field.classList.remove('s1'); grains.forEach(e => e.classList.remove('v')); n.textContent = 1; m.textContent = 'في يدك حبة واحدة. ازرعها.'; b.textContent = 'ازرع الحبة';
  }
};

/* ---------- Objectifs ---------- */
const goals = [
  ['المقاصد الروحية والتعبدية', ['طاعة الله وشكر النعم', 'نيل الأجر والوقاية', 'تجنب الشبهات'], 'مثال: تتصدق سرًّا لأنك تريد رضا الله وحده.'],
  ['المقاصد الاجتماعية', ['التكافل والتضامن', 'تقليص الفوارق', 'إشاعة الرحمة'], 'مثال: يتعاون سكان الحي لشراء أدوات مدرسية لأطفاله.'],
  ['المقاصد التربوية', ['تزكية النفس', 'ترسيخ الجود', 'تصفية القلوب'], 'مثال: تعطي شيئًا تحبه، فتتعلم ألا يملكك ما تملك.'],
  ['المقاصد الاقتصادية والتنموية', ['تحريك الاقتصاد', 'بناء المرافق والخدمات', 'البركة وصيانة المال'], 'مثال: وقف يموّل مستشفى أو مدرسة لسنوات طويلة.']
];
choices($('#wheel'), goals.map(g => g[0]), i => {
  const [t, p, ex] = goals[i];
  $('#wheelOut').innerHTML = `<h3>${t}</h3><ul class="points">${p.map(x => `<li>${x}</li>`).join('')}</ul><p>${ex}</p>`;
});
$$('#wheel button').forEach(b => b.classList.remove('chip'));

/* ---------- But ou moyen ---------- */
const lens = [
  [['السؤال', 'كم أملك؟'], ['الشعور', 'خوف دائم من النقصان، فلا شيء يكفي.'], ['الآخرون', 'منافسون، أو وسيلة للربح.'], ['عند الفقد', 'ينهار كل شيء، لأن المال كان كل شيء.']],
  [['السؤال', 'ماذا أفعل بما أملك؟'], ['الشعور', 'شكر وطمأنينة، فالرزق من الله.'], ['الآخرون', 'إخوة لهم حق في التضامن.'], ['عند الفقد', 'يبقى الإيمان والعمل الصالح ومحبة الناس.']]
];
function setLens(v) {
  $$('#view .chip').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === v));
  $('#versus').innerHTML = lens[v].map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('');
}
$$('#view .chip').forEach(b => b.onclick = () => setLens(+b.dataset.v)); setLens(1);

/* ---------- Récits ---------- */
const stories = [
  ['أبو بكر الصديق', 'abubakr', 'أمر النبي ﷺ أصحابه يومًا بالصدقة. فقال عمر في نفسه: اليوم أسبق أبا بكر! وجاء بنصف ماله. ثم جاء أبو بكر بكل ما عنده.', '«ما أبقيتَ لأهلك؟» قال: أبقيتُ لهم اللهَ ورسولَه.', 'رواه أبو داود (1678) والترمذي (3675)', 'التنافس الجميل هو التنافس في الخير.'],
  ['عثمان وبئر رومة', 'uthman', 'كانت بئر رومة من آبار المدينة، ورغّب النبي ﷺ أصحابه فيها. فبادر عثمان بن عفان رضي الله عنه، وجعل ماله في خدمة الناس.', '«من حفر رومة فله الجنة»', 'رواه البخاري (2778)', 'الصدقة الجارية يستمر نفعها وأجرها.'],
  ['أبو طلحة وبستانه', 'abutalha', 'كان لأبي طلحة بستان اسمه بيرحاء، وهو أحب أمواله إليه. فلما نزلت آية ﴿لن تنالوا البر حتى تنفقوا مما تحبون﴾ جعله صدقة لله، فأشار عليه النبي ﷺ أن يجعله في أقاربه، فقسمه بينهم.', '«بخ، ذلك مال رابح، ذلك مال رابح»', 'رواه البخاري (1461)', 'أفضل العطاء ما كان مما نحب، والأقربون أولى.']
];
choices($('#sTabs'), stories.map(s => s[0]), i => {
  const [t, a, x, q, r, l] = stories[i];
  $('#story').innerHTML = `<h3>${t}</h3><p><b>استمع إلى القصة</b></p>${playerHtml}<p class="lead">${x}</p><blockquote><p class="hadith">${q}</p><footer>${r}</footer></blockquote><p><b>ماذا نتعلم؟</b> ${l}</p>`;
  loadStory(a);
});

/* ---------- Zakat ---------- */
const fmt = n => n.toLocaleString('fr-FR', { maximumFractionDigits: 2 }).replace(/[\u202f\u00a0]/g, ' ');
const num = n => `<bdi dir="ltr">${fmt(n)}</bdi>`;
const row = (a, b, c = '') => `<li class="${c}"><span>${a}</span><b>${b}</b></li>`;
function zakat() {
  const m = +$('#zM').value, g = +$('#zG').value, o = $('#zOut');
  if (!(g > 0)) return o.innerHTML = '<p>أدخل ثمن الغرام لحساب النصاب.</p>';
  const nis = 85 * g, first = row(`النصاب: <bdi dir="ltr">${fmt(g)} × 85</bdi>`, num(nis));
  if (!(m > 0)) return o.innerHTML = `<ul class="sum">${first}</ul><p>أدخل الآن المال المدخر.</p>`;
  if (m < nis) return o.innerHTML = `<ul class="sum">${first}</ul><p>لم يبلغ المال النصاب، فلا زكاة عليه، وباب الصدقة مفتوح.</p>`;
  if (!$('#zH').checked) return o.innerHTML = `<ul class="sum">${first}</ul><p>بلغ المال النصاب. تجب الزكاة عندما تمر عليه سنة هجرية.</p>`;
  o.innerHTML = `<ul class="sum">${first}${row(`الزكاة: <bdi dir="ltr">${fmt(m)} × 2.5%</bdi>`, num(m * .025), 'total')}</ul>`;
}
['zM', 'zG', 'zH'].forEach(i => $('#' + i).oninput = zakat); zakat();

function fitr() {
  const n = Math.floor(+$('#fN').value), p = +$('#fP').value;
  if (!(n > 0)) return $('#fOut').innerHTML = '<p>أدخل عدد أفراد الأسرة.</p>';
  $('#fOut').innerHTML = `<ul class="sum">${row(`الطعام: <bdi dir="ltr">${n} × 2.5</bdi>`, num(n * 2.5) + ' كغ')}${p > 0 ? row(`المبلغ: <bdi dir="ltr">${n} × ${fmt(p)}</bdi>`, num(n * p), 'total') : ''}</ul>`;
}
['fN', 'fP'].forEach(i => $('#' + i).oninput = fitr); fitr();

/* ---------- Quiz (la première réponse est la bonne, puis mélange) ---------- */
const quiz = [
  ['ما معنى الإنفاق في سبيل الله؟', ['بذل المال أو ما يُنتفع به ابتغاء مرضاة الله', 'جمع المال وادخاره', 'شراء ما نحتاج إليه فقط'], 'ويشمل الوقت والجهد والعلم أيضًا.'],
  ['أيّ هذه الصور إنفاق واجب؟', ['زكاة الفطر', 'الهدية', 'القرض الحسن'], 'الهدية والقرض الحسن من الإنفاق المستحب.'],
  ['لماذا سُميت الصدقة الجارية بهذا الاسم؟', ['لأن نفعها وأجرها مستمران', 'لأنها تُعطى بسرعة', 'لأنها خاصة بالماء'], 'مثل بناء مدرسة أو حفر بئر.'],
  ['«تقليص الفوارق» من أي المقاصد؟', ['المقاصد الاجتماعية', 'المقاصد الروحية', 'المقاصد التربوية'], 'إلى جانب التكافل وإشاعة الرحمة.'],
  ['ما مقدار زكاة المال المدخر؟', ['2.5%', '10%', '25%'], 'أي ربع العشر، بعد بلوغ النصاب ومرور سنة هجرية.'],
  ['كيف نحسب نصاب زكاة المال؟', ['ثمن غرام الذهب × 85', 'ثمن غرام الذهب × 10', 'عدد أفراد الأسرة × 85'], 'أما زكاة الفطر فتُحسب بعدد أفراد الأسرة.']
];
let qi, qs;
function startQuiz() { qi = qs = 0; ask(); }
function ask() {
  const [q, a, why] = quiz[qi], z = $('#qz');
  z.innerHTML = `<p>السؤال ${qi + 1} من ${quiz.length}</p><h3>${q}</h3><div class="answers">${shuffle(a).map(x => `<button><bdi>${x}</bdi></button>`).join('')}</div><p class="msg" aria-live="polite"></p><button class="btn" hidden>${qi + 1 < quiz.length ? 'السؤال التالي' : 'النتيجة'}</button>`;
  const bs = [...z.querySelectorAll('.answers button')], next = z.querySelector('.btn');
  bs.forEach(b => b.onclick = () => {
    const good = b.textContent === a[0]; if (good) qs++;
    good ? sfx.ok() : sfx.no();
    bs.forEach(x => { x.disabled = true; if (x.textContent === a[0]) x.classList.add('yes'); });
    if (!good) b.classList.add('wrong');
    z.querySelector('.msg').innerHTML = `<span class="${good ? 'ok' : 'ko'}">${good ? 'إجابة صحيحة!' : 'إجابة غير صحيحة.'}</span> ${why}`;
    next.hidden = false; next.focus({ preventScroll: true });
  });
  next.onclick = () => ++qi < quiz.length ? ask() : result();
}
function result() {
  const best = Math.max(qs, store.get('best6', 0)); store.set('best6', best);
  $('#qz').innerHTML = `<div class="count">${qs} / ${quiz.length}</div><p class="lead">${qs === quiz.length ? 'ممتاز! أجبت عن كل الأسئلة.' : qs >= 4 ? 'عمل جيد! راجع ما فاتك ثم أعد المحاولة.' : 'أعد قراءة الأقسام ثم حاول من جديد.'}</p><p>أفضل نتيجة لك: ${best}</p><button class="btn">أعد الاختبار</button>`;
  $('#qz .count').dir = 'ltr'; $('#qz .count').style.textAlign = 'right';
  $('#qz .btn').onclick = startQuiz; if (qs >= 5) { sfx.win(); confetti(); }
}
startQuiz();

/* ---------- Un geste aujourd'hui : 6 enveloppes à ouvrir ---------- */
const deeds = ['ابتسم لخمسة أشخاص', 'ساعد والديك دون أن يطلبا', 'أزل أذى من الطريق', 'اشرح درسًا لزميل', 'اتصل بقريب لم تكلمه منذ مدة', 'تصدق بجزء من مصروفك', 'اسقِ شخصًا ماءً', 'ادعُ لشخص بظهر الغيب', 'اشكر عاملًا في حيك', 'شارك وجبتك مع غيرك', 'أعر كتابًا مفيدًا', 'اسأل عن مريض', 'سامح من أخطأ في حقك', 'احمل الأغراض عن شخص مسن', 'علّم غيرك شيئًا تعرفه', 'ضع طعامًا للطيور', 'رتّب مكانًا مشتركًا', 'قل كلمة تشجيع صادقة'];
let pile = [];
function envelopes() {
  if (pile.length < 6) pile = shuffle(deeds);
  $('#envs').innerHTML = pile.splice(0, 6).map((d, i) => `<button class="env" data-d="${d}" aria-label="الظرف ${i + 1}"><b>${i + 1}</b></button>`).join('');
  $('#envMsg').textContent = '';
}
$('#envs').onclick = e => {
  const b = e.target.closest('.env'); if (!b || b.classList.contains('open')) return;
  b.classList.add('open'); b.textContent = b.dataset.d; b.removeAttribute('aria-label'); sfx.coin();
  $('#envMsg').textContent = `عملك اليوم: ${b.dataset.d}. نفّذه قبل أن ينتهي اليوم!`;
};
$('#envMix').onclick = () => { envelopes(); sfx.ok(); }; envelopes();

/* ---------- Questions de l'introduction : signale la réponse à l'arrivée ---------- */
$$('.go').forEach(a => a.addEventListener('click', () => {
  const q = $(a.hash + ' .ask'); q.classList.remove('hit'); void q.offsetWidth; q.classList.add('hit'); sfx.ok();
}));

/* ---------- Navigation ---------- */
const parts = [$('#top'), ...$$('main > section')], links = $$('.bar a');
const here = () => { let k = 0; parts.forEach((p, i) => { if (p.getBoundingClientRect().top < innerHeight * .4) k = i; }); return k; };
let lastId;
function onScroll() {
  $('#progress').style.transform = `scaleX(${scrollY / Math.max(1, root.scrollHeight - innerHeight)})`;
  const id = parts[here()].id; if (id === lastId) return; lastId = id;
  links.forEach(a => {
    const on = a.hash === '#' + id; a.classList.toggle('on', on);
    if (on) { const n = a.parentNode, r = a.getBoundingClientRect(), p = n.getBoundingClientRect(); n.scrollLeft += r.left + r.width / 2 - p.left - p.width / 2; }
  });
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();
// Présentation : flèche gauche = suite, flèche droite = retour (sens de lecture arabe)
addEventListener('keydown', e => {
  if (e.target.closest('input') || e.altKey || e.ctrlKey || e.metaKey) return;
  const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (!d) return;
  const p = parts[Math.min(parts.length - 1, Math.max(0, here() + d))]; e.preventDefault(); p.scrollIntoView();
});
if (!document.fullscreenEnabled) $('#full').hidden = true;
$('#full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen();
