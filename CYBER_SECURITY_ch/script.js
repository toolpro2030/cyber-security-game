// --- Audio System ---
function playSound(id) {
    const sound = document.getElementById(`sfx-${id}`);
    if (sound) { sound.currentTime = 0; sound.play().catch(()=>{}); }
}

document.addEventListener('DOMContentLoaded', () => {
    initBlurCanvas();
    playSound('startup');
    loadTeamsToStartup();
    autoLogin(); // Session Persistence
});

// --- Profile & Student Login & Scoring ---
let currentUser = { name: "بطل", id: null };
let activeStudentListener = null; // Track listener to prevent leaks

function studentLogin() {
    const codeInput = document.getElementById('student-code-input').value.trim().toUpperCase();
    const passInput = document.getElementById('student-pass-input').value.trim();
    const errorMsg = document.getElementById('login-error-msg');

    if (codeInput === "" || passInput === "") {
        errorMsg.innerText = "الرجاء إدخال الكود وكلمة المرور!";
        errorMsg.style.display = 'block';
        playSound('error');
        return;
    }

    // Check if student exists in Firebase and password matches
    if (typeof db !== 'undefined') {
        const studentRef = db.ref('students/' + codeInput);
        studentRef.once('value').then((snapshot) => {
            if (!snapshot.exists()) {
                errorMsg.innerText = "هذا الكود غير موجود!";
                errorMsg.style.display = 'block';
                playSound('error');
                return;
            }
            
            const data = snapshot.val();
            
            if (data.isBlocked) {
                errorMsg.innerText = "⚠️ حسابك موقوف مؤقتاً! راجع المعلم.";
                errorMsg.style.display = 'block';
                playSound('error');
                return;
            }

            if (data.password !== passInput) {
                errorMsg.innerText = "كلمة المرور غير صحيحة!";
                errorMsg.style.display = 'block';
                playSound('error');
                return;
            }

            // Successful Login
            playSound('click');
            currentUser.id = codeInput;
            currentUser.name = data.name;
            
            // Save Session to prevent kicks
            localStorage.setItem('cyber_student_code', codeInput);
            localStorage.setItem('cyber_student_pass', passInput);
            
            // CRITICAL FIX: Detach any previous listener before creating a new one
            if (activeStudentListener) {
                activeStudentListener.off();
                activeStudentListener = null;
            }
            
            // Listen to live student updates (score, team, etc.)
            activeStudentListener = studentRef;
            studentRef.on('value', (s) => {
                const sData = s.val() || {};
                
                // Update Name if changed
                if(sData.name && currentUser.name !== sData.name) {
                    currentUser.name = sData.name;
                    document.getElementById('greeting-text').innerText = `مرحباً يا ${currentUser.name}!`;
                }

                // Update Score
                const scoreDisplay = document.getElementById('student-score-display');
                if(scoreDisplay) scoreDisplay.innerText = sData.totalScore || 0;
                
                // Update Current User info
                currentUser.teamId = sData.teamId;
                currentUser.teamName = sData.teamName;
                currentUser.activatedTeamId = sData.activatedTeamId;
                currentUser.totalScore = sData.totalScore || 0;
                
                // If blocked during session
                if (sData.isBlocked) {
                    // Clear session so autoLogin doesn't loop them back in
                    localStorage.removeItem('cyber_student_code');
                    localStorage.removeItem('cyber_student_pass');
                    // Detach listener before reloading
                    if(activeStudentListener) { activeStudentListener.off(); activeStudentListener = null; }
                    alert("⚠️ تم إيقاف حسابك مؤقتاً من قبل الإدارة.");
                    location.reload();
                }
                
                // Render Team Status UI
                renderTeamStatus();
            });

            document.getElementById('greeting-text').innerText = `مرحباً يا ${currentUser.name}!`;
            // Hide all possible pre-login screens
            document.getElementById('startup-screen').classList.remove('active');
            const loadingScreen = document.getElementById('session-loading-screen');
            if(loadingScreen) { loadingScreen.style.display = 'none'; loadingScreen.classList.remove('active'); }
            document.getElementById('home-screen').classList.add('active');
            errorMsg.style.display = 'none';

        }).catch((err) => {
            // If autoLogin fails (e.g. network down), restore the login screen gracefully
            const loadingScreen = document.getElementById('session-loading-screen');
            if(loadingScreen) { loadingScreen.style.display = 'none'; loadingScreen.classList.remove('active'); }
            document.getElementById('startup-screen').classList.add('active');
            errorMsg.innerText = "تعذر الاتصال بالخادم، تحقق من الإنترنت وأعد المحاولة.";
            errorMsg.style.color = '#ef4444';
            errorMsg.style.display = 'block';
        });
    } else {
        errorMsg.innerText = "قاعدة البيانات غير متصلة!";
        errorMsg.style.display = 'block';
    }
}

// Auto-Login (Session Persistence)
function autoLogin() {
    const savedCode = localStorage.getItem('cyber_student_code');
    const savedPass = localStorage.getItem('cyber_student_pass');
    if (savedCode && savedPass) {
        // Immediately hide login screen and show loading screen (no flash!)
        document.getElementById('startup-screen').classList.remove('active');
        const loadingScreen = document.getElementById('session-loading-screen');
        loadingScreen.style.display = 'flex';
        loadingScreen.classList.add('active');

        document.getElementById('student-code-input').value = savedCode;
        document.getElementById('student-pass-input').value = savedPass;
        studentLogin();
    }
}

// ============================
// 🛡️ TEAM ACTIVATION LOGIC
// ============================
function renderTeamStatus() {
    const container = document.getElementById('team-status-container');
    if (!container) return;

    if (!currentUser.teamId || currentUser.teamId === "") {
        container.innerHTML = `<span style="background:rgba(255,255,255,0.1); padding:5px 15px; border-radius:20px; font-size:0.9rem;">أنت لست منضماً لأي فريق حالياً</span>`;
        return;
    }

    // Dynamic Team Name Fallback
    let displayName = currentUser.teamName;
    if ((!displayName || displayName === "undefined") && typeof globalTeamsConfig !== "undefined" && globalTeamsConfig[currentUser.teamId]) {
        displayName = globalTeamsConfig[currentUser.teamId].name;
        currentUser.teamName = displayName; // Cache it
    }
    
    if (!displayName || displayName === "undefined") displayName = "فريق غير معروف";

    // Check if team is activated
    if (currentUser.activatedTeamId === currentUser.teamId) {
        container.innerHTML = `<span style="background:var(--success); color:white; padding:5px 15px; border-radius:20px; font-weight:bold; box-shadow:0 0 10px rgba(16,185,129,0.5);">فريق: ${displayName} <i class="fa-solid fa-check-circle"></i></span>`;
    } else {
        container.innerHTML = `
            <div style="background:rgba(239, 68, 68, 0.2); padding:10px; border-radius:10px; border:1px solid #ef4444; display:flex; align-items:center; justify-content:center; gap:10px; flex-wrap:wrap;">
                <span>أنت مسجل في <strong>${displayName}</strong>، أدخل باسوورد الفريق للتفعيل:</span>
                <input type="password" id="team-activation-pin" placeholder="باسوورد الفريق" style="padding:5px 10px; border-radius:5px; border:none; outline:none; font-size:1rem; width:120px; text-align:center;">
                <button onclick="activateTeam()" style="padding:5px 15px; background:#ef4444; color:white; border:none; border-radius:5px; cursor:pointer; font-weight:bold;">تفعيل 🚀</button>
            </div>
            <p id="team-activation-error" style="color:#ef4444; font-size:0.9rem; margin-top:5px; display:none;"></p>
        `;
    }
}

function activateTeam() {
    const pinInput = document.getElementById('team-activation-pin').value.trim();
    if (!pinInput) return;
    
    // Fetch teamsConfig if not already available, it usually is in globalTeamsConfig
    if(typeof globalTeamsConfig === "undefined" || !globalTeamsConfig[currentUser.teamId]) {
        alert("جاري تحميل بيانات الفرق، يرجى المحاولة بعد قليل...");
        return;
    }
    
    const teamData = globalTeamsConfig[currentUser.teamId];
    if (teamData && String(teamData.pin) === pinInput) {
        playSound('win');
        db.ref('students/' + currentUser.id + '/activatedTeamId').set(currentUser.teamId);
        // The listener will automatically call renderTeamStatus() and update the UI
    } else {
        playSound('error');
        const err = document.getElementById('team-activation-error');
        err.innerText = "باسوورد الفريق غير صحيح!";
        err.style.display = 'block';
    }
}

// ============================
// 👤 PROFILE SETTINGS LOGIC
// ============================
function openProfileModal() {
    playSound('click');
    const modal = document.getElementById('profile-modal');
    if (modal) {
        document.getElementById('edit-profile-name').value = currentUser.name;
        modal.style.display = 'flex';
    }
}

function closeProfileModal() {
    playSound('click');
    const modal = document.getElementById('profile-modal');
    if (modal) {
        modal.style.display = 'none';
    }
}

function saveProfileName() {
    const newName = document.getElementById('edit-profile-name').value.trim();
    if (!newName || newName.length < 2) {
        alert("الرجاء إدخال اسم صحيح لا يقل عن حرفين.");
        return;
    }
    
    // Save to Firebase
    db.ref('students/' + currentUser.id + '/name').set(newName).then(() => {
        playSound('win');
        closeProfileModal();
        // The student listener will automatically pick up the new name and update the greeting
    }).catch(err => {
        alert("حدث خطأ أثناء حفظ الاسم: " + err.message);
    });
}

function studentLogout() {
    playSound('click');
    if(confirm("هل أنت متأكد من تسجيل الخروج؟")) {
        localStorage.removeItem('cyber_student_code');
        localStorage.removeItem('cyber_student_pass');
        location.reload();
    }
}

// Universal function to update student stats per game
function updateStudentStats(gameId, isCorrect, points) {
    if (!currentUser.id || typeof db === 'undefined') return;
    
    const studentRef = db.ref('students/' + currentUser.id);
    
    // Use Firebase transaction for atomic updates (safe with 90+ students)
    studentRef.transaction((data) => {
        if (!data) return data;
        
        data.totalScore = (data.totalScore || 0) + points;
        
        if (!data.stats) data.stats = {};
        if (!data.stats[gameId]) data.stats[gameId] = { correct: 0, wrong: 0, score: 0 };
        
        if(isCorrect) {
            data.stats[gameId].correct = (data.stats[gameId].correct || 0) + 1;
        } else {
            data.stats[gameId].wrong = (data.stats[gameId].wrong || 0) + 1;
        }
        data.stats[gameId].score = (data.stats[gameId].score || 0) + points;
        
        return data;
    });

}

