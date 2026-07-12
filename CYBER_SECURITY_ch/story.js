// --- Audio System ---
function playSfx(id) {
    const sound = document.getElementById(`sfx-${id}`);
    if (sound) { sound.currentTime = 0; sound.play().catch(()=>{}); }
}

// --- Characters Database ---
const chars = {
    zain: { name: 'زين', image: 'url(assets/char_zain.png)' },
    sara: { name: 'سارة', image: 'url(assets/char_sara.png)' },
    robot: { name: 'روبو-آمن', image: 'url(assets/char_robot.png)' },
    hacker: { name: 'الظل المجهول', image: 'url(assets/char_hacker.png)' },
    none: { name: '', image: 'none' }
};

// --- Story Database (12 Stories) ---
const library = [
    // --- BOYS STORIES (Zain) ---
    {
        id: 'b1', title: 'فخ الجواهر المجانية', category: 'boys', bg: 'assets/bg_room.png',
        desc: 'احذر من وعود الشحن المجاني في الألعاب.',
        nodes: {
            start: { speaker: 'zain', text: "يا سلام! قربت أوصل للمستوى الأخير، بس محتاج جواهر للبس الجديد.", leftChar: 'zain', rightChar: 'none', next: 'n2' },
            n2: { speaker: 'hacker', text: "مرحباً يا بطل! أنا مطور اللعبة وأريد أن أهديك 10,000 جوهرة مجاناً!", leftChar: 'zain', rightChar: 'hacker', animRight: 'slide-in-right', next: 'n3' },
            n3: { speaker: 'zain', text: "مستحيل! 10 آلاف جوهرة؟ كيف أحصل عليها؟", leftChar: 'zain', rightChar: 'hacker', animLeft: 'bounce', next: 'n4' },
            n4: { speaker: 'hacker', text: "فقط أعطني كلمة المرور (الباسوورد) الخاصة بحسابك وسأقوم بشحنها لك فوراً.", leftChar: 'zain', rightChar: 'hacker',
                choices: [
                    { text: "فكرة ممتازة! خذ الباسوورد واشحن لي الآن.", next: 'bad' },
                    { text: "لا يجب أن أعطي الباسوورد لأحد أبداً!", next: 'good' }
                ]
            },
            bad: { speaker: 'hacker', text: "لقد وقعت في الفخ! الحساب الآن ملكي!", leftChar: 'zain', rightChar: 'hacker', vfx: 'danger', 
                edu: {
                    icon: 'fa-user-lock',
                    title: 'خطوات حماية حسابات الألعاب 🛡️',
                    steps: [
                        'المطور الحقيقي أو الشركة لا تطلب كلمة المرور (الباسوورد) أبداً.',
                        'الوعود بالشحن المجاني هي مجرد طُعم (Phishing) لسرقة الحسابات.',
                        'قم بتفعيل المصادقة الثنائية (2FA) في حسابك لكي لا يُسرق حتى لو عرفوا الباسوورد.'
                    ]
                }, next: 'end_bad' 
            },
            good: { speaker: 'robot', text: "تفكير سليم! هذا محتال يحاول سرقة حسابك (التصيد الاحتيالي).", leftChar: 'zain', rightChar: 'robot', animRight: 'slide-in-right', next: 'end_good' }
        }
    },
    {
        id: 'b2', title: 'تحدي الكاميرا المجهول', category: 'boys', bg: 'assets/bg_room.png',
        desc: 'صديق جديد يطلب فتح الكاميرا في الديسكورد.',
        nodes: {
            start: { speaker: 'zain', text: "ألعب فورتنايت مع فريقي، هناك لاعب جديد يلعب معنا بشكل ممتاز.", leftChar: 'zain', rightChar: 'none', next: 'n2' },
            n2: { speaker: 'hacker', text: "يا زين، افتح الكاميرا لنرى بعضنا ونحن نلعب لتكون اللعبة حماسية أكثر!", leftChar: 'zain', rightChar: 'hacker', animRight: 'slide-in-right', next: 'n3' },
            n3: { speaker: 'zain', text: "لكنني لا أعرفك في الحقيقة، وتعرفنا للتو في اللعبة...", leftChar: 'zain', rightChar: 'hacker',
                choices: [
                    { text: "حسنًا، سأفتح الكاميرا لثوانٍ فقط.", next: 'bad' },
                    { text: "أرفض فتح الكاميرا للغرباء وأستمر باللعب الصوتي فقط.", next: 'good' }
                ]
            },
            bad: { speaker: 'hacker', text: "شكراً لك! لقد التقطت صورة لوجهك وغرفتك وسأستخدمها لابتزازك!", leftChar: 'zain', rightChar: 'hacker', vfx: 'danger', 
                edu: {
                    icon: 'fa-camera',
                    title: 'قواعد الخصوصية مع الغرباء 📷',
                    steps: [
                        'الإنترنت مليء بأشخاص ينتحلون شخصيات أخرى للتقرب منك.',
                        'لا تفتح الكاميرا أبداً لأشخاص لا تعرفهم في الواقع.',
                        'إذا تعرضت للابتزاز بصورة، أخبر والديك فوراً ولا تستجب لطلبات الهاكر.'
                    ]
                }, next: 'end_bad' 
            },
            good: { speaker: 'robot', text: "بطل! إبقاء هويتك وصورتك الخاصة بعيدة عن الغرباء يحميك من أي خطر.", leftChar: 'zain', rightChar: 'robot', animRight: 'slide-in-right', next: 'end_good' }
        }
    },
    {
        id: 'b3', title: 'الفيروس الوهمي', category: 'boys', bg: 'assets/bg_room.png',
        desc: 'تنبيه غريب يظهر أثناء التصفح.',
        nodes: {
            start: { speaker: 'zain', text: "أبحث عن صور لمشروع المدرسة.. ما هذه النافذة الحمراء التي ظهرت فجأة؟", leftChar: 'zain', rightChar: 'none', next: 'n2' },
            n2: { speaker: 'hacker', text: "🚨 تحذير! جهازك مصاب بـ 15 فيروس خطير! اضغط هنا لتحميل برنامج التنظيف فوراً 🚨", leftChar: 'zain', rightChar: 'hacker', animRight: 'slide-in-right', bgFx: 'danger', next: 'n3' },
            n3: { speaker: 'zain', text: "يا إلهي! هل سيفسد الكمبيوتر؟ ماذا أفعل؟", leftChar: 'zain', rightChar: 'hacker', animLeft: 'bounce',
                choices: [
                    { text: "اضغط على التحذير وحمل برنامج التنظيف لإنقاذ الجهاز.", next: 'bad' },
                    { text: "أغلق النافذة (X) ولا تضغط على أي شيء بداخلها.", next: 'good' }
                ]
            },
            bad: { speaker: 'hacker', text: "تم تثبيت الفيروس الحقيقي الآن! لقد خدعتك، هذا البرنامج هو الفيروس نفسه!", leftChar: 'zain', rightChar: 'hacker', vfx: 'danger', 
                edu: {
                    icon: 'fa-bug',
                    title: 'التعامل مع الإعلانات المخيفة 🕷️',
                    steps: [
                        'هذه الخدعة تسمى برمجيات التخويف (Scareware).',
                        'المتصفح لا يمكنه فحص جهازك من الفيروسات، هذه مجرد إعلانات كاذبة.',
                        'الحل هو إغلاق النافذة (X) فوراً وعدم الضغط على "تحميل" أو "موافق".'
                    ]
                }, next: 'end_bad' 
            },
            good: { speaker: 'robot', text: "أعصاب هادئة وتصرف سليم! هذه الإعلانات تسمى (Scareware) وتهدف لتخويفك فقط.", leftChar: 'zain', rightChar: 'robot', animRight: 'slide-in-right', next: 'end_good' }
        }
    },
    {
        id: 'b4', title: 'تحدي التريند الخطير', category: 'boys', bg: 'assets/bg_school.png',
        desc: 'تحدي منتشر يطلب معلومات شخصية.',
        nodes: {
            start: { speaker: 'zain', text: "هناك تحدي (تريند) جديد الكل يقوم به على تيك توك، يبدو ممتعاً!", leftChar: 'zain', rightChar: 'none', next: 'n2' },
            n2: { speaker: 'hacker', text: "في هذا التحدي، قم بتصوير سيارة والدك، ومفتاح منزلك، واذكر اسم شارعكم! لنرى من سيحصد مشاهدات أكثر!", leftChar: 'zain', rightChar: 'hacker', animRight: 'slide-in-right', next: 'n3' },
            n3: { speaker: 'zain', text: "اممم، الجميع يفعله، وستجلب لي إعجابات كثيرة...", leftChar: 'zain', rightChar: 'hacker',
                choices: [
                    { text: "أقوم بتصوير السيارة والشارع وأنشر الفيديو بسرعة.", next: 'bad' },
                    { text: "أتجاهل التحدي، هذه المعلومات خاصة ولا يجب نشرها.", next: 'good' }
                ]
            },
            bad: { speaker: 'hacker', text: "شكراً لك على إعطائنا عنوانك وشكل سيارتكم، نحن الآن نعرف أين تسكن بالضبط!", leftChar: 'zain', rightChar: 'hacker', vfx: 'danger', 
                edu: {
                    icon: 'fa-map-location-dot',
                    title: 'التريندات وخطر التسريب الجغرافي 📍',
                    steps: [
                        'ليس كل ما ينتشر على الإنترنت آمناً للتقليد.',
                        'مشاركة تفاصيل مثل سيارة العائلة، مفتاح المنزل، أو الشارع هي تسريب لبيانات حساسة.',
                        'العصابات تستخدم هذه الفيديوهات لتنفيذ جرائم سرقة في العالم الواقعي.'
                    ]
                }, next: 'end_bad' 
            },
            good: { speaker: 'robot', text: "أنت ذكي! حماية معلوماتك الشخصية أهم بكثير من الإعجابات الوهمية على الإنترنت.", leftChar: 'zain', rightChar: 'robot', animRight: 'slide-in-right', next: 'end_good' }
        }
    },
    {
        id: 'b5', title: 'المتنمر في جروب المدرسة', category: 'boys', bg: 'assets/bg_school.png',
        desc: 'شخص غريب يشتم زين في جروب المدرسة.',
        nodes: {
            start: { speaker: 'zain', text: "جروب المدرسة على الواتساب ممتع، لكن هناك رقم مجهول أرسل صورة لي وكتب تعليقاً مسيئاً!", leftChar: 'zain', rightChar: 'none', next: 'n2' },
            n2: { speaker: 'hacker', text: "هههه انظروا لزين كيف يبدو شكله مضحكاً! أنت فاشل!", leftChar: 'zain', rightChar: 'hacker', animRight: 'slide-in-right', next: 'n3' },
            n3: { speaker: 'zain', text: "أنا غاضب جداً! هل أشتمه أم أتشاجر معه أمام الجميع؟", leftChar: 'zain', rightChar: 'hacker', animLeft: 'bounce',
                choices: [
                    { text: "أرد عليه بشتيمة أقوى لأنتقم منه أمام أصدقائي.", next: 'bad' },
                    { text: "آخذ صورة للشاشة (سكرين شوت)، أعمل له بلوك، وأخبر والدي أو المعلم.", next: 'good' }
                ]
            },
            bad: { speaker: 'hacker', text: "لقد غضبت وبدأت تشتم! الآن سأصور شتائمك وسأرسلها للمدير لتعاقب أنت!", leftChar: 'zain', rightChar: 'hacker', vfx: 'danger', 
                edu: {
                    icon: 'fa-comments',
                    title: 'كيف تواجه التنمر الإلكتروني؟ 🚫',
                    steps: [
                        'الرد بشتيمة أو غضب هو بالضبط ما يبحث عنه المتنمر لإيقاعك في الخطأ.',
                        'الخطوة 1: خذ لقطة شاشة (Screenshot) لتوثيق الإساءة.',
                        'الخطوة 2: قم بحظره (Block) ثم أبلغ الكبار (الوالدين أو الإدارة المدرسية).'
                    ]
                }, next: 'end_bad' 
            },
            good: { speaker: 'robot', text: "تصرف الكبار! المتنمر يبحث عن ردة فعلك، وتجاهلك له وإبلاغ الكبار هو الحل الأقوى.", leftChar: 'zain', rightChar: 'robot', animRight: 'slide-in-right', next: 'end_good' }
        }
    },
    {
        id: 'b6', title: 'واي فاي المول المفتوح', category: 'boys', bg: 'assets/bg_cafe.png',
        desc: 'الحاجة للإنترنت في مكان عام قد تكلفك الكثير.',
        nodes: {
            start: { speaker: 'zain', text: "في المول الآن، وصديقي أرسل لي رابطاً مهماً يجب فتحه، لكن باقتي انتهت.", leftChar: 'zain', rightChar: 'none', next: 'n2' },
            n2: { speaker: 'hacker', text: "*شبكة متاحة: Free_Mall_Internet_5G بدون رقم سري*", leftChar: 'zain', rightChar: 'hacker', animRight: 'slide-in-right', next: 'n3' },
            n3: { speaker: 'zain', text: "ممتاز! شبكة مجانية سريعة ولا تطلب أي باسورد.", leftChar: 'zain', rightChar: 'hacker',
                choices: [
                    { text: "أتصل بها فوراً لأرى ماذا أرسل صديقي.", next: 'bad' },
                    { text: "أنتظر حتى أعود للمنزل أو أطلب من والدي فتح نقطة اتصال (Hotspot).", next: 'good' }
                ]
            },
            bad: { speaker: 'hacker', text: "الشبكة كانت فخاً (Evil Twin) جهزته أنا! الآن أستطيع سرقة كلمات السر التي تكتبها في هاتفك.", leftChar: 'zain', rightChar: 'hacker', vfx: 'danger', 
                edu: {
                    icon: 'fa-wifi',
                    title: 'خطر شبكات الواي فاي المفتوحة 📶',
                    steps: [
                        'الشبكات المفتوحة بدون باسوورد قد تكون شبكات وهمية أنشأها هاكر (Evil Twin).',
                        'بمجرد اتصالك بها، يمكن للهاكر رؤية كل شيء ترسله أو تستقبله، بما في ذلك كلمات السر.',
                        'استخدم دائماً شبكات محمية أو استخدم إنترنت الشريحة (4G/5G).'
                    ]
                }, next: 'end_bad' 
            },
            good: { speaker: 'robot', text: "صبرك أنقذك! الهاكرز يصنعون شبكات وهمية في الأماكن العامة لاصطياد المستعجلين مثلك.", leftChar: 'zain', rightChar: 'robot', animRight: 'slide-in-right', next: 'end_good' }
        }
    },

    // --- GIRLS STORIES (Sara) ---
    {
        id: 'g1', title: 'الرسالة المدرسية الغامضة', category: 'girls', bg: 'assets/bg_school.png',
        desc: 'احذري من الروابط العشوائية حتى لو كانت من "المعلمة".',
        nodes: {
            start: { speaker: 'sara', text: "غداً إجازة! أتساءل إذا كانت المعلمة قد أرسلت لنا درجات الاختبار النهائي.", leftChar: 'sara', rightChar: 'none', next: 'n2' },
            n2: { speaker: 'none', text: "*صوت إشعار* رسالة جديدة من: teacher_x99@school-fake.com", leftChar: 'sara', rightChar: 'none', next: 'n3' },
            n3: { speaker: 'hacker', text: "طالبتي، اضغطي على الرابط التالي فوراً لتحميل ملف درجاتك وإلا سترسبين في المادة!", leftChar: 'sara', rightChar: 'hacker', animRight: 'slide-in-right', next: 'n4' },
            n4: { speaker: 'sara', text: "أرسب؟! يجب أن أحمل الملف بسرعة!", leftChar: 'sara', rightChar: 'hacker', animLeft: 'bounce',
                choices: [
                    { text: "الضغط على الرابط وتحميل الملف الغريب.", next: 'bad' },
                    { text: "فحص الإيميل جيداً وتجاهل الرسالة.", next: 'good' }
                ]
            },
            bad: { speaker: 'hacker', text: "تم اختراق جهازك بنجاح! هذا الملف كان فيروساً.", leftChar: 'sara', rightChar: 'hacker', vfx: 'danger', 
                edu: {
                    icon: 'fa-envelope-open-text',
                    title: 'الحماية من الروابط الخبيثة 🔗',
                    steps: [
                        'الهاكرز يستخدمون أسلوب التخويف ("سترسبين") لجعلك تتصرفين بسرعة دون تفكير.',
                        'دائماً افحصي عنوان البريد الإلكتروني (teacher_x99@school-fake.com) واضح أنه مزيف.',
                        'لا تضغطي على روابط أو تحملي ملفات من مرسل غير موثوق به 100%.'
                    ]
                }, next: 'end_bad' 
            },
            good: { speaker: 'robot', text: "أحسنتِ! عنوان البريد كان مزيفاً والمعلمة لن تستخدم هذا الأسلوب.", leftChar: 'sara', rightChar: 'robot', animRight: 'slide-in-right', next: 'end_good' }
        }
    },
    {
        id: 'g2', title: 'صديقة السناب شات', category: 'girls', bg: 'assets/bg_room.png',
        desc: 'انتحال الشخصيات لسرقة الصور الخاصة.',
        nodes: {
            start: { speaker: 'sara', text: "أراسل صديقتي نورة على سناب شات كالعادة.", leftChar: 'sara', rightChar: 'none', next: 'n2' },
            n2: { speaker: 'hacker', text: "(من حساب نورة): يا سارة، أرسلي لي صورتك بالفستان الجديد لأراها، لقد حذفتها بالخطأ!", leftChar: 'sara', rightChar: 'hacker', animRight: 'slide-in-right', next: 'n3' },
            n3: { speaker: 'sara', text: "لكنني أرسلتها لها أمس.. أسلوب كلامها يبدو غريباً بعض الشيء اليوم.", leftChar: 'sara', rightChar: 'hacker',
                choices: [
                    { text: "أرسل لها الصورة فوراً فهي صديقتي.", next: 'bad' },
                    { text: "أتصل بها هاتفياً لأتأكد أنها هي من يطلب.", next: 'good' }
                ]
            },
            bad: { speaker: 'hacker', text: "أنا لست نورة! لقد هكرت حسابها البارحة، والآن صورتك أصبحت عندي!", leftChar: 'sara', rightChar: 'hacker', vfx: 'danger', 
                edu: {
                    icon: 'fa-user-secret',
                    title: 'انتحال الشخصيات وسرقة الصور 📸',
                    steps: [
                        'حسابات الأصدقاء قد تتعرض للاختراق ويستخدمها الهاكر لطلب صورك أو أموال.',
                        'إذا شعرتِ أن أسلوب صديقتك غريب، توقفي عن المحادثة فوراً.',
                        'اتصلي بها هاتفياً (مكالمة عادية) للتأكد من هويتها قبل إرسال أي صورة.'
                    ]
                }, next: 'end_bad' 
            },
            good: { speaker: 'robot', text: "خطوة عبقرية! الحساب كان مسروقاً بالفعل، والاتصال الهاتفي كشف الحيلة.", leftChar: 'sara', rightChar: 'robot', animRight: 'slide-in-right', next: 'end_good' }
        }
    },
    {
        id: 'g3', title: 'مسابقة الأيفون الوهمية', category: 'girls', bg: 'assets/bg_cafe.png',
        desc: 'الإعلانات التي تطلب معلومات شخصية للحصول على جوائز.',
        nodes: {
            start: { speaker: 'sara', text: "أتصفح الانستجرام، وهناك حساب مشهور يعلن عن مسابقة.", leftChar: 'sara', rightChar: 'none', next: 'n2' },
            n2: { speaker: 'hacker', text: "🎉 مبروك يا سارة! تم اختيارك عشوائياً للفوز بأيفون 15 برو ماكس! لكي نرسله لك، ادخلي باسوورد حسابك البنكي للتأكيد فقط. 🎉", leftChar: 'sara', rightChar: 'hacker', animRight: 'slide-in-right', next: 'n3' },
            n3: { speaker: 'sara', text: "رائع جداً! لطالما حلمت بهذا الهاتف.. لكن هل يطلبون الباسوورد؟", leftChar: 'sara', rightChar: 'hacker',
                choices: [
                    { text: "أعطيهم البيانات بسرعة قبل أن تضيع الجائزة.", next: 'bad' },
                    { text: "أتجاهل الرسالة تماماً، لا توجد جوائز تطلب باسوردات.", next: 'good' }
                ]
            },
            bad: { speaker: 'hacker', text: "شكراً على الباسوورد! لا يوجد أيفون، لكنني سأسرق كل نقودك!", leftChar: 'sara', rightChar: 'hacker', vfx: 'danger', 
                edu: {
                    icon: 'fa-gift',
                    title: 'خداع الجوائز الوهمية 🎁',
                    steps: [
                        'لا يوجد شيء مجاني على الإنترنت. الرسائل العشوائية بالفوز هي خدعة لسرقتك.',
                        'الشركات الحقيقية لا تطلب منك كلمات السر (الباسوورد) لتسليم الجوائز.',
                        'قومي بحظر الحساب الذي يرسل هذه الرسائل فوراً.'
                    ]
                }, next: 'end_bad' 
            },
            good: { speaker: 'robot', text: "ممتازة! الجوائز الحقيقية لا تتطلب كلمات سر أو بيانات سرية.", leftChar: 'sara', rightChar: 'robot', animRight: 'slide-in-right', next: 'end_good' }
        }
    },
    {
        id: 'g4', title: 'صديقة اللعبة الغريبة', category: 'girls', bg: 'assets/bg_room.png',
        desc: 'خطورة الثقة بأشخاص الإنترنت ولقائهم.',
        nodes: {
            start: { speaker: 'sara', text: "ألعب لعبة بناء المدن وتعرفت على فتاة لطيفة جداً اسمها (لولو).", leftChar: 'sara', rightChar: 'none', next: 'n2' },
            n2: { speaker: 'hacker', text: "يا سارة، نحن نلعب معاً منذ شهر. ما رأيك أن نلتقي غداً في الحديقة العامة وحدنا لنلعب معاً في الواقع؟", leftChar: 'sara', rightChar: 'hacker', animRight: 'slide-in-right', next: 'n3' },
            n3: { speaker: 'sara', text: "تبدو فكرة لطيفة، هي فتاة في عمري، أليس كذلك؟", leftChar: 'sara', rightChar: 'hacker',
                choices: [
                    { text: "أوافق وأذهب لمقابلتها دون إخبار أحد.", next: 'bad' },
                    { text: "أرفض اللقاء، وأخبر والدتي فوراً عن هذا الطلب الغريب.", next: 'good' }
                ]
            },
            bad: { speaker: 'hacker', text: "لست (لولو) ولست فتاة من الأساس! لقد استدرجتك!", leftChar: 'sara', rightChar: 'hacker', vfx: 'danger', 
                edu: {
                    icon: 'fa-person-harassing',
                    title: 'خطر لقاء الغرباء من الإنترنت ⚠️',
                    steps: [
                        'الهاكرز والمجرمون يستخدمون أسماء وصور بنات مزيفة لكسب ثقتك.',
                        'لا توافقي أبداً على مقابلة أي شخص تعرفتِ عليه في الألعاب أو السوشيال ميديا.',
                        'إذا طلب منك أحدهم اللقاء، أخبري والدتك أو والدك فوراً واقطعي الاتصال به.'
                    ]
                }, next: 'end_bad' 
            },
            good: { speaker: 'robot', text: "تصرف حكيم وآمن! إخبار الكبار يحميك من المتطفلين والخاطفين خلف الشاشات.", leftChar: 'sara', rightChar: 'robot', animRight: 'slide-in-right', next: 'end_good' }
        }
    },
    {
        id: 'g5', title: 'الباسوورد السهل', category: 'girls', bg: 'assets/bg_room.png',
        desc: 'أهمية كلمات السر المعقدة.',
        nodes: {
            start: { speaker: 'sara', text: "أريد إنشاء حساب جديد، والموقع يطلب مني كلمة سر قوية. لكنني أنسى بسرعة.", leftChar: 'sara', rightChar: 'none', next: 'n2' },
            n2: { speaker: 'sara', text: "سأكتب اسم قطتي (Mimi) فهو سهل جداً ولن أنساه أبداً.", leftChar: 'sara', rightChar: 'none', next: 'n3' },
            n3: { speaker: 'hacker', text: "*يقوم الهاكر بمحاولة تخمين كلمة السر باستخدام معلومات سارة المنشورة*", leftChar: 'sara', rightChar: 'hacker', animRight: 'slide-in-right',
                choices: [
                    { text: "أعتمد كلمة المرور (Mimi) لأنها سهلة.", next: 'bad' },
                    { text: "أقوم بتغييرها لكلمة قوية مثل (Mimi#2026!)", next: 'good' }
                ]
            },
            bad: { speaker: 'hacker', text: "سهل جداً! لقد خمنت اسم قطتك لأنك نشرتِ صورتها البارحة، حسابك أصبح لي!", leftChar: 'sara', rightChar: 'hacker', vfx: 'danger', 
                edu: {
                    icon: 'fa-key',
                    title: 'كيف تصنعين كلمة مرور لا تقهر؟ 🔑',
                    steps: [
                        'الهاكرز يجمعون معلوماتك المنشورة (اسم قطتك، تاريخ ميلادك) لتخمين الباسوورد.',
                        'لا تستخدمي كلمات بسيطة أو معلومات شخصية معروفة.',
                        'الباسوورد القوي يجب أن يحتوي على (حروف كبيرة وصغيرة، أرقام، ورموز مثل #@!).'
                    ]
                }, next: 'end_bad' 
            },
            good: { speaker: 'robot', text: "ممتازة! دمج الأحرف والأرقام والرموز يجعل من المستحيل تقريباً اختراق حسابك.", leftChar: 'sara', rightChar: 'robot', animRight: 'slide-in-right', next: 'end_good' }
        }
    },
    {
        id: 'g6', title: 'جروب الواتساب المجهول', category: 'girls', bg: 'assets/bg_school.png',
        desc: 'الروابط المشبوهة داخل المجموعات المجهولة.',
        nodes: {
            start: { speaker: 'sara', text: "رقم غريب قام بإضافتي لجروب واتساب كبير لا أعرف أحداً فيه.", leftChar: 'sara', rightChar: 'none', next: 'n2' },
            n2: { speaker: 'hacker', text: "مرحباً بالجميع! اضغطوا على هذا الرابط لتغيير لون الواتساب الخاص بكم للون الوردي!", leftChar: 'sara', rightChar: 'hacker', animRight: 'slide-in-right', next: 'n3' },
            n3: { speaker: 'sara', text: "لون وردي للواتساب؟ هذا لطيف، لكن الرابط شكله غريب.", leftChar: 'sara', rightChar: 'hacker', animLeft: 'bounce',
                choices: [
                    { text: "أضغط على الرابط لتحميل الميزة الجديدة.", next: 'bad' },
                    { text: "لا أضغط على الرابط وأغادر هذه المجموعة فوراً.", next: 'good' }
                ]
            },
            bad: { speaker: 'hacker', text: "لقد ضغطتِ على الرابط! لقد سيطر الفيروس على جهازك وبدأ يرسل الرابط لكل جهات اتصالك!", leftChar: 'sara', rightChar: 'hacker', vfx: 'danger', 
                edu: {
                    icon: 'fa-user-group',
                    title: 'الحذر من المجموعات المجهولة 💬',
                    steps: [
                        'لا يوجد تحديث رسمي يغيّر لون التطبيقات من خلال روابط في الواتساب.',
                        'الروابط في الجروبات المجهولة هي في الغالب فيروسات لتدمير جهازك أو اختراقه.',
                        'غادري الجروب فوراً، وامنعي إضافتك للجروبات عبر إعدادات الخصوصية في الواتساب.'
                    ]
                }, next: 'end_bad' 
            },
            good: { speaker: 'robot', text: "سرعة بديهة رائعة! الخروج من الجروبات المجهولة وعدم ضغط الروابط هو خط الدفاع الأول.", leftChar: 'sara', rightChar: 'robot', animRight: 'slide-in-right', next: 'end_good' }
        }
    }
];

