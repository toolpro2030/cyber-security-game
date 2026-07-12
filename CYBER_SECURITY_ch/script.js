// --- Audio System ---
function playSound(id) {
    const sound = document.getElementById(`sfx-${id}`);
    if (sound) { sound.currentTime = 0; sound.play().catch(()=>{}); }
}

document.addEventListener('DOMContentLoaded', () => {
    initBlurCanvas();
    playSound('startup');
    loadTeamsToStartup();
});

// --- Profile & Grouping & Scoring ---
let currentUser = { name: "بطل", teamId: null, teamName: "" };
let teamsConfig = globalTeamsConfig;

window.onTeamsUpdated = function(data) {
    teamsConfig = data || {};
    populateTeamsList();
    updateLiveScore();
};

function populateTeamsList() {
    teamsConfig = globalTeamsConfig;
    const container = document.getElementById('dynamic-teams-container');
    container.innerHTML = '';
    
    const teamIds = Object.keys(teamsConfig);
    if(teamIds.length === 0) {
        container.innerHTML = `<p style="color:var(--warning);">لا توجد فرق مضافة. يرجى إضافتها من لوحة التحكم (الأدمن).</p>`;
        return;
    }

    teamIds.forEach(id => {
        const t = teamsConfig[id];
        container.innerHTML += `
            <div class="team-card" onclick="selectTeam('${id}', '${t.name}')">
                <i class="fa-solid fa-users"></i>
                ${t.name}
            </div>
        `;
    });
}

function selectTeam(teamId, teamName) {
    playSound('click');
    const nameInput = document.getElementById('player-name').value.trim();
    if (nameInput) currentUser.name = nameInput;
    currentUser.teamId = teamId;
    currentUser.teamName = teamName;
    
    document.getElementById('greeting-text').innerText = `مرحباً يا ${currentUser.name}!`;
    updateScoreDisplay();
    
    document.getElementById('startup-screen').classList.remove('active');
    document.getElementById('lock-screen').classList.add('active');
}

function addScore(isCorrect) {
    if(!currentUser.teamId) return;
    const teamData = teamsConfig[currentUser.teamId];
    if(!teamData) return;

    if(isCorrect) {
        teamData.score += 10;
        teamData.correct += 1;
    } else {
        teamData.score -= 5;
        teamData.wrong += 1;
    }
    
    db.ref('cyber_teams_config/' + currentUser.teamId).set(teamData);
    updateScoreDisplay();
}

function updateScoreDisplay() {
    if(!currentUser.teamId) return;
    const team = teamsConfig[currentUser.teamId];
    if(team) {
        document.getElementById('team-score-display').innerText = team.score;
    }
}

// --- Tablet Navigation & Lock ---
let enteredPin = "";
function pressPin(num) {
    teamsConfig = globalTeamsConfig;
    const team = teamsConfig[currentUser.teamId];
    if (!team) return;
    
    const targetPin = team.pin ? String(team.pin) : "1234";
    const targetLength = targetPin.length;

    if (num === 'C') { enteredPin = ""; updatePinDots(targetLength); playSound('click'); return; }
    
    if (enteredPin.length < targetLength) {
        enteredPin += num;
        playSound('click');
        updatePinDots(targetLength);
        
        if (enteredPin.length === targetLength) {
            setTimeout(() => {
                if (team && targetPin === enteredPin) {
                    playSound('unlock');
                    document.getElementById('lock-icon').style.color = "var(--success)";
                    document.getElementById('lock-icon').className = "fa-solid fa-lock-open";
                    setTimeout(() => {
                        document.getElementById('lock-screen').classList.remove('active');
                        document.getElementById('home-screen').classList.add('active');
                        enteredPin = ""; updatePinDots(targetLength);
                        document.getElementById('lock-icon').style.color = "white";
                        document.getElementById('lock-icon').className = "fa-solid fa-lock";
                    }, 500);
                } else {
                    // Wrong PIN
                    playSound('error');
                    const dots = document.getElementById('pin-dots');
                    dots.style.animation = 'none';
                    void dots.offsetWidth; // trigger reflow
                    dots.style.animation = 'shake 0.5s cubic-bezier(.36,.07,.19,.97) both';
                    enteredPin = ""; 
                    updatePinDots(targetLength);
                }
            }, 300);
        }
    }
}
function updatePinDots(targetLength = 4) {
    const dotsContainer = document.getElementById('pin-dots');
    
    // Ensure correct number of dots
    while (dotsContainer.children.length < targetLength) {
        const d = document.createElement('div');
        d.className = 'pin-dot';
        dotsContainer.appendChild(d);
    }
    while (dotsContainer.children.length > targetLength) {
        dotsContainer.removeChild(dotsContainer.lastChild);
    }

    const dots = document.querySelectorAll('.pin-dot');
    dots.forEach((dot, i) => { if (i < enteredPin.length) dot.classList.add('filled'); else dot.classList.remove('filled'); });
}
function lockDevice() {
    playSound('click');
    document.querySelectorAll('.app-screen').forEach(s => s.classList.remove('active'));
    document.getElementById('lock-screen').classList.add('active');
    hideFeedback();
}
function goHome() {
    playSound('click');
    document.querySelectorAll('.app-screen').forEach(s => s.classList.remove('active'));
    document.getElementById('home-screen').classList.add('active');
    hideFeedback();
}

