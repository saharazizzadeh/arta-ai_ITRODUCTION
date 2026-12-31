/* دانش چت‌بات دربارهٔ تیم. صفحهٔ «دربارهٔ ما»، پرسش‌های صفحهٔ اصلی و چت‌بات همه از همین فایل می‌خوانند.
   این متن‌ها عمومی‌اند؛ چیزی را که مشتری نباید بداند اینجا ننویسید.
     q     پرسش                     a    پاسخ
     also  شکل‌های دیگر همان پرسش، با | جدا شده. هرچه بیشتر، پاسخ فوری بیشتر.
     on    "about" در صفحهٔ دربارهٔ ما، "home" در صفحهٔ اصلی، خالی فقط در چت‌بات
     chip  دکمهٔ آماده در چت‌بات       ask  بعد از پاسخ، راه ارتباط با تیم را پیشنهاد بده
   {brand} و {founder} از config.js پر می‌شوند. */
export const RAW_KNOWLEDGE = {
  fa: [
    { q: "{brand} چیست؟", chip: 1, on: "about", also: "آرتای چیست|شما کی هستین|آرتا چیست|شما کی هستید|کی هستین|درباره شما|درباره تیم|معرفی تیم|خودتان را معرفی کنید|چه کار می‌کنید|کارتان چیست|شرکت شما چیست", a: "{brand} تیمی در اردبیل است که برای مجموعه‌های آموزشی دستیار هوشمند می‌سازد؛ از چت‌بات و پلنر درسی تا گزارش برای والدین." },
    { q: "بنیان‌گذار {brand} کیست؟", on: "about", also: "فاندر کیست|موسس کیست|موسس شرکت کیست|موسس شما|مدیر تیم کیست|مدیرعامل|صاحب شرکت کیست|چه کسی تیم را راه انداخته|چه کسی پشت این کار است|سحر عزیززاده کیست", a: "{founder} بنیان‌گذار {brand} است و کار را همراه تیم پیش می‌برد." },
    { q: "برای چه مجموعه‌هایی کار می‌کنید؟", on: "about", also: "برای چه کسانی|مشتری‌های شما چه کسانی هستند|به درد مدرسه می‌خورد|برای مدرسه ما هم کار می‌کنید|برای مدرسه|برای آموزشگاه زبان هم کار می‌کنید|برای پانسیون و سالن مطالعه|برای مدرسه غیردولتی|برای تیزهوشان", a: "ما با آموزشگاه‌های کنکور و تیزهوشان، سالن‌های مطالعه و پانسیون‌ها، مدارس غیردولتی و آموزشگاه‌های زبان همکاری می‌کنیم." },
    { q: "چه خدماتی دارید؟", chip: 1, also: "خدمات شما|امکانات|محصول شما چیست|چی می‌سازید|چه چیزی ارائه می‌دهید|چه امکاناتی دارد", a: "خدمات ما شامل چت‌بات آموزشی، پلنر درسی، گزارش شبانه برای والدین، یادآوری قسط و غیبت و پنل مدیریت است. متناسب با نیاز مجموعهٔ شما راه‌اندازی می‌شود." },
    { q: "چت‌بات شما چطور کار می‌کند؟", also: "ربات چطور جواب می‌دهد|چت بات آموزشگاه|ربات شبانه روزی است|چت‌بات چه ساعتی جواب می‌دهد|جزوه را می‌خواند", a: "چت‌بات بر پایهٔ جزوه‌های اساتید خود شما کار می‌کند و دانش‌آموز در هر ساعتی می‌تواند سؤالش را بپرسد." },
    { q: "اگر ربات جواب را نداند چه می‌شود؟", on: "home", also: "ربات اشتباه می‌کند|خطای هوش مصنوعی|جواب غلط بدهد|چقدر دقیق است", a: "هیچ هوش مصنوعی‌ای بی‌خطا نیست. ربات بر اساس جزوه‌های شما پاسخ می‌دهد، منبع را نشان می‌دهد و سؤال‌های نامطمئن را به پشتیبان می‌سپارد." },
    { q: "پلنر چیست؟", also: "برنامه‌ریز درسی|برنامه‌ریزی هفتگی|پلنر چطور کار می‌کند|کار عقب‌افتاده", a: "پلنر برنامهٔ هفتگی دانش‌آموز را مدیریت می‌کند. کارهای عقب‌افتاده با یک دکمه به روز بعد منتقل می‌شود و مشاور وضعیت واقعی هفته را می‌بیند." },
    { q: "والدین چطور در جریان قرار می‌گیرند؟", also: "گزارش والدین|پیامک به والدین|گزارش شبانه|خبر دادن به پدر و مادر", a: "گزارش هر روز به‌صورت خودکار آماده و برای والدین پیامک می‌شود، بدون اینکه پشتیبان لازم باشد تک‌تک تماس بگیرد." },
    { q: "پنل مدیر چه دارد؟", also: "پنل مدیریت|یادآور قسط|غیبت|چند شعبه داریم|چند واحد|حضور و غیاب", a: "مدیر وضعیت همهٔ واحدها را در یک پنل می‌بیند و یادآوری قسط‌ها به‌موقع ارسال می‌شود. هر همکار فقط به بخش خودش دسترسی دارد." },
    { q: "چه کسی اطلاعات دانش‌آموزان را می‌بیند؟", on: "home", also: "اطلاعات دانش‌آموزان امن است|امنیت اطلاعات|حریم خصوصی دانش‌آموز|اطلاعات ما محرمانه می‌ماند|داده‌ها کجاست", a: "فضای هر آموزشگاه کاملاً جداست و هر همکار فقط به بخش خودش دسترسی دارد." },
    { q: "سایت فعلی‌مان را باید عوض کنیم؟", on: "home", also: "سایت داریم|کنار سایت خودمان کار می‌کند|به سایت ما وصل می‌شود", a: "خیر، چت‌بات و پلنر در کنار سایت فعلی شما هم کار می‌کنند." },
    { q: "چطور شروع کنیم؟", chip: 1, on: "about", also: "مراحل کار|روند کار|شروع همکاری|چطور همکاری کنیم|راه‌اندازی چطور است|نصب چطور است", a: "ابتدا در یک جلسهٔ حضوری با مجموعه و نیازهای شما آشنا می‌شویم. سپس جزوه‌ها و پیام‌ها را تنظیم می‌کنیم و کار با پلتفرم را به همکارانتان آموزش می‌دهیم." },
    { q: "بعد از راه‌اندازی پشتیبانی دارید؟", also: "پشتیبانی|آموزش همکاران|بعد از شروع چه می‌شود", a: "بله، بعد از راه‌اندازی هم تیم ما کنار شما و همکارانتان است." },
    { q: "کجا هستید؟", on: "about", also: "آدرس شما|دفتر شما کجاست|در کدام شهر هستید|اردبیل هستید|موقعیت شما", a: "ما در اردبیل هستیم و برای جلسهٔ حضوری به مجموعهٔ شما می‌آییم." },
    { q: "چطور جلسه بگذاریم؟", also: "درخواست جلسه|وقت جلسه|جلسه|جلسه می‌خواهم|قرار ملاقات|رزرو جلسه|دمو می‌خواهم|جلسه حضوری", a: "کافی است فرم «درخواست جلسه» را در همین سایت پر کنید تا برای هماهنگی زمان با شما تماس بگیریم." },
    { q: "هزینه چقدر است؟", chip: 1, ask: 1, also: "قیمت|هزینه|تعرفه|قیمت چنده|هزینه چت‌بات|چقدر می‌شود|چند تومان|قیمت خدمات شما|هزینه راه‌اندازی|هزینه ماهانه", a: "هزینه به تعداد دانش‌آموزان و امکاناتی که نیاز دارید بستگی دارد. بعد از آشنایی با مجموعهٔ شما، مبلغ دقیق را اعلام می‌کنیم." },
  ],
  az: [
    { q: "{brand} nədir?", chip: 1, on: "about", also: "siz kimsiniz|nə işlə məşğulsunuz|komanda haqqında|haqqınızda|nə edirsiniz", a: "{brand} Ərdəbildə təhsil mərkəzləri üçün ağıllı köməkçi hazırlayan komandadır: çatbot, dərs planı və valideynlər üçün hesabat." },
    { q: "{brand} komandasının qurucusu kimdir?", on: "about", also: "qurucu kimdir|təsisçi kimdir|rəhbər kimdir|komandanın rəhbəri", a: "{brand} komandasının qurucusu {founder}, işi komanda ilə birlikdə aparır." },
    { q: "Kimlər üçün işləyirsiniz?", on: "about", also: "müştəriləriniz kimdir|məktəb üçün|dil kursu üçün|pansion üçün|oxu zalı üçün", a: "İmtahan və istedadlılar kursları, oxu zalları və pansionlar, özəl məktəblər və dil kursları ilə əməkdaşlıq edirik." },
    { q: "Hansı xidmətləriniz var?", chip: 1, also: "xidmətlər|imkanlar|məhsulunuz nədir|nə təklif edirsiniz", a: "Xidmətlərimiz: tədris çatbotu, dərs planı, valideynlər üçün axşam hesabatı, ödəniş və davamiyyət xatırlatması, idarəetmə paneli. Hamısını sizin ehtiyacınıza uyğun qururuq." },
    { q: "Çatbotunuz necə işləyir?", also: "çatbot|bot necə cavab verir|bot gecə də işləyir", a: "Çatbot öz müəllimlərinizin konspektləri əsasında işləyir və şagird istənilən saatda sual verə bilər." },
    { q: "Bot cavabı bilməsə nə olur?", on: "home", also: "bot səhv edir|nə qədər dəqiqdir|səhv cavab", a: "Heç bir süni intellekt səhvsiz deyil. Bot konspektlərinizdən cavab verir, mənbəni göstərir və əmin olmadığı sualı müəllimə ötürür." },
    { q: "Dərs planı necə işləyir?", also: "plan nədir|həftəlik plan|planner", a: "Şagirdin həftəlik planını idarə edir. Yarımçıq işlər bir düymə ilə növbəti günə keçir və məsləhətçi həftənin real vəziyyətini görür." },
    { q: "Valideynlər necə xəbər tutur?", also: "valideyn hesabatı|valideynə sms|axşam hesabatı", a: "Günün hesabatı avtomatik hazırlanır və valideynlərə SMS ilə göndərilir." },
    { q: "Müdir panelində nə var?", also: "idarə paneli|ödəniş xatırlatması|davamiyyət|bir neçə filial", a: "Müdir bütün filialları bir paneldə görür və ödəniş xatırlatmaları vaxtında göndərilir. Hər əməkdaş yalnız öz bölməsinə daxil ola bilir." },
    { q: "Şagird məlumatlarını kim görür?", on: "home", also: "məlumat təhlükəsizliyi|məxfilik|şəxsi məlumat", a: "Hər kursun sahəsi ayrıdır və hər işçi yalnız öz hissəsini görür." },
    { q: "Saytımızı dəyişməliyik?", on: "home", also: "saytımız var|saytımıza qoşulur", a: "Xeyr. Çatbot və plan hazırkı saytınızla yanaşı işləyir." },
    { q: "Necə başlayaq?", chip: 1, on: "about", also: "iş mərhələləri|əməkdaşlıq necə başlayır|quraşdırma", a: "Əvvəlcə görüşüb mərkəzinizlə və ehtiyaclarınızla tanış oluruq. Sonra konspektləri və mesajları tənzimləyir, əməkdaşlarınıza platformanı öyrədirik." },
    { q: "Sonra dəstək verirsiniz?", also: "dəstək|işçilərin öyrədilməsi", a: "Bəli, işə saldıqdan sonra da komandamız sizin və əməkdaşlarınızın yanındadır." },
    { q: "Harada yerləşirsiniz?", on: "about", also: "ünvanınız|ofisiniz haradadır|hansı şəhərdəsiniz", a: "Ərdəbildəyik və görüş üçün sizin mərkəzə gəlirik." },
    { q: "Görüşü necə təyin edək?", also: "görüş|görüş müraciəti|demo istəyirəm", a: "Saytdakı görüş formasını doldurun, vaxtı razılaşdırmaq üçün sizinlə əlaqə saxlayaq." },
    { q: "Qiymət nə qədərdir?", chip: 1, ask: 1, also: "qiymət|neçəyədir|xərc|aylıq qiymət|nə qədər başa gəlir", a: "Qiymət şagird sayından və sizə lazım olan imkanlardan asılıdır. Mərkəzinizlə tanış olduqdan sonra dəqiq məbləği bildiririk." },
  ],
  en: [
    { q: "What is {brand}?", chip: 1, on: "about", also: "who are you|what do you do|about your team|about you|tell me about your company|introduce yourself", a: "{brand} is a team in Ardabil that builds smart assistants for education centres, from chatbots and study planners to reports for parents." },
    { q: "Who founded {brand}?", on: "about", also: "who is the founder|founder|who is the owner|who runs the team|ceo|who is sahar", a: "{founder} founded {brand} and leads the work together with the team." },
    { q: "Who do you work with?", on: "about", also: "who are your customers|do you work with schools|do you work with language schools|study halls", a: "We work with exam and gifted prep institutes, study halls and boarding houses, private schools and language schools." },
    { q: "What services do you offer?", chip: 1, also: "services|features|what do you build|your product", a: "We offer an educational chatbot, a study planner, nightly reports for parents, instalment and absence reminders, and a management panel. We set them up around what your institute needs." },
    { q: "How does your chatbot work?", also: "chatbot|how does the bot answer|does the bot work at night", a: "The chatbot works from your own teachers' notes, and students can ask at any hour." },
    { q: "What if the bot doesn't know the answer?", on: "home", also: "does the bot make mistakes|wrong answer|how accurate is it", a: "No AI is error-free. The bot answers from your notes, shows its source and passes uncertain questions to a tutor." },
    { q: "What does the planner do?", also: "planner|study plan|weekly plan", a: "It manages each student's weekly plan. Unfinished work moves to the next day with one button, and the adviser sees how the week really went." },
    { q: "How do parents stay informed?", also: "parent report|sms to parents|nightly report", a: "Each day's report is prepared automatically and sent to parents by text." },
    { q: "What does the manager's panel do?", also: "admin panel|instalment reminder|absence|several branches", a: "The manager sees every branch in one panel, and instalment reminders go out on time. Each staff member can open only their own part." },
    { q: "Who can see student information?", on: "home", also: "data security|student privacy|is our data safe", a: "Each institute's space is separate, and each staff member sees only their own part." },
    { q: "Do we have to replace our website?", on: "home", also: "we already have a website|does it work with our site", a: "No. The chatbot and planner also work beside your current site." },
    { q: "How do we start?", chip: 1, on: "about", also: "what are the steps|how to get started|setup process|how do we work together", a: "We start with a meeting to get to know your institute and what it needs. Then we set up your notes and messages and train your staff on the platform." },
    { q: "Do you give support afterwards?", also: "support|staff training|after launch", a: "Yes. Our team stays with you and your staff after the launch." },
    { q: "Where are you based?", on: "about", also: "your address|where is your office|which city|location", a: "We're based in Ardabil, and we come to you for meetings." },
    { q: "How do we arrange a meeting?", also: "book a meeting|meeting request|i want a demo|appointment", a: "Just fill in the meeting request form on this site and we'll call you to agree a time." },
    { q: "How much does it cost?", chip: 1, ask: 1, also: "price|cost|pricing|monthly price|how much|setup cost", a: "The cost depends on how many students you have and which features you need. Once we know your institute, we'll give you an exact price." },
  ],
  ar: [
    { q: "ما هو {brand}؟", chip: 1, on: "about", also: "من أنتم|ماذا تفعلون|عن الفريق|عرّفوا بأنفسكم|ما هو عملكم", a: "{brand} فريق في أردبيل يبني مساعداً ذكياً للمراكز التعليمية، من روبوت المحادثة والمخطط الدراسي إلى تقارير الأهل." },
    { q: "من مؤسس {brand}؟", on: "about", also: "من المؤسس|من المدير|من صاحب الشركة|المؤسسة", a: "{founder} هي مؤسِّسة {brand} وتعمل مع الفريق." },
    { q: "مع من تعملون؟", on: "about", also: "من هم عملاؤكم|هل تعملون مع المدارس|معاهد اللغات|قاعات المطالعة", a: "نتعاون مع معاهد الامتحانات والموهوبين، وقاعات المطالعة والسكن، والمدارس الخاصة، ومعاهد اللغات." },
    { q: "ما خدماتكم؟", chip: 1, also: "الخدمات|المزايا|ماذا تقدمون|ما هو منتجكم", a: "تشمل خدماتنا روبوت محادثة تعليمياً، ومخططاً دراسياً، وتقريراً مسائياً للأهل، وتذكيراً بالأقساط والغياب، ولوحة إدارة. نجهّزها بما يناسب احتياج مركزكم." },
    { q: "كيف يعمل الروبوت؟", also: "روبوت المحادثة|كيف يجيب الروبوت|هل يعمل ليلاً", a: "يعمل الروبوت على مذكرات أساتذتكم، ويمكن للطالب أن يسأل في أي ساعة." },
    { q: "ماذا لو لم يعرف الروبوت الجواب؟", on: "home", also: "هل يخطئ الروبوت|جواب خاطئ|ما مدى دقته", a: "لا يوجد ذكاء اصطناعي بلا أخطاء. يجيب الروبوت من مذكراتكم ويعرض المصدر ويحوّل السؤال غير المؤكد إلى المشرف." },
    { q: "ماذا يفعل المخطط؟", also: "المخطط الدراسي|خطة أسبوعية", a: "يدير خطة الطالب الأسبوعية. تنتقل الأعمال المتأخرة إلى اليوم التالي بزر واحد، ويرى المرشد صورة الأسبوع الحقيقية." },
    { q: "كيف يبقى الأهل على اطلاع؟", also: "تقرير الأهل|رسالة للأهل|التقرير المسائي", a: "يُعدّ تقرير كل يوم تلقائياً ويُرسل إلى الأهل برسالة نصية." },
    { q: "ماذا في لوحة المدير؟", also: "لوحة الإدارة|تذكير الأقساط|الغياب|عدة فروع", a: "يرى المدير كل الفروع في لوحة واحدة وتُرسل تذكيرات الأقساط في وقتها. ولا يصل كل موظف إلا إلى قسمه." },
    { q: "من يرى معلومات الطلاب؟", on: "home", also: "أمان المعلومات|خصوصية الطلاب", a: "مساحة كل معهد منفصلة، وكل موظف يرى قسمه فقط." },
    { q: "هل علينا تغيير موقعنا؟", on: "home", also: "لدينا موقع|هل يعمل مع موقعنا", a: "لا. يعمل الروبوت والمخطط إلى جانب موقعكم الحالي أيضاً." },
    { q: "كيف نبدأ؟", chip: 1, on: "about", also: "خطوات العمل|كيف نتعاون|طريقة التشغيل", a: "نبدأ بلقاء نتعرف فيه على مركزكم واحتياجاته. ثم نضبط المذكرات والرسائل وندرّب زملاءكم على المنصة." },
    { q: "هل تقدمون الدعم بعد البدء؟", also: "الدعم|تدريب الموظفين", a: "نعم، يبقى فريقنا إلى جانبكم وإلى جانب زملائكم بعد التشغيل أيضاً." },
    { q: "أين أنتم؟", on: "about", also: "عنوانكم|أين مكتبكم|في أي مدينة", a: "نحن في أردبيل ونأتي إلى مركزكم للاجتماع." },
    { q: "كيف نحدد موعداً؟", also: "طلب جلسة|موعد|أريد عرضاً", a: "يكفي أن تملؤوا نموذج طلب الجلسة في هذا الموقع لنتصل بكم ونتفق على الموعد." },
    { q: "كم التكلفة؟", chip: 1, ask: 1, also: "السعر|التكلفة|كم السعر|التكلفة الشهرية|بكم", a: "تعتمد التكلفة على عدد الطلاب والمزايا التي تحتاجونها. بعد التعرف على مركزكم نعلن لكم المبلغ الدقيق." },
  ],
};


export const BRAND = "ARTAAI";
export const FOUNDER = {
  fa: "سحر عزیززاده",
  az: "Səhər Əzizzadə",
  en: "Sahar Azizzadeh",
  ar: "سحر عزيززاده",
};

export function fillVars(text, lang) {
  const f = FOUNDER[lang] || FOUNDER.fa;
  return String(text || "").replaceAll("{brand}", BRAND).replaceAll("{founder}", f);
}

export function getFacts(lang) {
  const list = RAW_KNOWLEDGE[lang] || RAW_KNOWLEDGE.fa;
  return list.map((item) => ({
    ...item,
    q: fillVars(item.q, lang),
    a: fillVars(item.a, lang),
  }));
}