// Global hook for showFeedback to automatically track stats if a gameId is passed
window.showFeedback = function(gameId, msg, isSuccess) {
    // Automatically track stats in Firebase
    updateStudentStats(gameId, isSuccess, isSuccess ? 10 : 0);
    
    // UI logic for showFeedback:
    const notification = document.getElementById('notification-banner');
    const notifText = document.getElementById('notif-text');
    if (notification && notifText) {
        notifText.innerText = msg;
        notification.style.backgroundColor = isSuccess ? '#10b981' : '#ef4444';
        notification.classList.add('show');
        setTimeout(() => notification.classList.remove('show'), 3000);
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
    document.getElementById('custom-cert-name').value = currentUser.name;
    document.getElementById('cert-team-name').innerText = currentUser.teamName;
    document.getElementById('cert-score').innerText = `${currentUser.totalScore || 0} 🌟`;
    
    const today = new Date();
    document.getElementById('cert-date').innerText = today.toLocaleDateString('en-GB');
    
    document.querySelectorAll('.app-screen').forEach(s => s.classList.remove('active'));
    document.getElementById('cert-screen').classList.add('active');
}

function updateCertName() {
    const customName = document.getElementById('custom-cert-name').value.trim();
    if(customName) {
        document.getElementById('cert-name').innerText = customName;
        playSound('click');
    }
}

function downloadCertificate() {
    playSound('click');
    const certArea = document.getElementById('print-cert-area');
    
    // Using html2canvas to capture the certificate as an image
    html2canvas(certArea, { scale: 2, backgroundColor: null }).then(canvas => {
        const link = document.createElement('a');
        link.download = `شهادة_بطل_السايبر_${document.getElementById('cert-name').innerText}.png`;
        link.href = canvas.toDataURL("image/png");
        link.click();
    });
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

// Hook into openApp for App Initializations
const originalOpenApp = openApp;
openApp = function(appId) {
    originalOpenApp(appId);
    if (appId === 'day1') {
        day1Index = 0; day1SortingIndex = 0; shieldParts = 0;
        document.getElementById('data-shield-img').className = 'dimmed-shield';
        updateShieldDisplay(); renderDay1Scenario();
    }
    if (appId === 'detective') initDetective();
    if (appId === 'speedsort') initSpeedSort();
    if (appId === 'identity') initIdentity();
    if (appId === 'karim') initKarim();
    if (appId === 'selfie') initSelfie();
    if (appId === 'day2') initDay2();
    if (appId === 'day3') initDay3();
    if (appId === 'leaderboard') initLeaderboard();
    if (appId === 'permissions') initPermissions();
    if (appId === 'mfa') initMFA();
    if (appId === 'email') initPhishingGame();
    if (appId === 'password') initPasswordGame();
    if (appId === 'firewall') initFirewall();
    if (appId === 'vpn') initVPN();
    if (appId === 'social') initSocial();
    if (appId === 'loghunter') initLogHunter();
    if (appId === 'cipher') initCipher();
    if (appId === 'cracksim') initCrackSim();
    if (appId === 'mfasort') initMFASort();
};

// ============================
// 🔍 DETECTIVE FOOTPRINT GAME
// ============================
const detectiveCases = [
    {
        title: "ملف التحقيق #001: الصورة المشبوهة",
        intro: "صادق نشر صورة على الإنترنت. ساعدنا في اكتشاف المعلومات الخطيرة في الصورة!",
        clues: [
            { text: "🙂 لون قميصه الأزرق", isDanger: false, lesson: "لون الملابس عادةً آمن للنشر، لكن احرص من تفاصيل أخرى!" },
            { text: "🏠 لوحة منزله رقم 15", isDanger: true, lesson: "⚠️ رقم المنزل يمكن أي شخص من معرفة عنوانك الحقيقي! لا تظهر أرقام المنازل في صورك." },
            { text: "⚽ كرته المفضلة", isDanger: false, lesson: "الاهتمامات العامة مثل الكرة آمنة للمشاركة مع الأصدقاء." },
            { text: "🏫 اسم مدرسته على الحقيبة", isDanger: true, lesson: "⚠️ اسم المدرسة يُعرِّف الغرباء بمكانك اليومي وأوقات تحركاتك! غطِّ شعار المدرسة في الصور." },
            { text: "📅 تاريخ ميلاده في الكادر", isDanger: true, lesson: "⚠️ تاريخ الميلاد معلومة شخصية تُستخدم في سرقة الهوية! لا تكتبه أو تظهره في الصور." },
            { text: "🌳 الحديقة العامة خلفه", isDanger: false, lesson: "الأماكن العامة المشهورة مقبولة في الصور، لكن تجنب الأماكن الخاصة." },
        ],
        dangerCount: 3
    },
    {
        title: "ملف التحقيق #002: البيو المريب",
        intro: "نورا كتبت وصفاً لحسابها. احكم: أي كلمة تكشف معلومة سرية خطيرة؟",
        clues: [
            { text: "🎨 أحب الرسم والألوان", isDanger: false, lesson: "الهوايات العامة آمنة للمشاركة مع العالم!" },
            { text: "📍 أسكن في شارع الزهراء", isDanger: true, lesson: "⚠️ ذكر اسم الشارع يكشف مكان سكنك! استخدم اسم المدينة فقط إذا احتجت." },
            { text: "🐱 لدي قطة اسمها لولو", isDanger: false, lesson: "الحيوانات الأليفة مثالية للمشاركة، هي لا تكشف معلوماتك الشخصية." },
            { text: "📞 رقمي 012XXXXXXX", isDanger: true, lesson: "⚠️ رقم الهاتف خطر جداً! يتيح لأي شخص الاتصال بك مباشرة أو تتبع موقعك." },
            { text: "⭐ أحب الرياضيات", isDanger: false, lesson: "المواد الدراسية المفضلة آمنة تماماً للمشاركة." },
            { text: "🏦 رقم حسابنا البنكي", isDanger: true, lesson: "⚠️ رقم البنك خطر للغاية! لا تشاركه مع أحد أبداً، حتى الأصدقاء." },
        ],
        dangerCount: 3
    },
    {
        title: "ملف التحقيق #003: رسالة مجهولة",
        intro: "وصل لأحمد رسالة من شخص مجهول. ما هي المعلومات التي لا يجب أن يشاركها؟",
        clues: [
            { text: "🎮 لعبته المفضلة Minecraft", isDanger: false, lesson: "الألعاب المفضلة آمنة للمشاركة مع الأصدقاء الحقيقيين." },
            { text: "🔑 كلمة المرور: ahmed2015", isDanger: true, lesson: "⚠️ كلمة المرور سر خاص جداً! لا تشاركها مع أي شخص حتى أفضل صديق!" },
            { text: "🌈 لونه المفضل الأزرق", isDanger: false, lesson: "الألوان المفضلة معلومة بسيطة آمنة تماماً." },
            { text: "🏠 عنوانه: مدينة نصر، شارع 9", isDanger: true, lesson: "⚠️ العنوان التفصيلي خطير! يمكن أن يأتيك شخص غريب لمنزلك." },
            { text: "⚽ فريقه المفضل الأهلي", isDanger: false, lesson: "الفرق الرياضية آمنة للمشاركة، هي لا تكشف أي معلومات خاصة." },
            { text: "📸 صورته بالبيت بالبيجاما", isDanger: true, lesson: "⚠️ الصور المنزلية قد تكشف شكل بيتك وأشياء ثمينة فيه. لا ترسل صور المنزل لغرباء." },
        ],
        dangerCount: 3
    },
    {
        title: "ملف التحقيق #004: قائمة التسوق",
        intro: "سارة كتبت منشوراً عاماً. ما الذي يجب إزالته قبل النشر؟",
        clues: [
            { text: "🍕 تحب أكل البيتزا", isDanger: false, lesson: "الطعام المفضل معلومة عامة لا ضرر منها." },
            { text: "🆔 رقم بطاقتها الوطنية", isDanger: true, lesson: "⚠️ رقم الهوية الوطنية خطر شديد! يُستخدم في سرقة الهوية والاحتيال المالي." },
            { text: "🎵 أغنيتها المفضلة", isDanger: false, lesson: "الأغاني المفضلة تعبير عام آمن تماماً للمشاركة." },
            { text: "🏫 جدولها الدراسي اليومي", isDanger: true, lesson: "⚠️ الجدول اليومي يكشف أوقات وجودك في أماكن محددة، وهو معلومة خطيرة." },
            { text: "☀️ تحب الطقس الجميل", isDanger: false, lesson: "التعبير عن الطقس المفضل آمن ولا يكشف أي معلومات شخصية." },
            { text: "📱 كلمة مرور هاتفها 1234", isDanger: true, lesson: "⚠️ كلمة مرور الهاتف خاصة جداً! واستخدام 1234 ضعيف جداً، غيّريه فوراً!" },
        ],
        dangerCount: 3
    }
];
let detectiveIdx = 0;
let detectiveFound = 0;
let detectiveTotal = 0;
let detectiveMistakes = 0;

function initDetective() {
    detectiveIdx = 0;
    detectiveMistakes = 0;
    renderDetectiveCase();
}

function renderDetectiveCase() {
    const c = detectiveCases[detectiveIdx % detectiveCases.length];
    detectiveFound = 0;
    detectiveTotal = c.dangerCount;
    // Shuffle clues
    const shuffled = [...c.clues].sort(() => Math.random() - 0.5);
    let cluesHTML = shuffled.map((cl, i) =>
        `<div class="clue-item" id="clue-${i}" onclick="checkClue(${i})" data-danger="${cl.isDanger}" data-lesson="${encodeURIComponent(cl.lesson)}">${cl.text}</div>`
    ).join('');
    const caseNum = detectiveIdx + 1;
    document.getElementById('detective-case').innerHTML = `
        <div class="case-title">🔍 ${c.title}</div>
        <p style="text-align:center; opacity:0.8; margin-bottom:5px; font-size:1rem;">${c.intro}</p>
        <p style="text-align:center; color:#fbbf24; font-weight:bold; font-size:1.1rem;">🖱️ اضغط على كل معلومة تعتقد أنها <span style="color:#ef4444;">خطيرة</span>!</p>
        <div style="text-align:center; color:#a78bfa; font-size:0.9rem; margin-bottom:10px;">الهدف: إيجاد ${c.dangerCount} معلومات خطيرة من أصل ${c.clues.length}</div>
        <div class="clue-items">${cluesHTML}</div>
        <div class="detective-lesson" id="detective-lesson"></div>
        <div class="case-report" id="detective-report" style="display:none;"></div>
    `;
}

function checkClue(idx) {
    const el = document.getElementById(`clue-${idx}`);
    if (!el || el.classList.contains('danger') || el.classList.contains('safe')) return;
    const isDanger = el.dataset.danger === 'true';
    const lesson = decodeURIComponent(el.dataset.lesson);
    const lessonEl = document.getElementById('detective-lesson');
    if (isDanger) {
        el.classList.add('danger');
        detectiveFound++;
        playSound('win');
        addScore(true);
        lessonEl.innerHTML = `✅ <strong>صواب!</strong> ${lesson}`;
        lessonEl.className = 'detective-lesson show';
        lessonEl.style.borderColor = '#10b981';
        lessonEl.style.background = 'rgba(16,185,129,0.15)';
        if (detectiveFound >= detectiveTotal) {
            const stars = detectiveMistakes === 0 ? '⭐⭐⭐' : detectiveMistakes <= 2 ? '⭐⭐' : '⭐';
            setTimeout(() => {
                document.getElementById('detective-report').style.display = 'block';
                document.getElementById('detective-report').innerHTML = `
                    <strong>🎖️ تقرير المحقق:</strong> وجدت كل الأدلة! ${stars}<br>
                    أخطاء: ${detectiveMistakes} | نقاط مكتسبة: ${detectiveFound * 10}`;
            }, 500);
            detectiveIdx++;
            if (detectiveIdx < detectiveCases.length) {
                setTimeout(renderDetectiveCase, 4000);
            } else {
                setTimeout(() => {
                    showFeedback('detective', '🏆 أكملت كل ملفات التحقيق! أنت محقق رقمي حقيقي!', true);
                    detectiveIdx = 0;
                }, 1000);
            }
        } else {
            showFeedback('detective', `✅ صحيح! تبقى ${detectiveTotal - detectiveFound}`, true);
        }
    } else {
        el.classList.add('safe');
        detectiveMistakes++;
        playSound('error');
        lessonEl.innerHTML = `💡 <strong>تعلّم:</strong> ${lesson}`;
        lessonEl.className = 'detective-lesson show';
        lessonEl.style.borderColor = '#fbbf24';
        lessonEl.style.background = 'rgba(251,191,36,0.15)';
        showFeedback('detective', `❌ هذه المعلومة آمنة! اقرأ التعليم أسفله وحاول مرة أخرى`, false);
    }
}

// ============================
// ⏳ SPEED SORT GAME
// ============================
const speedSortCards = [
    { text: 'لوني المفضل 🎨', isPublic: true },
    { text: 'عنوان منزلي 🏠', isPublic: false },
    { text: 'اسم مدرستي 🏫', isPublic: false },
    { text: 'رياضتي المفضلة ⚽', isPublic: true },
    { text: 'رقم هاتفي 📞', isPublic: false },
    { text: 'كلمة المرور 🔑', isPublic: false },
    { text: 'هوايتي 🎮', isPublic: true },
    { text: 'تاريخ ميلادي 🎂', isPublic: false },
    { text: 'طعامي المفضل 🍕', isPublic: true },
    { text: 'رقم بطاقتي 💳', isPublic: false },
];
let speedIdx = 0;
let speedScore = 0;
let speedCombo = 0;
let speedTimer = null;
let speedSeconds = 30;

function initSpeedSort() {
    speedIdx = Math.floor(Math.random() * speedSortCards.length);
    speedScore = 0; speedCombo = 0; speedSeconds = 30;
    clearInterval(speedTimer);
    document.getElementById('combo-text').textContent = 'x1';
    document.getElementById('timer-display').textContent = '30';
    document.getElementById('sand-top').style.height = '50%';
    document.getElementById('sand-bottom').style.height = '5px';
    renderSpeedCard();
    speedTimer = setInterval(speedTick, 1000);
}

function speedTick() {
    speedSeconds--;
    document.getElementById('timer-display').textContent = speedSeconds;
    const pct = (speedSeconds / 30) * 50;
    document.getElementById('sand-top').style.height = pct + '%';
    document.getElementById('sand-bottom').style.height = (50 - pct) + 'px';
    if (speedSeconds <= 0) {
        clearInterval(speedTimer);
        endSpeedSort();
    }
}

function renderSpeedCard() {
    const card = speedSortCards[speedIdx % speedSortCards.length];
    const el = document.getElementById('falling-card');
    el.style.animation = 'none'; el.offsetHeight;
    el.style.animation = '';
    el.textContent = card.text;
}

function handleSpeedSort(isPublicAnswer) {
    const card = speedSortCards[speedIdx % speedSortCards.length];
    if (isPublicAnswer === card.isPublic) {
        speedCombo++;
        speedScore += speedCombo;
        playSound('win');
        const mult = Math.min(speedCombo, 4);
        document.getElementById('combo-text').textContent = `x${mult}`;
        document.getElementById('combo-text').style.color = ['#fbbf24','#f59e0b','#f97316','#ef4444'][mult-1];
        showFeedback('speedsort', `✅ صحيح! +${speedCombo} نقطة`, true);
    } else {
        speedCombo = 0;
        playSound('error');
        document.getElementById('combo-text').textContent = 'x1';
        document.getElementById('combo-text').style.color = '#fbbf24';
        showFeedback('speedsort', `❌ خطأ!`, false);
    }
    speedIdx++;
    renderSpeedCard();
}

function endSpeedSort() {
    document.getElementById('falling-card-area').innerHTML = `
        <div class="speedsort-result">
            <h2>⏰ انتهى الوقت!</h2>
            <p>مجموع نقاطك: <strong style="color:#fbbf24;">${speedScore}</strong></p>
            <button class="play-again-btn" onclick="initSpeedSort()">🔄 العب مرة أخرى</button>
        </div>`;
    // Report to Firebase
    if (currentUser && currentUser.teamId) {
        const teamData = teamsConfig[currentUser.teamId];
        teamData.score = (teamData.score || 0) + speedScore;
        db.ref('cyber_teams_config/' + currentUser.teamId).set(teamData);
    }
}

// ============================
// 🏗️ IDENTITY BUILDER
// ============================
const identityData = { nickname: null, avatar: null, interest1: null, interest2: null };
const identitySteps = [
    { key: 'nickname', label: '📛 اختر اسمك المستعار (لا تستخدم اسمك الحقيقي!)', opts: ['بطل السايبر', 'نجم الأمان', 'صقر الرقمي', 'قمر الإنترنت'] },
    { key: 'avatar', label: '🎭 اختر صورتك الرمزية', opts: ['🦸', '🤖', '🦊', '🐉', '🦋', '⚡'] },
    { key: 'interest1', label: '🎯 هوايتك الأولى', opts: ['القراءة 📚', 'الرسم 🎨', 'الرياضة ⚽', 'الموسيقى 🎵'] },
    { key: 'interest2', label: '⭐ هوايتك الثانية', opts: ['الطبخ 🍳', 'البرمجة 💻', 'السفر ✈️', 'الألعاب 🎮'] },
];
let identityStepIdx = 0;

function initIdentity() {
    identityStepIdx = 0;
    Object.keys(identityData).forEach(k => identityData[k] = null);
    renderIdentityStep();
}

function renderIdentityStep() {
    const container = document.getElementById('identity-builder-steps');
    container.innerHTML = '';
    identitySteps.forEach((step, si) => {
        const stepEl = document.createElement('div');
        stepEl.className = 'identity-step';
        const optsHTML = step.opts.map(o =>
            `<div class="identity-option ${identityData[step.key]===o?'selected':''}" onclick="selectIdentityOption('${step.key}','${o}',this)">${o}</div>`
        ).join('');
        stepEl.innerHTML = `<h3>${step.label}</h3><div class="identity-options">${optsHTML}</div>`;
        container.appendChild(stepEl);
    });
    const allDone = Object.values(identityData).every(v => v !== null);
    if (allDone) {
        container.innerHTML += `<button class="identity-complete-btn" onclick="completeIdentity()">✅ احفظ هويتي الآمنة!</button>`;
    }
}

function selectIdentityOption(key, val, el) {
    identityData[key] = val;
    el.closest('.identity-options').querySelectorAll('.identity-option').forEach(o => o.classList.remove('selected'));
    el.classList.add('selected');
    // Update live preview
    if (key === 'nickname') document.getElementById('id-name-display').textContent = val;
    if (key === 'avatar') document.getElementById('id-avatar-circle').textContent = val;
    if (key === 'interest1' || key === 'interest2') {
        const i1 = identityData.interest1 || '...';
        const i2 = identityData.interest2 || '...';
        document.getElementById('id-interests-display').textContent = `${i1} | ${i2}`;
    }
    renderIdentityStep();
}

function completeIdentity() {
    playSound('win');
    showFeedback('identity', `🎉 تم! هويتك الآمنة: "${identityData.nickname}" جاهزة!`, true);
    addScore(true);
    // Animate card
    document.getElementById('identity-card-preview').style.transform = 'scale(1.1) rotate(2deg)';
    setTimeout(() => {
        document.getElementById('identity-card-preview').style.transform = 'scale(1) rotate(0deg)';
    }, 500);
}

// ============================
// 📱 KARIM STORY
// ============================
const karimScenes = [
    { char: 'assets/karim_character.png', text: 'مرحباً! أنا كريم. أحب ألعاب الفيديو جداً! اليوم أثناء اللعب وجدت طلب صداقة من شخص لا أعرفه يقول إنه "SuperGamer123"', options: [
        { text: 'أقبل الطلب فوراً! 🎮', isCorrect: false, msg: 'خطأ! لا تقبل طلبات الغرباء.', villain: true },
        { text: 'أتجاهل الطلب 🛑', isCorrect: true, msg: 'ممتاز! تجاهل طلبات الغرباء قرار حكيم.' }
    ]},
    { char: 'assets/karim_character.png', text: 'الغريب أرسل لي رسالة: "أنا أفضل لاعب في المنطقة، أخبرني في أي حي تسكن لنلعب معاً؟"', options: [
        { text: 'أخبره بالحي 📍', isCorrect: false, msg: 'خطر! لا تخبر الغرباء بعنوانك أبداً.', villain: true },
        { text: 'أرفض وأبلغ والدي 👨‍👧', isCorrect: true, msg: 'بطل! البالغون الموثوقون هم أفضل سلاح.' }
    ]},
    { char: 'assets/karim_character.png', text: 'الغريب يقول: "أعطني كلمة مرور حسابك وسأعطيك أقوى شخصية في اللعبة!"', options: [
        { text: 'أعطيه الباسورد 🔑', isCorrect: false, msg: 'خطر شديد! لا تشارك كلمة مرورك أبداً!', villain: true },
        { text: 'أرفض وأحذف المحادثة 🗑️', isCorrect: true, msg: 'ممتاز! وأبلّغ والديك فوراً!' }
    ]},
    { char: 'assets/karim_character.png', text: '🏆 لقد حمى كريم نفسه! تعلمنا أن: لا نقبل طلبات الغرباء، ولا نشارك عنواننا أو كلمة مرورنا. نطلب المساعدة دائماً!', options: [
        { text: '✅ أنا بطل مثل كريم!', isCorrect: true, msg: 'تهانينا! أنت محقق رقمي حقيقي! 🛡️' }
    ]}
];
let karimIdx = 0;

function initKarim() {
    karimIdx = 0;
    renderKarimScene();
}

function renderKarimScene() {
    if (karimIdx >= karimScenes.length) {
        document.getElementById('karim-scene-container').innerHTML = `<h2 style="text-align:center;color:var(--success);font-size:2rem;">🎉 أنهيت قصة كريم بنجاح!</h2>`;
        setTimeout(goHome, 3000);
        return;
    }
    const sc = karimScenes[karimIdx];
    const optsHTML = sc.options.map((o, i) =>
        `<button class="opt-btn" onclick="handleKarimChoice(${i})">${o.text}</button>`
    ).join('');
    document.getElementById('karim-scene-container').innerHTML = `
        <div class="character-dialog">
            <img src="${sc.char}" class="character-avatar">
            <div class="dialog-bubble">${sc.text}</div>
        </div>
        <div class="dialog-options" style="margin-top:15px;">${optsHTML}</div>
    `;
    document.getElementById('villain-overlay').classList.remove('show-villain');
}

function handleKarimChoice(idx) {
    const sc = karimScenes[karimIdx];
    const opt = sc.options[idx];
    if (opt.isCorrect) {
        showFeedback('karim', opt.msg, true);
        addScore(true);
        karimIdx++;
        setTimeout(renderKarimScene, 2500);
    } else {
        showFeedback('karim', opt.msg, false);
        if (opt.villain) {
            document.getElementById('villain-overlay').classList.add('show-villain');
            setTimeout(() => document.getElementById('villain-overlay').classList.remove('show-villain'), 2000);
        }
        playSound('error');
    }
}

// ============================
// 📸 SELFIE PROBLEM GAME - Free Exploration
// ============================
const selfieScenarios = [
    {
        image: 'assets/selfie_photo.png',
        title: '🔍 افحص صورة داليا! اضغط في أي مكان تشك أنه يحتوي معلومة خطيرة',
        hotspots: [
            { top: 15, left: 25, radius: 12, label: 'عنوان المنزل 🏠', lesson: 'لوحة العنوان تكشف مكان سكنك للغرباء! تأكد من إخفائها قبل النشر.' },
            { top: 42, left: 25, radius: 12, label: 'اسم المدرسة 🏫', lesson: 'اسم مدرستك يسهل على الغرباء تتبعك ومعرفة مكانك! يجب ألا يظهر أبداً.' },
            { top: 70, left: 20, radius: 12, label: 'صورة عائلية 👨‍👩‍👧', lesson: 'نشر صور العائلة قد ينتهك خصوصيتهم ويعرضهم للخطر. استأذنهم دائماً!' },
            { top: 68, left: 40, radius: 10, label: 'تاريخ الميلاد 🎂', lesson: 'أي أوراق أو ملصقات قد تحتوي على تاريخ ميلادك! هذه معلومة تستخدم لسرقة الهوية.' },
            { top: 38, left: 80, radius: 12, label: 'رقم الهاتف 📞', lesson: 'شاشة الهاتف قد تكشف أرقام هواتف ومحادثات خاصة دون أن تنتبه!' }
        ]
    }
];
let selfieFound = 0;
let selfieScenarioIdx = 0;
let selfieHotspotsFound = [];

function initSelfie() {
    selfieFound = 0;
    selfieScenarioIdx = 0;
    loadSelfieScenario();
}

function loadSelfieScenario() {
    const sc = selfieScenarios[selfieScenarioIdx % selfieScenarios.length];
    selfieHotspotsFound = sc.hotspots.map(() => false);
    selfieFound = 0;
    document.getElementById('selfie-found-count').textContent = '0';
    document.getElementById('selfie-total').textContent = sc.hotspots.length;
    document.getElementById('selfie-progress-fill').style.width = '0%';
    document.querySelector('.selfie-title').textContent = sc.title;
    document.getElementById('selfie-photo-img').src = sc.image;

    const wrapper = document.getElementById('selfie-photo-wrapper');
    // Remove old hotspots, lesson popup, ripples
    wrapper.querySelectorAll('.hotspot, .selfie-lesson-popup, .click-ripple').forEach(el => el.remove());

    // Add INVISIBLE hotspots (student discovers by clicking)
    sc.hotspots.forEach((hs, i) => {
        const el = document.createElement('div');
        el.className = 'hotspot';
        el.id = `hs-${i}`;
        el.style.top = hs.top + '%';
        el.style.left = hs.left + '%';
        el.innerHTML = `<div class="hotspot-badge">${hs.label}</div>`;
        // NO click handler on hotspot - handled by wrapper click
        wrapper.appendChild(el);
    });

    // Add lesson popup element
    const popup = document.createElement('div');
    popup.className = 'selfie-lesson-popup';
    popup.id = 'selfie-lesson-popup';
    wrapper.appendChild(popup);

    // Wrapper click = free exploration
    wrapper.onclick = (e) => handleSelfieClick(e, sc);
}

function handleSelfieClick(e, sc) {
    const wrapper = document.getElementById('selfie-photo-wrapper');
    const rect = wrapper.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;

    // Show click ripple
    const ripple = document.createElement('div');
    ripple.className = 'click-ripple';
    ripple.style.left = xPct + '%';
    ripple.style.top = yPct + '%';
    wrapper.appendChild(ripple);
    setTimeout(() => ripple.remove(), 900);

    // Check if near any undiscovered hotspot
    let found = false;
    sc.hotspots.forEach((hs, i) => {
        if (selfieHotspotsFound[i]) return;
        const dist = Math.sqrt(Math.pow(xPct - hs.left, 2) + Math.pow(yPct - hs.top, 2));
        if (dist < hs.radius) {
            found = true;
            selfieHotspotsFound[i] = true;
            selfieFound++;
            const hsEl = document.getElementById(`hs-${i}`);
            hsEl.classList.add('found');
            playSound('win');
            addScore(true);
            // Show lesson popup
            showSelfieLesson(hs.label, hs.lesson, true);
            document.getElementById('selfie-found-count').textContent = selfieFound;
            const pct = (selfieFound / sc.hotspots.length) * 100;
            document.getElementById('selfie-progress-fill').style.width = pct + '%';
            if (selfieFound >= sc.hotspots.length) {
                setTimeout(() => {
                    if (selfieScenarioIdx + 1 < selfieScenarios.length) {
                        showSelfieLesson('✅ ممتاز!', 'وجدت كل المعلومات الخطيرة! سيتم الانتقال للصورة التالية...', true);
                        selfieScenarioIdx++;
                        setTimeout(loadSelfieScenario, 3000);
                    } else {
                        showSelfieLesson('🏆 بطل!', 'أنهيت جميع الصور! أنت الآن خبير في اكتشاف المعلومات الخطيرة في الصور!', true);
                        setTimeout(goHome, 4000);
                    }
                }, 1000);
            }
        }
    });

    if (!found) {
        showSelfieLesson('🔍 استمر في البحث', 'لا توجد معلومة خطيرة هنا. تفحص الزوايا والتفاصيل في الخلفية بعناية!', false);
    }
}

function showSelfieLesson(title, text, isSuccess) {
    const popup = document.getElementById('selfie-lesson-popup');
    if (!popup) return;
    popup.innerHTML = `<strong>${title}:</strong> ${text}`;
    popup.style.background = isSuccess ? 'rgba(16,185,129,0.95)' : 'rgba(100,116,139,0.95)';
    popup.classList.add('show');
    clearTimeout(window._selfiePopupTimer);
    window._selfiePopupTimer = setTimeout(() => popup.classList.remove('show'), 3500);
}

// ============================
// ⭐ GOLDEN STAR (from Admin)
// ============================
function showGoldenStar(message) {
    const overlay = document.getElementById('golden-star-overlay');
    document.getElementById('star-message').textContent = message || '⭐ نجمة التقدير!';
    overlay.classList.add('show');
    playSound('win');
    setTimeout(() => overlay.classList.remove('show'), 3000);
}

// Listen for star events from Firebase
if (typeof db !== 'undefined') {
    db.ref('star_events').on('value', snap => {
        const data = snap.val();
        if (!data) return;
        if (currentUser && (data.teamId === currentUser.teamId || data.teamId === 'all')) {
            if (data.timestamp && Date.now() - data.timestamp < 5000) {
                showGoldenStar(data.message || '⭐ نجمة التقدير!');
            }
        }
    });

    // Listen for Live Poll events
    db.ref('live_poll').on('value', snap => {
        const poll = snap.val();
        if (!poll || !poll.active) return;
        if (Date.now() - poll.timestamp < 10000) showPollOnTablet(poll);
    });
}

// Live Poll on Tablet
function showPollOnTablet(poll) {
    const banner = document.getElementById('notification-banner');
    document.getElementById('notif-text').textContent = `📊 سؤال المعلم: ${poll.question}`;
    banner.classList.add('show');
    setTimeout(() => banner.classList.remove('show'), 8000);
}

// ============================
// 🕵️‍♂️ PHISHING DETECTIVE (Day 2)
// ============================
const phishingScenarios = [
    { sender: "admin@roblox-free.com", subject: "تحذير: إغلاق حسابك!", body: "سيتم إغلاق حسابك خلال 24 ساعة! أرسل كلمة المرور فوراً لتأكيد هويتك.", isPhishing: true, reason: "إلحاح شديد وطلب لكلمة المرور (الباسوورد)." },
    { sender: "teacher@school.edu", subject: "موعد الاختبار", body: "تذكير: اختبار العلوم غداً الساعة 9 صباحاً. بالتوفيق.", isPhishing: false, reason: "المرسل معروف وموثوق ولا يطلب معلومات سرية." },
    { sender: "prize@unknown-scam.net", subject: "مبروك ربحت آيفون 15!", body: "لقد ربحت الهاتف الجديد! اضغط على الرابط الغريب وأدخل بيانات بطاقتك البنكية.", isPhishing: true, reason: "عرض مبالغ فيه (جيد جداً لدرجة يصعب تصديقها) ويطلب بيانات مالية." },
    { sender: "netflix-support@netfIix.com", subject: "تجديد الاشتراك", body: "فشل تجديد اشتراكك. الرجاء الدخول للرابط التالي (netfIix.com) وإدخال بطاقتك.", isPhishing: true, reason: "رابط غريب (احتيال في اسم الموقع netfIix بدلا من netflix)." },
    { sender: "coach@sports-club.com", subject: "تدريب اليوم", body: "تم تأجيل تدريب كرة القدم اليوم إلى الساعة 5 مساءً بسبب الأمطار.", isPhishing: false, reason: "بريد عادي لا يحتوي على روابط غريبة أو طلب لمعلومات." },
    { sender: "epic-games-support@vbucks-generator.xyz", subject: "10,000 V-Bucks مجاناً!", body: "لقد تم اختيارك كأفضل لاعب! ادخل حسابك وكلمة المرور لتحصل على الهدية.", isPhishing: true, reason: "طلب كلمة المرور من أجل هدية (طعم للاختراق)." },
    { sender: "ahmad.friend@hacked-mail.com", subject: "مساعدة طارئة!", body: "أنا صديقك أحمد، لقد فقدت حقيبتي في الشارع، أرسل لي كارت شحن بـ 100 جنيه فوراً على هذا الرقم.", isPhishing: true, reason: "طلب أموال بشكل طارئ. قد يكون حساب صديقك مخترقاً (Social Engineering)." },
    { sender: "library@school.edu", subject: "الكتب المستعارة", body: "عزيزي الطالب، يرجى إرجاع الكتب المستعارة للمكتبة قبل يوم الخميس. شكراً.", isPhishing: false, reason: "تذكير عادي من جهة موثوقة (المدرسة) ولا يطلب أي معلومات سرية أو أموال." },
    { sender: "bank-alert@bank-eg-secure.com", subject: "تم إيقاف بطاقتك البنكية", body: "لقد قمنا بإيقاف بطاقتك. اضغط هنا فوراً وأدخل الرقم السري المكون من 4 أرقام لإعادة تفعيلها.", isPhishing: true, reason: "البنك الحقيقي لا يطلب الرقم السري (PIN) عبر الإيميل أو الرسائل." },
    { sender: "no-reply@youtube.com", subject: "تحديث شروط الخدمة", body: "قمنا بتحديث شروط الخصوصية. يمكنك قراءتها من إعدادات حسابك في الموقع.", isPhishing: false, reason: "إشعار عام ولا يحتوي على روابط مشبوهة أو طلب لتسجيل الدخول الفوري." }
];
let phishingIndex = 0;
let phishingTimer = 60;
let phishingInterval = null;
let phishingScore = 0;

function initPhishingGame() {
    phishingIndex = 0;
    phishingScore = 0;
    phishingTimer = 60;
    document.getElementById('email-sender').innerHTML = `<h3>⏱️ الوقت المتبقي: <span id="phish-timer">60</span> ثانية</h3>`;
    document.getElementById('email-subject').innerText = "استعد! لديك 60 ثانية لاكتشاف الرسائل المزيفة.";
    document.getElementById('email-body').innerHTML = `<button class="start-btn" onclick="startPhishingRound()">ابدأ التحدي 🚀</button>`;
    document.getElementById('email-btn-reply').style.display = 'none';
}

function startPhishingRound() {
    document.getElementById('email-btn-reply').style.display = 'inline-block';
    phishingInterval = setInterval(() => {
        phishingTimer--;
        document.getElementById('phish-timer').innerText = phishingTimer;
        if(phishingTimer <= 0) {
            clearInterval(phishingInterval);
            endPhishingGame();
        }
    }, 1000);
    renderPhishingEmail();
}

function renderPhishingEmail() {
    if(phishingIndex >= phishingScenarios.length) {
        clearInterval(phishingInterval);
        endPhishingGame();
        return;
    }
    const sc = phishingScenarios[phishingIndex];
    document.getElementById('email-sender').innerHTML = `<strong>من:</strong> <span style="color:#ef4444;">${sc.sender}</span>`;
    document.getElementById('email-subject').innerText = `الموضوع: ${sc.subject}`;
    document.getElementById('email-body').innerText = sc.body;
}

function handleEmail(isReport) {
    if(phishingTimer <= 0 || phishingIndex >= phishingScenarios.length) return;
    const sc = phishingScenarios[phishingIndex];
    if (sc.isPhishing) {
        if (isReport) {
            showFeedback('email', `✅ أحسنت! تصيد. السبب: ${sc.reason}`, true);
            phishingScore++;
        } else {
            showFeedback('email', `❌ خطأ! هذه رسالة احتيال. السبب: ${sc.reason}`, false);
        }
    } else {
        if (isReport) {
            showFeedback('email', `❌ خطأ! هذه رسالة آمنة تماماً.`, false);
        } else {
            showFeedback('email', `✅ رائع! ميزت الرسالة الآمنة.`, true);
            phishingScore++;
        }
    }
    phishingIndex++;
    setTimeout(renderPhishingEmail, 2000);
}

function endPhishingGame() {
    document.getElementById('email-sender').innerText = "انتهى الوقت!";
    document.getElementById('email-subject').innerText = "النتيجة النهائية";
    document.getElementById('email-body').innerHTML = `<h2 style="color:var(--primary); text-align:center;">اكتشفت ${phishingScore} من ${phishingScenarios.length} بنجاح! 🛡️</h2>`;
    document.getElementById('email-btn-reply').style.display = 'none';
    if(phishingScore === phishingScenarios.length) playSound('win');
    setTimeout(goHome, 4000);
}

// ============================
// 🗝️ PASSWORD BUILDER RACE
// ============================
function initPasswordGame() {
    document.getElementById('pwd-box').innerText = '';
    const kb = document.getElementById('pwd-keyboard-container');
    kb.innerHTML = `
        <input type="text" id="pwd-input-field" placeholder="اكتب الباسوورد هنا..." style="width:100%; padding:15px; font-size:1.5rem; border-radius:10px; border:2px solid #ccc; text-align:left; margin-bottom:20px;" oninput="validatePwdLive()">
        <div style="text-align:right; font-size:1.1rem; line-height:1.8;">
            <div id="req-len">❌ 8 أحرف على الأقل</div>
            <div id="req-up">❌ حرف كبير (A-Z)</div>
            <div id="req-low">❌ حرف صغير (a-z)</div>
            <div id="req-num">❌ رقم (0-9)</div>
            <div id="req-sym">❌ رمز خاص (!@#$%^&*)</div>
        </div>
    `;
    document.querySelector('.create-acc-btn').onclick = checkPasswordRace;
}

function validatePwdLive() {
    const val = document.getElementById('pwd-input-field').value;
    updateReq('req-len', val.length >= 8);
    updateReq('req-up', /[A-Z]/.test(val));
    updateReq('req-low', /[a-z]/.test(val));
    updateReq('req-num', /[0-9]/.test(val));
    updateReq('req-sym', /[!@#$%^&*(),.?":{}|<>]/.test(val));
}

function updateReq(id, isMet) {
    const el = document.getElementById(id);
    if(isMet) { el.innerHTML = el.innerHTML.replace('❌', '✅'); el.style.color = '#10b981'; }
    else { el.innerHTML = el.innerHTML.replace('✅', '❌'); el.style.color = '#ef4444'; }
}

function checkPasswordRace() {
    const val = document.getElementById('pwd-input-field').value;
    if(val.length >= 8 && /[A-Z]/.test(val) && /[a-z]/.test(val) && /[0-9]/.test(val) && /[!@#$%^&*(),.?":{}|<>]/.test(val)) {
        showFeedback('password', 'أحسنت! باسوورد قوي جداً لا يمكن اختراقه! 🛡️', true);
        setTimeout(goHome, 3000);
    } else {
        showFeedback('password', 'الباسوورد ضعيف! تأكد من استيفاء جميع الشروط. ❌', false);
    }
}

// ============================
// 🍪 DAY 2 ACADEMY (Cookies Sorter)
// ============================
const day2Cookies = [
    { text: "Session Cookies (مؤقتة ومفيدة)", isSafe: true },
    { text: "Third-Party Cookies (تتبع إعلاني)", isSafe: false },
    { text: "تفعيل Private Mode (المتصفح الخفي)", isSafe: true },
    { text: "الضغط على 'قبول كل الكوكيز' دائماً", isSafe: false },
    { text: "مسح Cache المتصفح بانتظام", isSafe: true }
];
let day2CookieIdx = 0;

function initDay2() {
    day2CookieIdx = 0;
    renderDay2Scenario();
}

function renderDay2Scenario() {
    const container = document.getElementById('day2-scenario-container');
    if(day2CookieIdx >= day2Cookies.length) {
        container.innerHTML = `<h2 style="color:#10b981; text-align:center;">أتممت فرز الكوكيز! أنت خبير خصوصية! 🍪✨</h2>`;
        setTimeout(goHome, 3000);
        return;
    }
    const c = day2Cookies[day2CookieIdx];
    container.innerHTML = `
        <h2 style="text-align:center; font-size:1.8rem; margin-bottom:20px;">آمن (أخضر) أم خطر (أحمر)؟</h2>
        <div class="sort-card" style="font-size:1.5rem; padding:30px; background:#fff; border:3px solid #ccc; border-radius:15px; margin-bottom:20px;">${c.text}</div>
        <div class="sort-actions" style="display:flex; gap:15px; justify-content:center;">
            <button onclick="sortCookie(true)" style="padding:15px 30px; background:#10b981; color:white; font-size:1.3rem; border:none; border-radius:10px; cursor:pointer;">آمن 🟢</button>
            <button onclick="sortCookie(false)" style="padding:15px 30px; background:#ef4444; color:white; font-size:1.3rem; border:none; border-radius:10px; cursor:pointer;">خطر 🔴</button>
        </div>
    `;
}

function sortCookie(isSafeClicked) {
    const c = day2Cookies[day2CookieIdx];
    if(isSafeClicked === c.isSafe) {
        showFeedback('day2', 'إجابة صحيحة! بطل الخصوصية!', true);
        day2CookieIdx++;
        setTimeout(renderDay2Scenario, 1500);
    } else {
        showFeedback('day2', 'خطأ! راجع معلوماتك عن الكوكيز.', false);
    }
}

// ============================
// 📱 APP PERMISSIONS GUARD
// ============================
const permissionApps = [
    { app: "آلة حاسبة 🧮", req: "تطلب إذن (تحديد الموقع Location)", isSafe: false, reason: "الآلة الحاسبة لا تحتاج لموقعك لتعمل! هذا تتبع غير مبرر." },
    { app: "تطبيق الخرائط 🗺️", req: "يطلب إذن (تحديد الموقع Location)", isSafe: true, reason: "الخرائط تحتاج لموقعك لتدلك على الطريق." },
    { app: "تطبيق الكشاف 🔦", req: "يطلب إذن (جهات الاتصال Contacts)", isSafe: false, reason: "الكشاف لتشغيل الضوء فقط، لماذا يحتاج للوصول لأسماء أصدقائك؟" },
    { app: "تطبيق مكالمات فيديو 🎥", req: "يطلب إذن (الكاميرا Camera)", isSafe: true, reason: "الكاميرا ضرورية لإجراء مكالمة فيديو." },
    { app: "لعبة سباق سيارات 🏎️", req: "تطلب إذن (الميكروفون Microphone)", isSafe: false, reason: "لعبة سباق سيارات فردية لا تحتاج لتسجيل صوتك! قد يكون تطبيق تجسس." },
    { app: "تطبيق توصيل طلبات 🍔", req: "يطلب إذن (تحديد الموقع Location)", isSafe: true, reason: "التطبيق يحتاج موقعك ليوصل الطعام إليك بدقة." },
    { app: "تطبيق تعديل الصور 🖼️", req: "يطلب إذن (مكتبة الصور Photos)", isSafe: true, reason: "بدون إذن للصور، كيف سيقوم التطبيق بتعديلها؟" },
    { app: "لوحة مفاتيح مزخرفة ⌨️", req: "تطلب إذن (قراءة كل ما تكتبه All Text)", isSafe: false, reason: "خطر جداً! قد يقوم بتسجيل كلمات المرور (Keylogger)." }
];
let permIdx = 0;

function initPermissions() {
    permIdx = 0;
    renderPermissionApp();
}

function renderPermissionApp() {
    const container = document.getElementById('permissions-container');
    if(permIdx >= permissionApps.length) {
        container.innerHTML = `<h2 style="color:#ea580c; text-align:center;">أتممت فحص التطبيقات! أنت حارس ممتاز! 🛡️</h2>`;
        setTimeout(goHome, 3000);
        return;
    }
    const app = permissionApps[permIdx];
    container.innerHTML = `
        <div style="background:white; padding:30px; border-radius:20px; text-align:center; box-shadow:0 10px 20px rgba(0,0,0,0.1);">
            <h1 style="font-size:2.5rem; margin-bottom:10px;">${app.app}</h1>
            <h3 style="color:#475569; margin-bottom:30px;">${app.req}</h3>
            <div style="display:flex; gap:20px; justify-content:center;">
                <button onclick="handlePermission(true)" style="padding:15px 30px; background:#10b981; color:white; font-size:1.3rem; border:none; border-radius:10px; cursor:pointer;">السماح (موافق) ✅</button>
                <button onclick="handlePermission(false)" style="padding:15px 30px; background:#ef4444; color:white; font-size:1.3rem; border:none; border-radius:10px; cursor:pointer;">الرفض (بلوك) ❌</button>
            </div>
        </div>
    `;
}

function handlePermission(isAllow) {
    const app = permissionApps[permIdx];
    if(isAllow === app.isSafe) {
        showFeedback('permissions', `صحيح! ${app.reason}`, true);
        permIdx++;
        setTimeout(renderPermissionApp, 3000);
    } else {
        showFeedback('permissions', `خطأ! فكر جيداً. ${app.reason}`, false);
    }
}

// ============================
// 🔒 MFA SIMULATOR
// ============================
let mfaStage = 0;
function initMFA() {
    mfaStage = 0;
    renderMFA();
}

function renderMFA() {
    const container = document.getElementById('mfa-container');
    if(mfaStage === 0) {
        container.innerHTML = `
            <h2 style="text-align:center; margin-bottom:20px;">المستوى 1: كلمة مرور فقط (بدون MFA)</h2>
            <div style="background:#fef2f2; border:3px solid #ef4444; padding:20px; border-radius:15px; text-align:center;">
                <i class="fa-solid fa-user-secret" style="font-size:4rem; color:#ef4444; margin-bottom:10px;"></i>
                <p style="font-size:1.2rem; font-weight:bold;">الهاكر سرق باسووردك (Password123)!</p>
                <button onclick="mfaStage++; renderMFA()" style="margin-top:20px; padding:10px 20px; background:#333; color:white; border:none; border-radius:8px; cursor:pointer;">ماذا يحدث الآن؟</button>
            </div>
        `;
    } else if(mfaStage === 1) {
        playSound('error');
        container.innerHTML = `
            <div style="text-align:center; color:#ef4444;">
                <i class="fa-solid fa-lock-open" style="font-size:5rem; margin-bottom:15px;"></i>
                <h2>تم اختراق الحساب! 🔓</h2>
                <p style="font-size:1.2rem;">لأنه لم يكن هناك قفل ثانٍ يحمي الحساب.</p>
                <button onclick="mfaStage++; renderMFA()" style="margin-top:20px; padding:15px 30px; background:#2563eb; color:white; border:none; border-radius:8px; cursor:pointer;">تفعيل MFA (القفل المزدوج)</button>
            </div>
        `;
    } else if(mfaStage === 2) {
        container.innerHTML = `
            <h2 style="text-align:center; margin-bottom:20px;">المستوى 2: تفعيل MFA (الباسوورد + كود الهاتف)</h2>
            <div style="background:#fef2f2; border:3px solid #ef4444; padding:20px; border-radius:15px; text-align:center;">
                <i class="fa-solid fa-user-secret" style="font-size:4rem; color:#ef4444; margin-bottom:10px;"></i>
                <p style="font-size:1.2rem; font-weight:bold;">الهاكر يحاول الدخول بالباسوورد المسروق!</p>
                <button onclick="mfaStage++; renderMFA()" style="margin-top:20px; padding:10px 20px; background:#333; color:white; border:none; border-radius:8px; cursor:pointer;">ماذا سيحدث؟</button>
            </div>
        `;
    } else if(mfaStage === 3) {
        playSound('notification');
        container.innerHTML = `
            <div style="text-align:center; color:#10b981;">
                <div style="background:#1e293b; color:white; width:200px; margin:0 auto; padding:20px; border-radius:15px; border:4px solid #333; margin-bottom:20px;">
                    📱 <strong>رسالة جديدة</strong><br><br>رمز التحقق الخاص بك هو:<br><span style="font-size:2rem; font-weight:bold; color:#fbbf24;">9942</span>
                </div>
                <h2>الهاكر توقف! 🛑</h2>
                <p style="font-size:1.2rem;">النظام طلب الكود الذي وصل إلى هاتفك، والهاكر لا يملك هاتفك!</p>
                <button onclick="showFeedback('mfa', 'رائع! MFA هو أفضل حماية لحساباتك!', true); setTimeout(goHome, 3000);" style="margin-top:20px; padding:15px 30px; background:#10b981; color:white; border:none; border-radius:8px; cursor:pointer;">أنا محمي الآن 🛡️</button>
            </div>
        `;
    }
}

// ============================
// 🔥 FIREWALL DEFENDER
// ============================
let firewallScore = 0;
let firewallInterval = null;
let firewallSpawns = 0;
const FIREWALL_TOTAL = 15; // Total items to spawn

function initFirewall() {
    firewallScore = 0;
    firewallSpawns = 0;
    document.getElementById('firewall-game-area').innerHTML = `
        <div id="firewall-base" style="position:absolute; bottom:0; left:0; width:100%; height:50px; background:linear-gradient(to top, #10b981, transparent); border-top:3px solid #10b981; z-index:1;"></div>
        <h2 style="position:absolute; top:10px; right:10px; color:white; z-index:2;">النقاط: <span id="firewall-score">0</span></h2>
        <div id="firewall-start-screen" style="position:absolute; inset:0; display:flex; justify-content:center; align-items:center; background:rgba(0,0,0,0.8); z-index:100; flex-direction:column;">
            <h2 style="color:white; margin-bottom:20px;">اضغط على الفيروسات 🔴 لتدميرها واترك الملفات الآمنة 🟢 تعبر!</h2>
            <button onclick="startFirewallGame()" style="padding:15px 30px; font-size:1.5rem; background:#e11d48; color:white; border:none; border-radius:10px; cursor:pointer;">ابدأ الدفاع!</button>
        </div>
    `;
}

function startFirewallGame() {
    document.getElementById('firewall-start-screen').style.display = 'none';
    firewallInterval = setInterval(spawnFirewallItem, 1000);
}

function spawnFirewallItem() {
    if(firewallSpawns >= FIREWALL_TOTAL) {
        clearInterval(firewallInterval);
        setTimeout(endFirewallGame, 4000); // Wait for last items to fall
        return;
    }
    firewallSpawns++;
    const area = document.getElementById('firewall-game-area');
    const isDanger = Math.random() > 0.4;
    const icons = isDanger ? ['fa-bug', 'fa-skull', 'fa-biohazard'] : ['fa-file-pdf', 'fa-image', 'fa-envelope'];
    const colors = isDanger ? ['#ef4444', '#dc2626'] : ['#10b981', '#059669'];
    
    const el = document.createElement('div');
    el.className = 'firewall-item';
    el.innerHTML = `<i class="fa-solid ${icons[Math.floor(Math.random()*icons.length)]}"></i>`;
    el.style.left = Math.floor(Math.random() * 80) + 10 + '%';
    el.style.background = colors[Math.floor(Math.random()*colors.length)];
    el.dataset.danger = isDanger;
    
    el.onclick = function() {
        if(isDanger) {
            playSound('click');
            firewallScore += 10;
            document.getElementById('firewall-score').innerText = firewallScore;
            el.innerHTML = '💥';
            el.style.background = 'transparent';
            el.style.transform = 'scale(1.5)';
            setTimeout(() => el.remove(), 200);
        } else {
            playSound('error');
            firewallScore -= 5;
            document.getElementById('firewall-score').innerText = firewallScore;
            el.style.border = '3px solid red';
        }
    };
    
    area.appendChild(el);
    
    // Animation
    let pos = -50;
    const fallInterval = setInterval(() => {
        if(!el.isConnected) { clearInterval(fallInterval); return; }
        pos += 2 + (firewallSpawns * 0.1); // gets faster
        el.style.top = pos + 'px';
        
        if(pos > area.clientHeight - 60) {
            clearInterval(fallInterval);
            if(isDanger && el.innerHTML !== '💥') {
                playSound('error'); // Hit base!
                document.getElementById('firewall-base').style.borderTop = '3px solid #ef4444';
                setTimeout(()=>document.getElementById('firewall-base').style.borderTop = '3px solid #10b981', 300);
                firewallScore -= 10;
                document.getElementById('firewall-score').innerText = firewallScore;
            }
            el.remove();
        }
    }, 20);
}

function endFirewallGame() {
    showFeedback('firewall', `انتهى الهجوم! جمعت ${firewallScore} نقطة كحارس جدار حماية. 🛡️`, firewallScore > 0);
    setTimeout(goHome, 3000);
}

// ============================
// 🚇 VPN TUNNEL GAME
// ============================
const vpnLocations = [
    { name: "مقهى مجاني (Free WiFi)", isPublic: true },
    { name: "شبكة المنزل المغلقة", isPublic: false },
    { name: "مطار دولي (Open Net)", isPublic: true },
    { name: "شبكة واي فاي المطار بكلمة مرور!", isPublic: true }, // Tricky one
    { name: "بيانات الهاتف (4G/5G)", isPublic: false },
    { name: "نقطة اتصال هاتف صديقك (Hotspot)", isPublic: false },
    { name: "واي فاي الفندق المشترك", isPublic: true }
];
let vpnIndex = 0;

function initVPN() {
    vpnIndex = 0;
    renderVPNTunnel();
}

function renderVPNTunnel() {
    const container = document.getElementById('vpn-container');
    if(vpnIndex >= vpnLocations.length) {
        showFeedback('vpn', 'ممتاز! لقد عرفت متى تستخدم الـ VPN وكيف تحمي نفسك. 🛡️', true);
        setTimeout(goHome, 3000);
        return;
    }
    
    const loc = vpnLocations[vpnIndex];
    container.innerHTML = `
        <div style="text-align:center; padding:20px;">
            <h2 style="font-size:2rem; margin-bottom:10px;">أنت الآن متصل بشبكة:</h2>
            <div style="background:white; color:#0f172a; padding:20px; font-size:1.8rem; border-radius:15px; border:3px solid #0284c7; display:inline-block; margin-bottom:30px;">
                <i class="fa-solid ${loc.isPublic ? 'fa-wifi' : 'fa-house-signal'}" style="color:${loc.isPublic ? '#ef4444' : '#10b981'};"></i> ${loc.name}
            </div>
            
            <div class="vpn-tunnel" id="vpn-tunnel-visual">
                <i class="fa-solid fa-user-secret hacker-threat" id="hacker-threat"></i>
                <div class="user-data">أنت</div>
            </div>
            
            <div style="margin-top:30px; display:flex; justify-content:center; gap:20px;">
                <button onclick="toggleVPN(true, ${loc.isPublic})" style="padding:15px 30px; font-size:1.5rem; background:#0284c7; color:white; border:none; border-radius:10px; cursor:pointer;">تشغيل VPN 🔒</button>
                <button onclick="toggleVPN(false, ${loc.isPublic})" style="padding:15px 30px; font-size:1.5rem; background:#64748b; color:white; border:none; border-radius:10px; cursor:pointer;">بدون VPN 🌐</button>
            </div>
        </div>
    `;
}

function toggleVPN(turnedOn, isPublicLocation) {
    const tunnel = document.getElementById('vpn-tunnel-visual');
    const hacker = document.getElementById('hacker-threat');
    
    if(turnedOn) {
        playSound('click');
        tunnel.classList.add('vpn-active');
    } else {
        tunnel.classList.remove('vpn-active');
    }
    
    setTimeout(() => {
        if(isPublicLocation && !turnedOn) {
            playSound('error');
            hacker.style.transform = "translate(-50%, -50%) scale(2)";
            hacker.style.color = "#ef4444";
            showFeedback('vpn', 'خطأ! الشبكة عامة وبياناتك مكشوفة للهاكرز! ❌', false);
        } else if(isPublicLocation && turnedOn) {
            playSound('win');
            hacker.style.opacity = "0";
            showFeedback('vpn', 'بطل! الـ VPN يحميك في الشبكات العامة. ✅', true);
        } else if(!isPublicLocation && turnedOn) {
            playSound('click');
            showFeedback('vpn', 'جيد! حماية إضافية، رغم أن الشبكة المنزلية آمنة. ✅', true);
        } else {
            playSound('click');
            showFeedback('vpn', 'آمن! الشبكة المنزلية مشفرة بكلمة مرور. ✅', true);
        }
        
        vpnIndex++;
        setTimeout(renderVPNTunnel, 2500);
    }, 500);
}

// ============================
// 📱 SOCIAL MEDIA PRIVACY
// ============================
function initSocial() {
    const container = document.getElementById('social-container');
    container.innerHTML = `
        <div style="max-width:500px; margin:0 auto; background:white; border-radius:20px; overflow:hidden; box-shadow:0 10px 25px rgba(0,0,0,0.1); border:1px solid #e2e8f0;">
            <div style="padding:20px; border-bottom:1px solid #e2e8f0; display:flex; align-items:center; gap:20px;">
                <img src="assets/kid_photo.png" style="width:80px; height:80px; border-radius:50%; object-fit:cover;">
                <div>
                    <h2 style="margin:0; color:#0f172a;">@Ahmad_Gamer</h2>
                    <p style="margin:5px 0 0; color:#64748b;">أحب الألعاب | <span id="social-bio-phone" onclick="fixSocial('phone')" style="color:#ef4444; cursor:pointer; font-weight:bold; text-decoration:underline;">01012345678</span></p>
                </div>
            </div>
            
            <div style="padding:20px; background:#f8fafc;">
                <h3 style="margin-bottom:15px; color:#334155;">إعدادات الخصوصية (اضغط لتغييرها)</h3>
                
                <div class="social-setting" onclick="fixSocial('public')" id="social-set-public">
                    <div>
                        <strong>حالة الحساب</strong>
                        <p style="margin:0; font-size:0.9rem;">عام (Public) 🌍</p>
                    </div>
                    <i class="fa-solid fa-unlock text-danger"></i>
                </div>
                
                <div class="social-setting" onclick="fixSocial('location')" id="social-set-location">
                    <div>
                        <strong>تحديد الموقع</strong>
                        <p style="margin:0; font-size:0.9rem;">مفعل دائماً 📍</p>
                    </div>
                    <i class="fa-solid fa-map-pin text-danger"></i>
                </div>
                
                <div class="social-setting" onclick="fixSocial('tags')" id="social-set-tags">
                    <div>
                        <strong>من يمكنه الإشارة إليّ (Tags)</strong>
                        <p style="margin:0; font-size:0.9rem;">الجميع 👥</p>
                    </div>
                    <i class="fa-solid fa-at text-danger"></i>
                </div>
            </div>
            
            <div style="padding:20px; text-align:center;">
                <button onclick="checkSocial()" style="padding:15px 30px; font-size:1.2rem; background:#be185d; color:white; border:none; border-radius:10px; cursor:pointer; width:100%;">فحص الحساب 🛡️</button>
            </div>
        </div>
    `;
}

let socialFixes = { phone: false, public: false, location: false, tags: false };

function fixSocial(type) {
    playSound('click');
    if(type === 'phone') {
        document.getElementById('social-bio-phone').innerText = "[رقم مخفي]";
        document.getElementById('social-bio-phone').style.color = '#10b981';
        document.getElementById('social-bio-phone').style.textDecoration = 'none';
        socialFixes.phone = true;
    }
    if(type === 'public') {
        document.getElementById('social-set-public').innerHTML = `
            <div><strong>حالة الحساب</strong><p style="margin:0; font-size:0.9rem;">خاص (Private) 🔒</p></div><i class="fa-solid fa-lock" style="color:#10b981;"></i>
        `;
        socialFixes.public = true;
    }
    if(type === 'location') {
        document.getElementById('social-set-location').innerHTML = `
            <div><strong>تحديد الموقع</strong><p style="margin:0; font-size:0.9rem;">مغلق 🚫</p></div><i class="fa-solid fa-map-pin" style="color:#10b981;"></i>
        `;
        socialFixes.location = true;
    }
    if(type === 'tags') {
        document.getElementById('social-set-tags').innerHTML = `
            <div><strong>من يمكنه الإشارة إليّ (Tags)</strong><p style="margin:0; font-size:0.9rem;">الأصدقاء فقط 🤝</p></div><i class="fa-solid fa-user-check" style="color:#10b981;"></i>
        `;
        socialFixes.tags = true;
    }
}

function checkSocial() {
    if(socialFixes.phone && socialFixes.public && socialFixes.location && socialFixes.tags) {
        showFeedback('social', 'بطل! حسابك الآن درع منيع ضد التتبع والهاكرز! 🛡️✅', true);
        setTimeout(goHome, 3000);
    } else {
        showFeedback('social', 'هناك ثغرات! ابحث عن الأماكن الحمراء واضغط عليها لتغييرها. ❌', false);
    }
}

// ============================
// 🐾 LOG HUNTER
// ============================
function initLogHunter() {
    const container = document.getElementById('loghunter-container');
    container.innerHTML = `
        <h2 style="text-align:center; color:#fef08a; margin-bottom:20px;">ابحث عن 3 ملفات تتبع (Cookies) خبيثة مخفية في هذا الكود! 🔍</h2>
        <div id="log-text" style="font-size:1.2rem; line-height:2; text-align:left; direction:ltr;">
            [INFO] System initialized at 10:00:00<br>
            [LOG] Loading user preferences... OK<br>
            [NETWORK] Connected to server 192.168.1.1<br>
            [DATA] <span class="hidden-tracker" onclick="catchTracker(this)">Third_Party_Cookie_Ad_Tracker</span> loaded successfully.<br>
            [RENDER] Screen resolution 1920x1080<br>
            [CACHE] Browser cache cleared at 09:00:00<br>
            [WARNING] <span class="hidden-tracker" onclick="catchTracker(this)">Location_Spy_Cookie_Active</span> transmitting data.<br>
            [INFO] User logged in safely.<br>
            [SYS] Memory usage at 45%<br>
            [ERROR] <span class="hidden-tracker" onclick="catchTracker(this)">Social_Media_Profile_Tracker</span> unauthorized access blocked.<br>
            [LOG] Session closed.
        </div>
    `;
    document.querySelectorAll('.hidden-tracker').forEach(el => el.dataset.caught = "false");
}

let trackersCaught = 0;
function catchTracker(el) {
    if(el.dataset.caught === "true") return;
    playSound('win');
    el.dataset.caught = "true";
    el.style.background = '#ef4444';
    el.style.color = 'white';
    el.innerText = "[تم مسح التتبع 🗑️]";
    trackersCaught++;
    
    if(trackersCaught >= 3) {
        showFeedback('loghunter', 'أحسنت يا صائد الآثار! قمت بتنظيف الجهاز من التتبع! 🕵️‍♂️✨', true);
        setTimeout(goHome, 3000);
    }
}

// ============================
// 🕵️‍♀️ CIPHER ROOM (Caesar Cipher)
// ============================
const cipherCases = [
    { type: 'encrypt', key: 2, original: 'STUDENT', expected: 'UVWFGPV', hint: 'قم بتشفير الكلمة بزيادة حرفين (K=2)' },
    { type: 'decrypt', key: -4, original: 'WIGVIX GSHI', expected: 'SECRET CODE', hint: 'فك التشفير بإنقاص 4 أحرف (K=4 لفك التشفير)' },
    { type: 'decrypt', key: -5, original: 'JSHWDUYNTS NX LWJFY', expected: 'ENCRYPTION IS GREAT', hint: 'فك التشفير بإنقاص 5 أحرف (K=5 لفك التشفير)' },
    { type: 'encrypt', key: 3, original: 'HACKER', expected: 'KDFNHU', hint: 'قم بتشفير الكلمة بزيادة 3 أحرف (K=3)' },
    { type: 'decrypt', key: -3, original: 'KHOOR', expected: 'HELLO', hint: 'كما في المنهج! فك التشفير بإنقاص 3 أحرف' },
    { type: 'encrypt', key: 1, original: 'CYBER', expected: 'DZCFS', hint: 'تشفير سريع: زيادة حرف واحد فقط (K=1)' },
    { type: 'decrypt', key: -2, original: 'XKTWU', expected: 'VIRUS', hint: 'ما هو هذا الملف الخطير؟ انقص حرفين (K=2 لفك التشفير)' },
    { type: 'encrypt', key: 5, original: 'EGYPT', expected: 'JLDUY', hint: 'شفّر اسم وطنك بزيادة 5 أحرف (K=5)' }
];
let cipherIdx = 0;

function initCipher() {
    cipherIdx = 0;
    renderCipher();
}

function renderCipher() {
    const container = document.getElementById('cipher-container');
    if(cipherIdx >= cipherCases.length) {
        showFeedback('cipher', 'أنت عبقري تشفير حقيقي! 🕵️‍♀️✨', true);
        setTimeout(goHome, 3000);
        return;
    }
    const c = cipherCases[cipherIdx];
    container.innerHTML = `
        <div style="max-width:600px; margin:0 auto; text-align:center;">
            <h2 style="font-size:2rem; margin-bottom:10px;">${c.type === 'encrypt' ? '🔒 قم بتشفير الرسالة' : '🔓 قم بفك التشفير'}</h2>
            <p style="color:#fef08a; font-size:1.2rem; margin-bottom:30px;">${c.hint}</p>
            
            <div style="background:#1e293b; padding:20px; border-radius:15px; font-size:2rem; letter-spacing:5px; font-family:monospace; margin-bottom:30px; border:2px solid #10b981;">
                ${c.original}
            </div>
            
            <input type="text" id="cipher-input" placeholder="اكتب النتيجة هنا (أحرف إنجليزية كبيرة)..." style="width:100%; padding:15px; font-size:1.5rem; text-align:center; text-transform:uppercase; border-radius:10px; border:none; margin-bottom:20px; outline:none;">
            
            <button onclick="checkCipher()" style="padding:15px 40px; font-size:1.5rem; background:#10b981; color:white; border:none; border-radius:10px; cursor:pointer;">إرسال الرمز 🚀</button>
        </div>
    `;
}

function checkCipher() {
    const val = document.getElementById('cipher-input').value.toUpperCase().trim();
    const expected = cipherCases[cipherIdx].expected.replace(/\s+/g, '');
    const userVal = val.replace(/\s+/g, '');
    
    if(userVal === expected) {
        playSound('win');
        showFeedback('cipher', 'إجابة صحيحة! تم فك الرمز بنجاح ✅', true);
        cipherIdx++;
        setTimeout(renderCipher, 2500);
    } else {
        playSound('error');
        showFeedback('cipher', 'الشفرة غير صحيحة! جرب مجدداً ❌', false);
    }
}

// ============================
// 💀 PASSWORD CRACKING SIMULATOR
// ============================
function initCrackSim() {
    const container = document.getElementById('cracksim-container');
    container.innerHTML = `
        <div style="max-width:500px; margin:0 auto; text-align:center;">
            <h2 style="font-size:2rem; margin-bottom:10px; color:#ef4444;">هاكر "HackBot 3000" مستعد لاختراقك!</h2>
            <p style="color:#a8a29e; font-size:1.2rem; margin-bottom:30px;">أدخل باسوورد لترى كم من الوقت سيستغرق الهاكر في كسره.</p>
            
            <input type="text" id="cracksim-input" placeholder="اكتب باسوورد للتجربة..." style="width:100%; padding:15px; font-size:1.5rem; text-align:center; border-radius:10px; border:3px solid #78716c; margin-bottom:20px; outline:none; background:#292524; color:white;">
            
            <button onclick="runCrackSim()" style="padding:15px 40px; font-size:1.5rem; background:#ef4444; color:white; border:none; border-radius:10px; cursor:pointer; width:100%;"><i class="fa-solid fa-skull"></i> ابدأ محاولة الاختراق</button>
            
            <div id="cracksim-result" style="margin-top:30px; font-size:1.5rem; display:none; padding:20px; border-radius:15px;"></div>
        </div>
    `;
}

function runCrackSim() {
    const val = document.getElementById('cracksim-input').value;
    const resEl = document.getElementById('cracksim-result');
    playSound('click');
    resEl.style.display = 'block';
    resEl.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> الهاكر يحلل الباسوورد...`;
    resEl.style.background = '#44403c';
    resEl.style.color = 'white';
    
    setTimeout(() => {
        let timeToCrack = "";
        let isSafe = false;
        let method = "Brute Force";
        
        // Dictionary checks
        const dictionary = ["password", "123456", "12345", "123456789", "qwerty", "11111", "football", "student"];
        
        let missingTips = [];
        if (val.length < 8) missingTips.push("كلمة المرور قصيرة جداً (أقل من 8 حروف).");
        if (!/[A-Z]/.test(val)) missingTips.push("تنقصها حروف إنجليزية كبيرة (A-Z).");
        if (!/[a-z]/.test(val)) missingTips.push("تنقصها حروف إنجليزية صغيرة (a-z).");
        if (!/[0-9]/.test(val)) missingTips.push("تنقصها أرقام (0-9).");
        if (!/[^a-zA-Z0-9\s]/.test(val)) missingTips.push("تنقصها رموز خاصة (مثل @, #, $, !).");

        if (val.length === 0) {
            timeToCrack = "ثانية واحدة";
        } else if (dictionary.includes(val.toLowerCase())) {
            timeToCrack = "أقل من ثانية واحدة!";
            method = "Dictionary Attack (كلمة شائعة)";
            missingTips.push("هذه كلمة شائعة ومشهورة جداً، يسهل تخمينها!");
        } else if (missingTips.length > 0) {
            // It's weak because something is missing
            if (val.length < 6) timeToCrack = "دقيقتين";
            else if (val.length < 8) timeToCrack = "ساعة واحدة";
            else timeToCrack = "بضعة أيام";
        } else {
            // Nothing is missing, it's strong!
            timeToCrack = "أكثر من 1000 سنة!";
            isSafe = true;
        }
        
        if(isSafe) {
            playSound('win');
            resEl.style.background = '#064e3b'; // dark green
            resEl.style.color = '#10b981';
            resEl.innerHTML = `
                <i class="fa-solid fa-shield-halved" style="font-size:3rem; margin-bottom:10px;"></i><br>
                <strong>الهاكر استسلم! 🛡️</strong><br>
                الوقت المطلوب للاختراق: ${timeToCrack}<br>
                <span style="font-size:1rem; opacity:0.8; margin-top:10px; display:block;">كلمة مرور رائعة ومثالية. لقد استخدمت الحروف والأرقام والرموز!</span>
            `;
            setTimeout(()=> { showFeedback('cracksim', 'فهمت اللعبة! الأرقام والرموز تحميك. ✅', true); setTimeout(goHome, 2500); }, 3000);
        } else {
            playSound('error');
            resEl.style.background = '#7f1d1d'; // dark red
            resEl.style.color = '#fca5a5';
            
            let tipsHTML = missingTips.map(tip => `<li>❌ ${tip}</li>`).join("");
            
            resEl.innerHTML = `
                <i class="fa-solid fa-skull-crossbones" style="font-size:3rem; margin-bottom:10px;"></i><br>
                <strong>تم كسر الباسوورد! 🔓</strong><br>
                طريقة الاختراق: ${method}<br>
                الوقت الذي استغرقه: ${timeToCrack}<br>
                <div style="background:rgba(0,0,0,0.3); padding:15px; border-radius:10px; margin-top:15px; text-align:right; font-size:1rem; color:white;">
                    <strong style="color:#fcd34d;">لماذا تم اختراقها بسهولة؟</strong>
                    <ul style="list-style:none; padding:0; margin-top:10px; line-height:1.6;">
                        ${tipsHTML}
                    </ul>
                </div>
            `;
        }
    }, 1500);
}

// ============================
// 🧩 MFA CLASSIFIER (Drag/Click Sort)
// ============================
const mfaItems = [
    { name: "كلمة المرور (Password)", type: "know" },
    { name: "بصمة الإصبع (Fingerprint)", type: "are" },
    { name: "رسالة هاتفية (SMS Code)", type: "have" },
    { name: "رقم الـ PIN (أربع أرقام تحفظها)", type: "know" },
    { name: "تطبيق Authenticator (موبايل)", type: "have" },
    { name: "بصمة الوجه (Face ID)", type: "are" },
    { name: "سؤال الأمان (ما اسم مدرستك؟)", type: "know" },
    { name: "المفتاح الذكي (USB Token)", type: "have" },
    { name: "مسح قزحية العين (Eye Scan)", type: "are" }
];
let mfaSortIndex = 0;

function initMFASort() {
    mfaSortIndex = 0;
    renderMFASort();
}

function renderMFASort() {
    const container = document.getElementById('mfasort-container');
    if(mfaSortIndex >= mfaItems.length) {
        showFeedback('mfasort', 'ممتاز! لقد عرفت أنواع المصادقة جميعها! 🎓', true);
        setTimeout(goHome, 3000);
        return;
    }
    const item = mfaItems[mfaSortIndex];
    container.innerHTML = `
        <div style="max-width:800px; margin:0 auto; text-align:center; padding:20px;">
            <h2 style="color:#0f172a; margin-bottom:30px;">إلى أي نوع ينتمي عامل الأمان هذا؟ 🤔</h2>
            
            <div style="background:white; padding:20px 40px; border-radius:15px; font-size:2rem; font-weight:bold; color:#0d9488; display:inline-block; border:4px dashed #0d9488; margin-bottom:40px; box-shadow:0 10px 20px rgba(0,0,0,0.1);">
                ${item.name}
            </div>
            
            <div style="display:flex; justify-content:center; gap:20px; flex-wrap:wrap;">
                <button onclick="checkMFASort('know')" style="flex:1; min-width:200px; padding:20px; font-size:1.3rem; background:#3b82f6; color:white; border:none; border-radius:15px; cursor:pointer;">
                    <i class="fa-solid fa-brain" style="font-size:2rem; margin-bottom:10px; display:block;"></i>
                    حاجة تعرفها (Know)
                </button>
                <button onclick="checkMFASort('have')" style="flex:1; min-width:200px; padding:20px; font-size:1.3rem; background:#eab308; color:white; border:none; border-radius:15px; cursor:pointer;">
                    <i class="fa-solid fa-mobile-screen" style="font-size:2rem; margin-bottom:10px; display:block;"></i>
                    حاجة تمتلكها (Have)
                </button>
                <button onclick="checkMFASort('are')" style="flex:1; min-width:200px; padding:20px; font-size:1.3rem; background:#ec4899; color:white; border:none; border-radius:15px; cursor:pointer;">
                    <i class="fa-solid fa-fingerprint" style="font-size:2rem; margin-bottom:10px; display:block;"></i>
                    حاجة تخصك (Are)
                </button>
            </div>
        </div>
    `;
}

function checkMFASort(selectedType) {
    const item = mfaItems[mfaSortIndex];
    if(selectedType === item.type) {
        playSound('win');
        showFeedback('mfasort', 'تصنيف صحيح! ✅', true);
        mfaSortIndex++;
        setTimeout(renderMFASort, 1500);
    } else {
        playSound('error');
        showFeedback('mfasort', 'خطأ! فكر مجدداً. هل هي في دماغك أم في يدك أم في جسمك؟ ❌', false);
    }
}


// ==========================================
// 📱 DAY 2 STORY: ZAIN IN THE DIGITAL CAFE
// ==========================================

const day2Scenarios = [
    {
        type: "dialog",
        character: "assets/char_zain.png",
        text: "مرحباً! أنا زين. جئت إلى المقهى للعب لعبتي المفضلة. الروبوت الآلي يساعدني دائماً.",
        options: [
            { text: "هيا بنا نبدأ! 🚀", isCorrect: true, msg: "لنبطل هجمات القراصنة معاً!" }
        ]
    },
    {
        type: "dialog",
        character: "assets/char_robot.png",
        text: "تنبيه! 🚨 يوجد شبكتان واي-فاي هنا: (Free_Cafe_Wifi) بدون باسوورد، و (Cafe_Secure_5G) بباسوورد. بأيهما نتصل؟",
        options: [
            { text: "الشبكة المفتوحة أسرع (Free_Cafe) 🌐", isCorrect: false, msg: "خطأ خطير! الشبكات المفتوحة يسهل اختراقها وسرقة بياناتك.", penalty: true },
            { text: "الشبكة الآمنة بكلمة مرور (Secure_5G) 🔒", isCorrect: true, msg: "أحسنت! الشبكة المحمية برقم سري تشفر بياناتك وتمنع القراصنة." }
        ]
    },
    {
        type: "dialog",
        character: "assets/char_zain.png",
        text: "ممتاز، اتصلنا بالشبكة الآمنة. لكن فجأة ظهرت لي رسالة: (تحديث نظام أمني عاجل متوفر الآن). ماذا أفعل؟",
        options: [
            { text: "أتجاهلها وألعب! 🎮", isCorrect: false, msg: "تجاهل التحديثات يترك ثغرات في جهازك يستغلها الهاكرز!", penalty: true },
            { text: "أقوم بالتحديث فوراً 🔄", isCorrect: true, msg: "بطل! التحديثات تسد الثغرات وتحميك من الفيروسات الجديدة." }
        ]
    },
    {
        type: "dialog",
        character: "assets/char_zain.png",
        text: "رائع، جهازي محمي الآن. أرسل لي لاعب مجهول رسالة: (حمل هذا الملف Hack_Coins.exe لتحصل على عملات لا نهائية في اللعبة!). هل أحمله؟",
        options: [
            { text: "نعم، أريد عملات مجانية! 💰", isCorrect: false, msg: "احذر! هذا الملف قد يكون فيروساً (Malware) يسرق حسابك.", penalty: true },
            { text: "لا، هذا فخ! وأقوم بالتبليغ عنه 🚫", isCorrect: true, msg: "عمل رائع! البرامج المجهولة هي أسهل طريقة لاختراق جهازك." }
        ]
    },
    {
        type: "dialog",
        character: "assets/char_robot.png",
        text: "أنت محقق سيبراني رائع! بفضلك، حافظ زين على جهازه آمناً في المقهى، وتجنب الفيروسات والشبكات المخترقة.",
        options: [
            { text: "شكراً لك! 🛡️", isCorrect: true, msg: "تم إكمال مهام اليوم الثاني بنجاح!" }
        ]
    }
];

let day2Index = 0;

function initDay2() {
    day2Index = 0;
    renderDay2Scenario();
}

function renderDay2Scenario() {
    const container = document.getElementById("day2-scenario-container");
    if(!container) return;
    
    container.innerHTML = "";
    hideFeedback();

    if (day2Index >= day2Scenarios.length) {
        container.innerHTML = `<h2 style="text-align:center; color:var(--success); font-size:2.2rem; margin-top:50px;">🎉 لقد أتممت مهام اليوم الثاني بنجاح!</h2>`;
        playSound("win");
        setTimeout(goHome, 4000);
        return;
    }

    const sc = day2Scenarios[day2Index];
    let optsHTML = "";
    sc.options.forEach((opt, idx) => {
        optsHTML += `<button class="opt-btn" style="background:var(--primary); color:white; padding:15px; margin:5px; border-radius:10px; border:none; font-size:1.1rem; font-weight:bold; cursor:pointer;" onclick="handleDay2Option(${idx})">${opt.text}</button>`;
    });

    container.innerHTML = `
        <div style="display:flex; flex-direction:column; align-items:center; text-align:center;">
            <img src="${sc.character}" style="width:150px; height:150px; border-radius:50%; border:4px solid var(--primary); background:rgba(0,0,0,0.5); object-fit:contain; margin-bottom:15px;">
            <div style="background:white; color:#333; padding:20px; border-radius:15px; font-size:1.3rem; font-weight:bold; margin-bottom:20px; position:relative; max-width:80%;">
                ${sc.text}
                <div style="position:absolute; top:-10px; left:50%; transform:translateX(-50%); width:0; height:0; border-left:10px solid transparent; border-right:10px solid transparent; border-bottom:10px solid white;"></div>
            </div>
            <div style="display:flex; flex-direction:column; gap:10px; width:100%; max-width:400px;">
                ${optsHTML}
            </div>
        </div>
    `;
}

function handleDay2Option(optIdx) {
    const sc = day2Scenarios[day2Index];
    const opt = sc.options[optIdx];
    
    if (opt.isCorrect) {
        playSound("win");
        showFeedback("day2", opt.msg, true);
        day2Index++;
        setTimeout(renderDay2Scenario, 2500);
    } else {
        playSound("error");
        showFeedback("day2", opt.msg, false);
    }
}



// ==========================================
// 🏆 LIVE LEADERBOARD
// ==========================================
function initLeaderboard() {
    const container = document.getElementById("leaderboard-container");
    if(!container) return;
    
    container.innerHTML = `<h2 style="color:white; text-align:center;">جاري تحميل الأبطال... <i class="fa-solid fa-spinner fa-spin"></i></h2>`;
    
    if (typeof db === "undefined") {
        container.innerHTML = `<h2 style="color:#ef4444; text-align:center;">تعذر الاتصال بقاعدة البيانات.</h2>`;
        return;
    }
    
    // Using limitToLast(10) to only fetch the top 10 scores to save bandwidth and ensure performance!
    db.ref("students").orderByChild("totalScore").limitToLast(10).on("value", (snapshot) => {
        if(!snapshot.exists()) {
            container.innerHTML = `<h2 style="color:white; text-align:center;">لا يوجد أبطال مسجلين حتى الآن!</h2>`;
            return;
        }
        
        let students = [];
        snapshot.forEach((child) => {
            students.push({ id: child.key, ...child.val() });
        });
        
        // Firebase order is ascending, we need descending (highest first)
        students.reverse();
        
        container.innerHTML = "";
        students.forEach((student, index) => {
            let rankMedal = "";
            let bgColor = "rgba(255,255,255,0.05)";
            let borderColor = "rgba(255,255,255,0.1)";
            
            if (index === 0) { rankMedal = "🥇"; bgColor = "rgba(234, 179, 8, 0.2)"; borderColor = "#eab308"; }
            else if (index === 1) { rankMedal = "🥈"; bgColor = "rgba(148, 163, 184, 0.2)"; borderColor = "#94a3b8"; }
            else if (index === 2) { rankMedal = "🥉"; bgColor = "rgba(180, 83, 9, 0.2)"; borderColor = "#b45309"; }
            else { rankMedal = `#${index+1}`; }
            
            container.innerHTML += `
                <div style="background:${bgColor}; border:2px solid ${borderColor}; border-radius:15px; padding:15px 20px; display:flex; align-items:center; justify-content:space-between;">
                    <div style="display:flex; align-items:center; gap:15px;">
                        <span style="font-size:2rem;">${rankMedal}</span>
                        <div>
                            <h3 style="color:white; margin:0; font-size:1.3rem;">${student.name}</h3>
                            <small style="color:#94a3b8;">${student.teamName || "بدون فريق"}</small>
                        </div>
                    </div>
                    <div style="font-size:2rem; font-weight:bold; color:var(--success);">
                        ${student.totalScore || 0} 🌟
                    </div>
                </div>
            `;
        });
    });
}

// ==========================================
// ☠️ DAY 3 STORY: THE BOSS FIGHT
// ==========================================
const day3Scenarios = [
    {
        type: "dialog",
        character: "assets/pirate_villain.png",
        text: "هاهاها! أنا الهاكر الأسود! لقد تمكنت من الوصول إلى نظام هذا التابلت! لن تستطيع إيقافي من سرقة جميع درجاتك وملفاتك!",
        options: [
            { text: "لن أسمح لك! سأحمي نظامي! 🛡️", isCorrect: true, msg: "بطل! استعد للمواجهة." }
        ]
    },
    {
        type: "dialog",
        character: "assets/pirate_villain.png",
        text: "سأبدأ بتخمين كلمة المرور الخاصة بك. هل تعتقد أن (ahmed123) ستحميك مني؟ أنا أستخدم قاموس الاختراق!",
        options: [
            { text: "باسوردي هو: ahmed123", isCorrect: false, msg: "أنت تسهل المهمة عليه! الباسوورد الضعيف ينكسر في ثانية.", penalty: true },
            { text: "باسووردي قوي يحتوي على أرقام وحروف ورموز @!#", isCorrect: true, msg: "ممتاز! الباسوورد المعقد هو أول خط دفاع." }
        ]
    },
    {
        type: "dialog",
        character: "assets/pirate_villain.png",
        text: "تباً! لقد كسر باسووردي. لا مشكلة، سأرسل لك الآن رسالة من إدارة المدرسة تطلب منك تسجيل الدخول لرؤية نتيجتك (عبر الرابط scnool-login.com).",
        options: [
            { text: "أضغط على الرابط وأسجل دخولي فوراً!", isCorrect: false, msg: "أنت وقعت في الفخ (Phishing)! الرابط مزيف ولاحظ حرف n بدلاً من h في مدرسة.", penalty: true },
            { text: "أتجاهل الرابط وأدخل من موقع المدرسة الرسمي.", isCorrect: true, msg: "أنت محقق ذكي! لا نثق بالروابط المشبوهة." }
        ]
    },
    {
        type: "dialog",
        character: "assets/pirate_villain.png",
        text: "مستحيل! أنت ذكي جداً. سألجأ للخدعة الأخيرة! سأستغل أنك جالس في الكافيه وأخترق جهازك عبر (الواي فاي المفتوح) الذي تتصل به!",
        options: [
            { text: "أنا لا أستخدم الواي فاي المفتوح، وأشغل الـ VPN 🔒", isCorrect: true, msg: "ضربة قاضية! التشفير منع الهاكر من رؤية بياناتك." },
            { text: "أستمر باللعب وأتجاهله.", isCorrect: false, msg: "الواي فاي المفتوح يسمح للهاكر باعتراض كل ما ترسله!", penalty: true }
        ]
    },
    {
        type: "dialog",
        character: "assets/pirate_villain.png",
        text: "لااااا! أنظمتي تنهار! لقد فشلت في اختراقك لأنك طبقت كل قواعد الأمن السيبراني. سأهرب الآن قبل أن تكشف هويتي!",
        options: [
            { text: "لقد انتصرت! 🎉🏆", isCorrect: true, msg: "تهانينا! لقد أتممت الدورة وصرت بطلاً في السايبر." }
        ]
    }
];

let day3Index = 0;

function initDay3() {
    day3Index = 0;
    document.getElementById("day3-bg").style.animation = "none";
    renderDay3Scenario();
}

function renderDay3Scenario() {
    const container = document.getElementById("day3-scenario-container");
    if(!container) return;
    
    container.innerHTML = "";
    hideFeedback();

    if (day3Index >= day3Scenarios.length) {
        container.innerHTML = `<h2 style="text-align:center; color:var(--success); font-size:2.5rem; margin-top:50px;">🏆 لقد هزمت الهاكر وانتصرت!</h2>`;
        playSound("win");
        setTimeout(openCertificate, 3000);
        return;
    }

    const sc = day3Scenarios[day3Index];
    let optsHTML = "";
    sc.options.forEach((opt, idx) => {
        optsHTML += `<button class="opt-btn" style="background:#b91c1c; color:white; padding:15px; margin:5px; border-radius:10px; border:2px solid #ef4444; font-size:1.1rem; font-weight:bold; cursor:pointer;" onclick="handleDay3Option(${idx})">${opt.text}</button>`;
    });

    container.innerHTML = `
        <div style="display:flex; flex-direction:column; align-items:center; text-align:center;">
            <img src="${sc.character}" style="width:200px; height:200px; filter:drop-shadow(0 0 20px red); margin-bottom:15px; animation:shake 3s infinite;">
            <div style="background:#1c1917; color:#ef4444; padding:20px; border-radius:15px; font-size:1.4rem; font-weight:bold; margin-bottom:20px; border:1px solid #b91c1c; width:100%;">
                ${sc.text}
            </div>
            <div style="display:flex; flex-direction:column; gap:10px; width:100%; max-width:500px;">
                ${optsHTML}
            </div>
        </div>
    `;
    
    // Add visual effect
    if(day3Index > 0 && day3Index < day3Scenarios.length - 1) {
        document.getElementById("day3-bg").style.animation = "shake 0.5s infinite";
        setTimeout(() => document.getElementById("day3-bg").style.animation = "none", 500);
    }
}

function handleDay3Option(optIdx) {
    const sc = day3Scenarios[day3Index];
    const opt = sc.options[optIdx];
    
    if (opt.isCorrect) {
        playSound("win");
        showFeedback("day3", opt.msg, true);
        day3Index++;
        setTimeout(renderDay3Scenario, 2500);
    } else {
        playSound("error");
        showFeedback("day3", opt.msg, false);
    }
}