function openCertificate() {
    playSound('win');
    document.getElementById('cert-name').innerText = currentUser.name;
    document.getElementById('cert-team-name').innerText = `فريق: ${currentUser.teamName}`;
    document.querySelectorAll('.app-screen').forEach(s => s.classList.remove('active'));
    document.getElementById('cert-screen').classList.add('active');
}

// --- 60+ Dynamic Scenarios Engine ---
const scenarios = {
    phishing: [
        { text: "لقد ربحت 10,000 Robux مجاناً! 🎁 أدخل الباسورد الخاص بك هنا لاستلام الهدية:", isScam: true },
        { text: "تحديث من البنك: تم إيقاف بطاقتك. أرسل رقم البطاقة المكون من 16 رقماً لتفعيلها.", isScam: true },
        { text: "أهلاً بك في الدعم الفني. نحتاج إلى الكود الذي وصل إلى هاتفك الآن لإصلاح حسابك.", isScam: true },
        { text: "تذكير من منصة المدرسة: موعد تسليم الواجب غداً. بالتوفيق.", isScam: false },
        { text: "احصل على حساب Netflix مجاني لمدة سنة! سجل دخولك هنا الآن قبل انتهاء العرض.", isScam: true },
        { text: "أنا صديقك أحمد، هاتفي ضاع وأحتاج تحويل 500 ريال بسرعة على هذا الرقم!", isScam: true },
        { text: "إعلان من إدارة المدرسة: رحلة مدرسية الأسبوع القادم، يرجى إحضار الموافقة.", isScam: false },
        { text: "مبروك! لقد تم اختيارك عشوائياً للفوز بجهاز PS5. أرسل عنوانك وباسوورد بريدك لنرسله لك.", isScam: true },
        { text: "رسالة من الإدارة: تم تغيير موعد الاختبار ليكون يوم الأحد.", isScam: false },
        { text: "عزيزي اللاعب، اضغط هنا لتحميل برنامج يجعلك تفوز دائماً في اللعبة!", isScam: true }
    ],
    wifi: [
        { context: "في الكافيه:", options: [{ name: "Free_Cafe_No_Pass", safe: false }, { name: "Cafe_Secure_Wifi", safe: true }] },
        { context: "في المطار:", options: [{ name: "Airport_Official_Secure", safe: true }, { name: "Hacker_Free_Net", safe: false }] },
        { context: "في الفندق:", options: [{ name: "Hotel_Guest_Secure", safe: true }, { name: "Free_Hotel_Open", safe: false }] },
        { context: "في المول:", options: [{ name: "Mall_Free_Public", safe: false }, { name: "Mall_Premium_Locked", safe: true }] },
        { context: "في المستشفى:", options: [{ name: "Public_Wifi_Unsecured", safe: false }, { name: "Patient_Secure_Net", safe: true }] },
        { context: "في المكتبة:", options: [{ name: "Library_Secure", safe: true }, { name: "Open_Book_Free", safe: false }] },
        { context: "في الحديقة:", options: [{ name: "City_Free_Wifi", safe: false }, { name: "My_Personal_Hotspot", safe: true }] },
        { context: "في النادي:", options: [{ name: "Fit_Free_Net", safe: false }, { name: "Gym_Members_Locked", safe: true }] },
        { context: "في القطار:", options: [{ name: "Train_WPA2", safe: true }, { name: "Train_Open", safe: false }] },
        { context: "في المدرسة:", options: [{ name: "School_Secure", safe: true }, { name: "Student_Free", safe: false }] }
    ],
    browser: [
        { title: "تحميل لعبة ماين كرافت", safeBtn: "تحميل من المتجر الرسمي", dangerBtn: "تحميل مجاني وسريع!!! (اضغط هنا)" },
        { title: "تحذير: جهازك مصاب بفيروس!", safeBtn: "إغلاق هذه الصفحة فوراً (X)", dangerBtn: "اضغط هنا لتنظيف الفيروس الآن!" },
        { title: "مشاهدة أفلام", safeBtn: "الاشتراك عبر المنصة الرسمية", dangerBtn: "شاهد الفيلم الجديد مجاناً بدون حقوق!" },
        { title: "شحن جواهر فري فاير", safeBtn: "الشراء من داخل اللعبة فقط", dangerBtn: "موقع شحن جواهر مجاني 100%!" },
        { title: "تحديث النظام", safeBtn: "تجاهل (التحديث يتم من إعدادات الهاتف)", dangerBtn: "اضغط لتحديث هاتفك الآن!" },
        { title: "ربحت آيفون 15!", safeBtn: "إغلاق النافذة", dangerBtn: "اضغط هنا لاستلام الجائزة!" },
        { title: "تسجيل الدخول (الرابط: g00gle.com)", safeBtn: "مغادرة الموقع (مزيف)", dangerBtn: "تسجيل الدخول" },
        { title: "ملف مجهول (virus.exe)", safeBtn: "إلغاء التحميل", dangerBtn: "تشغيل الملف" },
        { title: "استبيان مقابل 1000 دولار", safeBtn: "تجاهل وإغلاق", dangerBtn: "تعبئة بياناتي البنكية" },
        { title: "إضافة متصفح غريبة", safeBtn: "رفض التثبيت", dangerBtn: "السماح بالوصول لكل بياناتي" }
    ],
    email: [
        { sender: "unknown_hacker99@scam.com", subject: "أهلاً صديقي!", body: "هل يمكنك إرسال عنوان منزلك لأرسل لك هدية؟ 🎁", isSpam: true },
        { sender: "support@roblox-fake.com", subject: "تأكيد الحساب", body: "حسابك معرض للإغلاق! أرسل لنا باسووردك للتأكيد.", isSpam: true },
        { sender: "teacher@school.edu", subject: "درجات الامتحان", body: "تم رفع درجات الامتحان على المنصة. بالتوفيق.", isSpam: false },
        { sender: "prince@money.com", subject: "ثروة كبيرة", body: "لدي ملايين الدولارات أريد مشاركتها معك، أرسل رقم حسابك.", isSpam: true },
        { sender: "admin@school.edu", subject: "إعلان الإجازة", body: "تبدأ إجازة الربيع الأسبوع القادم.", isSpam: false },
        { sender: "no-reply@bank-fake.com", subject: "تم سحب مبلغ", body: "تم سحب مبلغ من حسابك، اضغط هنا وأدخل بياناتك للإلغاء.", isSpam: true },
        { sender: "classmate@school.edu", subject: "مشروع العلوم", body: "مرفق ملف مشروع العلوم الذي اتفقنا عليه.", isSpam: false },
        { sender: "free-laptop@scam.com", subject: "لابتوب مجاني", body: "أرسل صورة من بطاقة والدك لنرسل لك اللابتوب.", isSpam: true },
        { sender: "newsletter@school.edu", subject: "أخبار المدرسة", body: "نشرة أخبار المدرسة لشهر أكتوبر.", isSpam: false },
        { sender: "security@apple-fake.com", subject: "اختراق حسابك", body: "تم اختراق حسابك، أرسل الباسوورد الحالي لنتأكد أنه أنت.", isSpam: true }
    ],
    privacy: [
        { text: "مدرسة النور", msg: "امسح بإصبعك لتشويش اسم مدرستك قبل النشر!" },
        { text: "رقم الجوال: 0501234", msg: "شوش رقم الجوال حتى لا يتصل بك الغرباء!" },
        { text: "شارع الملك فهد، منزل 15", msg: "اخفِ عنوان منزلك قبل نشر الصورة!" },
        { text: "تذكرة طيران (رقم الحجز)", msg: "رقم الحجز سرّي! قم بتشويشه." },
        { text: "بطاقة الصراف الآلي", msg: "احذر! يجب تشويش الأرقام الموجودة على البطاقة." }
    ],
    passwordSets: [
        { word: ["فريق", "بطل", "صقر", "قمر"], num: ["2024", "99", "777", "123"], sym: ["@", "#", "$", "*"] }
    ]
};