// --- Engine State ---
let currentStory = null;
let currentNodeId = null;
let isTyping = false;
let currentTextFull = "";
let typeTimeout = null;
let activeCategory = 'boys';

// --- DOM Elements ---
const mainMenu = document.getElementById('main-menu');
const storyGrid = document.getElementById('story-grid-container');
const btnBoys = document.querySelector('.filter-btn.boys');
const btnGirls = document.querySelector('.filter-btn.girls');

const vnEngine = document.getElementById('vn-engine');
const vnBg = document.getElementById('vn-background');
const speakerName = document.getElementById('speaker-name');
const dialogueText = document.getElementById('dialogue-text');
const charLeft = document.getElementById('char-left');
const charRight = document.getElementById('char-right');
const clickIndicator = document.getElementById('click-indicator');
const choicesContainer = document.getElementById('choices-container');
const vfxOverlay = document.getElementById('vfx-overlay');
const dialogueBox = document.getElementById('dialogue-box');

// End Screen Elements
const endScreen = document.getElementById('end-screen');
const endTitle = document.getElementById('end-title');
const endMsg = document.getElementById('end-msg');
const trainingBtn = document.getElementById('training-btn');
const restartBtn = document.getElementById('restart-btn');

// Prize Elements
const prizeContainer = document.getElementById('prize-container');
const prizeChest = document.getElementById('chest');
const prizeReward = document.getElementById('prize-reward');