let currentApp = null;
let currentAppScenario = null;
let appProgressIndex = 0;
const MAX_QUESTIONS_PER_SESSION = 10;

function openApp(appId) {
    if(!document.getElementById(`app-${appId}`).classList.contains('active')) {
        playSound('click');
        document.querySelectorAll('.app-screen').forEach(s => s.classList.remove('active'));
        document.getElementById(`app-${appId}`).classList.add('active');
    }
    
    currentApp = appId;
    appProgressIndex = 0;
    renderProgressTracker(appId);
    loadNextScenario();
}

function renderProgressTracker(appId) {
    const tracker = document.getElementById(`${appId}-tracker`);
    if(!tracker) return;
    tracker.innerHTML = '';
    for(let i=0; i<MAX_QUESTIONS_PER_SESSION; i++) {
        const dot = document.createElement('div');
        dot.className = 'progress-dot';
        if(i === appProgressIndex) dot.classList.add('current');
        tracker.appendChild(dot);
    }
}

function loadNextScenario() {
    hideFeedback();
    const appId = currentApp;

    // Update current dot highlight
    const tracker = document.getElementById(`${appId}-tracker`);
    if(tracker) {
        Array.from(tracker.children).forEach((dot, index) => {
            if(index === appProgressIndex && !dot.classList.contains('correct') && !dot.classList.contains('wrong')) {
                dot.classList.add('current');
            } else {
                dot.classList.remove('current');
            }
        });
    }

    if (appId === 'phishing') {
        currentAppScenario = scenarios.phishing[Math.floor(Math.random() * scenarios.phishing.length)];
        document.getElementById('phish-text').innerHTML = currentAppScenario.text;
    }
    
    if (appId === 'wifi') {
        currentAppScenario = scenarios.wifi[Math.floor(Math.random() * scenarios.wifi.length)];
        document.getElementById('wifi-context').innerText = currentAppScenario.context;
        const optionsDiv = document.getElementById('wifi-options');
        optionsDiv.innerHTML = '';
        const opts = [...currentAppScenario.options].sort(() => 0.5 - Math.random());
        opts.forEach(opt => {
            optionsDiv.innerHTML += `
                <div class="wifi-item" onclick="selectWifi(${opt.safe})">
                    <div><strong>${opt.name}</strong></div>
                    <i class="fa-solid ${opt.safe ? 'fa-lock' : 'fa-wifi'}" style="color:${opt.safe ? 'var(--success)' : 'var(--danger)'}"></i>
                </div>
            `;
        });
    }
    
    if (appId === 'browser') {
        currentAppScenario = scenarios.browser[Math.floor(Math.random() * scenarios.browser.length)];
        document.getElementById('browser-title').innerText = currentAppScenario.title;
        const optsDiv = document.getElementById('browser-options');
        const isFlipped = Math.random() > 0.5;
        const safeBtnHTML = `<div class="real-download-btn" onclick="selectDownload(true)"><i class="fa-solid fa-shield-halved"></i> ${currentAppScenario.safeBtn}</div>`;
        const dangerBtnHTML = `<div class="fake-download-btn" onclick="selectDownload(false)"><i class="fa-solid fa-bug"></i> ${currentAppScenario.dangerBtn}</div>`;
        optsDiv.innerHTML = isFlipped ? (dangerBtnHTML + safeBtnHTML) : (safeBtnHTML + dangerBtnHTML);
    }
    
    if (appId === 'email') {
        currentAppScenario = scenarios.email[Math.floor(Math.random() * scenarios.email.length)];
        document.getElementById('email-sender').innerText = `من: ${currentAppScenario.sender}`;
        document.getElementById('email-subject').innerText = `الموضوع: ${currentAppScenario.subject}`;
        document.getElementById('email-body').innerText = currentAppScenario.body;
    }

    if (appId === 'privacy') {
        resetCanvas();
        currentAppScenario = scenarios.privacy[Math.floor(Math.random() * scenarios.privacy.length)];
        document.getElementById('sensitive-text').innerText = currentAppScenario.text;
        document.getElementById('privacy-task-text').innerText = currentAppScenario.msg;
    }

    if (appId === 'password') {
        pwdParts = { word: false, num: false, sym: false }; 
        document.getElementById('pwd-box').innerText = '';
        const set = scenarios.passwordSets[0];
        const kb = document.getElementById('pwd-keyboard-container');
        
        const words = [...set.word].sort(()=>0.5-Math.random()).slice(0,2);
        const nums = [...set.num].sort(()=>0.5-Math.random()).slice(0,2);
        const syms = [...set.sym].sort(()=>0.5-Math.random()).slice(0,2);

        kb.innerHTML = `
            <div class="key-row"><button class="pwd-key" onclick="addPwdPart('كلمة', '${words[0]}')">${words[0]}</button><button class="pwd-key" onclick="addPwdPart('كلمة', '${words[1]}')">${words[1]}</button></div>
            <div class="key-row"><button class="pwd-key" onclick="addPwdPart('رقم', '${nums[0]}')">${nums[0]}</button><button class="pwd-key" onclick="addPwdPart('رقم', '${nums[1]}')">${nums[1]}</button></div>
            <div class="key-row"><button class="pwd-key" onclick="addPwdPart('رمز', '${syms[0]}')">${syms[0]}</button><button class="pwd-key" onclick="addPwdPart('رمز', '${syms[1]}')">${syms[1]}</button></div>
        `;
    }
}

// --- Feedback & Handlers ---
function showFeedback(appId, msg, isSuccess) {
    const fb = document.getElementById(`${appId}-feedback`);
    fb.innerText = msg;
    fb.className = `feedback-msg show ${isSuccess ? 'success-msg' : 'error-msg'}`;
    
    addScore(isSuccess);
    if(isSuccess) playSound('win'); else playSound('error');

    // Update the progress dot color
    const tracker = document.getElementById(`${appId}-tracker`);
    if(tracker && tracker.children[appProgressIndex]) {
        tracker.children[appProgressIndex].classList.add(isSuccess ? 'correct' : 'wrong');
        tracker.children[appProgressIndex].classList.remove('current');
    }

    appProgressIndex++;
    
    setTimeout(() => {
        fb.classList.remove('show');
        if (appProgressIndex < MAX_QUESTIONS_PER_SESSION) {
            loadNextScenario();
        } else {
            // Finished all 10 questions for this session
            fb.innerText = "🎉 رائع! لقد أنهيت 10 تدريبات بنجاح!";
            fb.className = `feedback-msg show success-msg`;
            playSound('win');
            setTimeout(goHome, 2500);
        }
    }, 2000);
}
function hideFeedback() { document.querySelectorAll('.feedback-msg').forEach(f => f.classList.remove('show')); }