// Educational Animation Elements
const eduContainer = document.getElementById('educational-animation-container');
const eduIcon = document.getElementById('edu-icon');
const eduTitle = document.getElementById('edu-title');
const eduSteps = document.getElementById('edu-steps');

// --- Initialization ---
let storiesConfig = globalStoriesConfig;

window.onStoriesUpdated = function(data) {
    storiesConfig = data || {};
};

function filterStories(category) {
    playSfx('click');
    activeCategory = category;
    
    if (category === 'boys') {
        btnBoys.classList.add('active');
        btnGirls.classList.remove('active');
    } else {
        btnGirls.classList.add('active');
        btnBoys.classList.remove('active');
    }
    
    renderGrid();
}

function renderGrid() {
    storyGrid.innerHTML = '';
    const filteredStories = library.filter(s => s.category === activeCategory);
    
    filteredStories.forEach((story, index) => {
        const cardClass = story.category === 'boys' ? 'boys-card' : 'girls-card';
        const card = document.createElement('div');
        card.className = `story-card ${cardClass}`;
        card.onclick = () => requestStoryStart(story.id);
        
        card.innerHTML = `
            <div class="story-num-badge">${index + 1}</div>
            <div class="card-img" style="background-image: url('${story.bg}');"></div>
            <h3>${story.title}</h3>
            <p>${story.desc}</p>
        `;
        storyGrid.appendChild(card);
    });
}