function submitPhish(isScamReported) {
    if (currentAppScenario.isScam) {
        if (isScamReported) showFeedback('phishing', 'أحسنت! رسالة خطيرة. +10 نقاط 🛡️', true);
        else showFeedback('phishing', 'خطأ! هذه رسالة احتيال! -5 نقاط ❌', false);
    } else {
        if (isScamReported) showFeedback('phishing', 'خطأ! هذه رسالة آمنة لا داعي للخوف منها. -5 نقاط ❌', false);
        else showFeedback('phishing', 'ممتاز! عرفت أنها آمنة. +10 نقاط ✅', true);
    }
}

function selectWifi(isSecure) {
    if (isSecure) showFeedback('wifi', 'ممتاز! شبكة آمنة. +10 نقاط 🔒', true);
    else showFeedback('wifi', 'احذر! شبكة مفتوحة. -5 نقاط 🛑', false);
}

function selectDownload(isSafe) {
    if (isSafe) showFeedback('browser', 'رائع! اختيار آمن. +10 نقاط ✅', true);
    else showFeedback('browser', 'توقف! هذا فخ. -5 نقاط 🐛', false);
}

function handleEmail(isReport) {
    if (currentAppScenario.isSpam) {
        if (isReport) showFeedback('email', 'بطل! مسحت الخطر. +10 نقاط 🗑️', true);
        else showFeedback('email', 'خطأ! لا ترسل بيانات للغرباء. -5 نقاط ❌', false);
    } else {
        if (isReport) showFeedback('email', 'خطأ! هذا إيميل حقيقي ومهم. -5 نقاط ❌', false); 
        else showFeedback('email', 'صحيح! استجابة ممتازة. +10 نقاط ✅', true);
    }
}