// Initial render
renderGrid();


// --- PIN Verification Logic ---
let pendingStoryId = null;
const pinModal = document.getElementById('pin-modal');
const pinInput = document.getElementById('story-pin-input');
const pinError = document.getElementById('pin-error');

function requestStoryStart(storyId) {
    playSfx('click');
    storiesConfig = globalStoriesConfig;
    const config = storiesConfig[storyId];
    
    if (config && config.pin && config.pin.trim() !== '') {
        // Require PIN
        pendingStoryId = storyId;
        pinInput.value = '';
        pinError.classList.add('hidden');
        pinModal.classList.remove('hidden');
    } else {
        // No PIN required
        launchStory(storyId);
    }
}

function verifyStoryPin() {
    if (!pendingStoryId) return;
    storiesConfig = globalStoriesConfig;
    const config = storiesConfig[pendingStoryId];
    const enteredPin = pinInput.value.trim();
    
    if (config.pin === enteredPin) {
        playSfx('unlock');
        pinModal.classList.add('hidden');
        launchStory(pendingStoryId);
    } else {
        playSfx('error');
        pinError.classList.remove('hidden');
        pinInput.value = '';
        
        // shake animation
        pinModal.children[0].style.animation = 'none';
        void pinModal.children[0].offsetWidth;
        pinModal.children[0].style.animation = 'shake 0.5s cubic-bezier(.36,.07,.19,.97) both';
    }
}