// --- Canvas ---
let canvas, ctx, isDrawing = false, blurredPixels = 0;
function initBlurCanvas() {
    canvas = document.getElementById('blurCanvas'); ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = 30; ctx.strokeStyle = 'rgba(0, 0, 0, 0.9)';
    canvas.addEventListener('mousedown', (e) => { isDrawing = true; draw(e); });
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', () => isDrawing = false);
    canvas.addEventListener('mouseout', () => isDrawing = false);
    canvas.addEventListener('touchstart', (e) => { isDrawing = true; draw(e.touches[0]); e.preventDefault(); });
    canvas.addEventListener('touchmove', (e) => { draw(e.touches[0]); e.preventDefault(); });
    canvas.addEventListener('touchend', () => isDrawing = false);
}
function draw(e) {
    if (!isDrawing) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    ctx.lineTo(x, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y); blurredPixels++;
}
function resetCanvas() { if(ctx) ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.beginPath(); blurredPixels = 0; }
function checkBlur() {
    if (blurredPixels > 20) showFeedback('privacy', 'بطل الخصوصية! +10 نقاط 📸', true);
    else showFeedback('privacy', 'خطأ! البيانات مكشوفة! -5 نقاط 🛑', false);
}

// --- Password ---
let pwdParts = { word: false, num: false, sym: false };
function addPwdPart(type, text) {
    playSound('click'); document.getElementById('pwd-box').innerText += text;
    if (type === 'كلمة') pwdParts.word = true;
    if (type === 'رقم') pwdParts.num = true;
    if (type === 'رمز') pwdParts.sym = true;
}
function checkPassword() {
    const boxText = document.getElementById('pwd-box').innerText;
    if (boxText.length === 0) { showFeedback('password', 'الباسورد فارغ!', false); return; }
    if (pwdParts.word && pwdParts.num && pwdParts.sym) showFeedback('password', 'باسورد قوي جداً! +10 نقاط 🗝️', true);
    else {
        let missing = [];
        if(!pwdParts.word) missing.push('كلمة'); if(!pwdParts.num) missing.push('رقم'); if(!pwdParts.sym) missing.push('رمز');
        showFeedback('password', `الباسورد ضعيف! ينقصك: ${missing.join(' و ')} (-5 نقاط)`, false);
    }
}

// --- Day 1 Academy (Premium Interactive Scenarios) ---
const day1Scenarios = [
    {
        type: 'dialog',
        character: 'assets/eman_character.png',
        text: 'مرحباً! أنا إيمان عمري 10 سنوات. استيقظت للتو وفحصت التابلت الخاص بي. هل تعلم ما هي الأجهزة التي تستخدمها للاتصال بالإنترنت؟',
        options: [
            { text: 'التابلت والهاتف 📱', isCorrect: true, msg: 'صحيح! الأجهزة الذكية توصلنا بالإنترنت.' },
            { text: 'الورقة والقلم 📝', isCorrect: false, msg: 'خطأ! الورقة لا تتصل بالإنترنت.', penalty: true }
        ],
        shieldUpdate: 0
    },
    {
        type: 'dialog',
        character: 'assets/eman_character.png',
        text: 'لقد التقطت صورة جميلة لكلبي "لوكي". أريد نشرها على الإنترنت. هل كل المعلومات آمنة للمشاركة؟',
        options: [
            { text: 'نعم، أنشر أي شيء! 🌍', isCorrect: false, msg: 'احذر! بعض المعلومات خاصة جداً.', penalty: true },
            { text: 'لا، بعض المعلومات خاصة 🔒', isCorrect: true, msg: 'ممتاز! دعنا نصنف المعلومات معاً.' }
        ],
        shieldUpdate: 1 // Unlocks piece 1
    },
    {
        type: 'sorting',
        cards: [
            { text: 'لوني المفضل 🎨', isPublic: true },
            { text: 'عنوان منزلي 🏠', isPublic: false },
            { text: 'اسم مدرستي 🏫', isPublic: false },
            { text: 'كلمة مروري 🔑', isPublic: false }
        ]
    },
    {
        type: 'dialog',
        character: 'assets/eman_sad.png',
        text: 'أوه لا! وصلتني رسالة غريبة تطلب مني عنوان منزلي لربح جائزة. ماذا يجب أن أفعل؟',
        options: [
            { text: 'أعطيهم العنوان 🏠', isCorrect: false, msg: 'خطأ خطير! لا تشارك عنوانك أبداً مع الغرباء.', penalty: true },
            { text: 'لا أشاركها أبداً 🛑', isCorrect: true, msg: 'بطل! المعلومات الشخصية يجب أن تبقى خاصة.' }
        ],
        shieldUpdate: 2
    },
    {
        type: 'dialog',
        character: 'assets/eman_sad.png',
        text: 'الرسالة فيها رابط غريب يقول "اضغط هنا". قبل أن أنقر عليه، من يجب أن أسأل؟',
        options: [
            { text: 'أسأل صديقي في اللعبة 🎮', isCorrect: false, msg: 'خطأ! يجب أن تسأل شخصاً بالغاً.', penalty: true },
            { text: 'أسأل شخصاً بالغاً موثوقاً 👩‍👦', isCorrect: true, msg: 'ممتاز! والدتي أو معلمي هم الأشخاص الموثوقين.' }
        ],
        shieldUpdate: 3
    },
    {
        type: 'dialog',
        character: 'assets/eman_character.png',
        text: 'شكراً لمساعدتي! لقد تعلمت أن: فكر قبل أن تنقر، واحمِ معلوماتك، واطلب المساعدة دائماً!',
        options: [
            { text: 'لقد أكملنا قواعد السلامة! 🛡️', isCorrect: true, msg: 'تهانينا! لقد اكتمل درع البيانات الخاص بك!' }
        ],
        shieldUpdate: 4
    }
];

let day1Index = 0;
let day1SortingIndex = 0;
let shieldParts = 0;