function closePinModal() {
    playSfx('click');
    pinModal.classList.add('hidden');
    pendingStoryId = null;
}

// --- VN Engine ---
function launchStory(storyId) {
    storiesConfig = globalStoriesConfig;
    if (!storiesConfig[storyId]) storiesConfig[storyId] = { pin: '', views: 0 };
    
    // Increment view count in Firebase directly
    db.ref('cyber_stories_config/' + storyId + '/views').set(
        (storiesConfig[storyId].views || 0) + 1
    );

    currentStory = library.find(s => s.id === storyId);
    currentNodeId = 'start';
    
    mainMenu.classList.remove('active');
    vnEngine.classList.add('active');
    vnBg.style.backgroundImage = `url('${currentStory.bg}')`;
    
    charLeft.className = 'char sprite hidden';
    charRight.className = 'char sprite hidden';
    
    loadNode();
}

function loadNode() {
    if (currentNodeId.startsWith('end_')) {
        handleEnding(currentNodeId);
        return;
    }

    const node = currentStory.nodes[currentNodeId];
    
    if (node.vfx === 'danger') {
        playSfx('shock');
        vnEngine.classList.add('shake');
        vfxOverlay.className = 'vfx-danger';
        setTimeout(() => vnEngine.classList.remove('shake'), 500);
    } else {
        vfxOverlay.className = '';
    }

    if (node.bgFx === 'danger') vnBg.classList.add('bg-grayscale');
    else vnBg.classList.remove('bg-grayscale');

    updateCharacter(charLeft, node.leftChar, node.speaker, node.animLeft);
    updateCharacter(charRight, node.rightChar, node.speaker, node.animRight);

    speakerName.innerText = chars[node.speaker] ? chars[node.speaker].name : '???';
    
    currentTextFull = node.text;
    dialogueText.innerHTML = '';
    choicesContainer.innerHTML = '';
    choicesContainer.classList.add('hidden');
    clickIndicator.style.display = 'block';
    
    isTyping = true;
    let i = 0;
    
    function typeWriter() {
        if (i < currentTextFull.length && isTyping) {
            dialogueText.innerHTML += currentTextFull.charAt(i);
            if(i % 3 === 0) playSfx('type'); 
            i++;
            typeTimeout = setTimeout(typeWriter, 35);
        } else {
            finishTyping(node);
        }
    }
    
    clearTimeout(typeTimeout);
    typeWriter();
}

function updateCharacter(el, charKey, speakerKey, animClass) {
    if (!charKey || charKey === 'none') {
        el.className = 'char sprite hidden';
    } else {
        el.style.backgroundImage = chars[charKey].image;
        el.classList.remove('hidden');
        
        el.classList.remove('anim-slide-in-left', 'anim-slide-in-right', 'anim-bounce');
        void el.offsetWidth;
        
        if (animClass) el.classList.add(`anim-${animClass}`);
        if (animClass === 'bounce') playSfx('bounce');

        if (charKey === speakerKey) {
            el.classList.add('speaking');
            el.classList.remove('dimmed');
        } else {
            el.classList.remove('speaking');
            el.classList.add('dimmed');
        }
    }
}

function finishTyping(node) {
    isTyping = false;
    dialogueText.innerHTML = currentTextFull;
    
    if (node.choices) {
        clickIndicator.style.display = 'none';
        choicesContainer.innerHTML = '';
        node.choices.forEach(choice => {
            const btn = document.createElement('button');
            btn.className = 'choice-btn';
            btn.innerText = choice.text;
            btn.onclick = (e) => {
                e.stopPropagation(); 
                playSfx('click');
                currentNodeId = choice.next;
                loadNode();
            };
            choicesContainer.appendChild(btn);
        });
        choicesContainer.classList.remove('hidden');
    }
}