function renderDay1Scenario() {
    const container = document.getElementById('day1-scenario-container');
    container.innerHTML = '';
    hideFeedback();

    if (day1Index >= day1Scenarios.length) {
        container.innerHTML = `<h2 style="text-align:center; color:var(--success); font-size:2rem; margin-top:50px;">🎉 لقد أتممت مهام اليوم الأول بنجاح!</h2>`;
        setTimeout(goHome, 4000);
        return;
    }

    const sc = day1Scenarios[day1Index];
    if (sc.type === 'dialog') {
        let optsHTML = '';
        sc.options.forEach((opt, idx) => {
            optsHTML += `<button class="opt-btn" onclick="handleDay1Option(${idx})">${opt.text}</button>`;
        });

        container.innerHTML = `
            <div class="character-dialog">
                <img src="${sc.character}" class="character-avatar">
                <div class="dialog-bubble">${sc.text}</div>
            </div>
            <div class="dialog-options" style="margin-top:20px;">
                ${optsHTML}
            </div>
        `;
    } else if (sc.type === 'sorting') {
        const card = sc.cards[day1SortingIndex];
        container.innerHTML = `
            <h2 style="text-align:center; font-size:1.8rem; margin-bottom:10px;">عام أم خاص؟ 🤔</h2>
            <div class="sort-card">${card.text}</div>
            <div class="sort-actions">
                <button class="sort-btn public" onclick="handleDay1Sort(true)">عام 🌍</button>
                <button class="sort-btn private" onclick="handleDay1Sort(false)">خاص 🔒</button>
            </div>
        `;
    }
}

function handleDay1Option(optIdx) {
    const sc = day1Scenarios[day1Index];
    const opt = sc.options[optIdx];
    
    if (opt.isCorrect) {
        showFeedback('day1', opt.msg, true);
        if (sc.shieldUpdate !== undefined && sc.shieldUpdate > shieldParts) {
            shieldParts = sc.shieldUpdate;
            updateShieldDisplay();
        }
        day1Index++;
        setTimeout(renderDay1Scenario, 2500);
    } else {
        showFeedback('day1', opt.msg, false);
        if (opt.penalty) {
            showDirtyFootprint();
        }
    }
}

function handleDay1Sort(isPublicAnswer) {
    const sc = day1Scenarios[day1Index];
    const card = sc.cards[day1SortingIndex];
    
    if (isPublicAnswer === card.isPublic) {
        playSound('win');
        addScore(true);
        day1SortingIndex++;
        if (day1SortingIndex >= sc.cards.length) {
            // Finished sorting game
            day1SortingIndex = 0;
            day1Index++;
            showFeedback('day1', 'رائع! لقد قمت بتصنيف جميع المعلومات بنجاح! 🛡️', true);
            shieldParts = 2; // Unlock next shield part
            updateShieldDisplay();
            setTimeout(renderDay1Scenario, 2500);
        } else {
            renderDay1Scenario();
        }
    } else {
        showFeedback('day1', 'خطأ! ركز جيداً، هذه المعلومة ليست في المكان الصحيح.', false);
        showDirtyFootprint();
    }
}

function updateShieldDisplay() {
    const shieldImg = document.getElementById('data-shield-img');
    const statusText = document.getElementById('shield-status-text');
    
    if (shieldParts === 0) {
        statusText.innerText = "اجمع 4 أجزاء لاكتمال الدرع!";
    } else if (shieldParts === 4) {
        shieldImg.classList.remove('dimmed-shield');
        shieldImg.classList.add('glowing-shield');
        statusText.innerText = "اكتمل درع البيانات الخاص بك! 🛡️✨";
        playSound('win');
        
        // Notify admin via Firebase
        if (currentUser && currentUser.teamId) {
            const teamData = teamsConfig[currentUser.teamId];
            teamData.shieldComplete = true;
            db.ref('cyber_teams_config/' + currentUser.teamId).set(teamData);
        }
    } else {
        statusText.innerText = `الدرع يكتمل... (${shieldParts}/4)`;
        shieldImg.style.filter = `grayscale(${100 - (shieldParts*25)}%) opacity(${0.3 + (shieldParts*0.2)})`;
    }
}

function showDirtyFootprint() {
    playSound('error');
    const footprint = document.getElementById('dirty-footprint-overlay');
    footprint.classList.add('show-footprint');
    setTimeout(() => {
        footprint.classList.remove('show-footprint');
    }, 2500);
}

// Hook into openApp for Day1 Initialization
const originalOpenApp = openApp;
openApp = function(appId) {
    originalOpenApp(appId);
    if (appId === 'day1') {
        day1Index = 0;
        day1SortingIndex = 0;
        shieldParts = 0;
        document.getElementById('data-shield-img').className = 'dimmed-shield';
        updateShieldDisplay();
        renderDay1Scenario();
    }
};