dialogueBox.addEventListener('click', () => {
    if (isTyping) {
        isTyping = false;
        clearTimeout(typeTimeout);
        finishTyping(currentStory.nodes[currentNodeId]);
    } else {
        const node = currentStory.nodes[currentNodeId];
        if (node && !node.choices && node.next) {
            playSfx('click');
            currentNodeId = node.next;
            loadNode();
        }
    }
});

// --- Ending Mechanics ---
function handleEnding(endId) {
    vnEngine.classList.remove('active');
    endScreen.classList.add('active');
    
    eduContainer.classList.add('hidden');
    prizeContainer.classList.add('hidden');
    prizeChest.classList.remove('hidden');
    prizeReward.classList.add('hidden');
    trainingBtn.classList.add('hidden');
    restartBtn.classList.add('hidden');
    
    if (endId === 'end_bad') {
        playSfx('shock');
        endTitle.innerText = "لا تستسلم! نتعلم من الأخطاء 💡";
        endTitle.className = "end-bad";
        endMsg.innerText = "لقد اتخذت قراراً خاطئاً هذه المرة. انظر للخطوات التوعوية التالية لتعرف كيف تتجنب هذا الفخ:";
        
        eduContainer.classList.remove('hidden');
        
        // Populate Educational Custom Animation
        const badNode = Object.values(currentStory.nodes).find(n => n.edu);
        if (badNode && badNode.edu) {
            eduIcon.className = `fa-solid ${badNode.edu.icon}`;
            eduTitle.innerText = badNode.edu.title;
            eduSteps.innerHTML = '';
            badNode.edu.steps.forEach(step => {
                const li = document.createElement('li');
                li.innerText = step;
                eduSteps.appendChild(li);
            });
        }
        
        restartBtn.classList.remove('hidden');
        restartBtn.innerHTML = '<i class="fa-solid fa-list"></i> فهمت الدرس، العودة للمكتبة';
        
    } else {
        playSfx('win');
        endTitle.innerText = "المهمة تمت بنجاح! ✅";
        endTitle.className = "end-good";
        endMsg.innerText = "قرار حكيم جداً! لقد تمكنت من اكتشاف الخطر بذكاء. إليك مكافأتك:";
        
        // Show Prize Mechanics
        prizeContainer.classList.remove('hidden');
    }
}

function openChest() {
    playSfx('win');
    prizeChest.classList.add('hidden');
    prizeReward.classList.remove('hidden');
    
    if (activeCategory === 'boys') {
        prizeReward.innerHTML = '🛡️<br><span style="font-size:2rem; color:var(--primary);">درع بطل السايبر!</span>';
    } else {
        prizeReward.innerHTML = '👑<br><span style="font-size:2rem; color:var(--girls-color);">تاج أميرة الإنترنت!</span>';
    }
    
    trainingBtn.classList.remove('hidden');
    restartBtn.classList.remove('hidden');
    restartBtn.innerHTML = '<i class="fa-solid fa-list"></i> العودة لمكتبة القصص';
}

function goMainMenu() {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    mainMenu.classList.add('active');
}

function goToTraining() {
    window.location.href = 'index.html';
}
