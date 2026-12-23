// ============================================================================
// seed-demo.js — بيانات تجريبية كاملة تخلّي الموقع شكله شغّال فعلًا
// ----------------------------------------------------------------------------
// عيادات + دكاترة (كل دكتور بنفس تخصص عيادته) + مرضى + حجوزات
// (ماضية وحاضرة وجاية) + تقييمات بكلام حقيقي + تذكيرات + طلبات ودعوات
// + صيدلية ومعمل مرتبطين ببعض العيادات + رسائل تواصل + نصائح صحية.
//
// كل الحسابات إيميلاتها @demo.test وباسورد واحد: Demo12345
//
//   npm run seed              ← يضيف البيانات (بيتخطى اللي موجود، فممكن تشغله أكتر من مرة)
//   npm run seed:reset        ← يمسح حسابات @demo.test الأول وبعدين يزرع من جديد
//   npm run seed -- --clean   ← يمسح حسابات @demo.test بس
//
// وكمان السيرفر بيشغّله لوحده أول مرة لو قاعدة البيانات فاضية (utils/auto-seed.js)،
// فمش لازم تعملي أي خطوة يدوية عشان تشوفي الموقع مليان.
// ============================================================================
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const User = require('../models/User');
const JoinRequest = require('../models/JoinRequest');
const Invitation = require('../models/Invitation');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const ContactMessage = require('../models/ContactMessage');
const Tip = require('../models/Tip');
const { syncBookingReminders } = require('../utils/reminders');
const { ensureSeed } = require('../utils/specialties');

const PASSWORD = 'Demo12345';
const DOMAIN = '@demo.test';
const IMG_DIR = path.join(__dirname, '..', 'uploads', 'seed');
const TARGET_BOOKINGS = 86; // نفس رقم البيانات اللي في العرض

// ── صور البيانات التجريبية: SVG محلي (مفيش اعتماد على أي رابط خارجي) ────────
// صور البيانات التجريبية بتاخد تدرّج من عيلة ألوان الموقع (تيل/نعناعي) بدل
// الألوان العشوائية، عشان الكروت تبقى هادية ومتجانسة. التنويع بين الجهات
// بسيط (درجة أغمق/أفتح) عشان الشكل يفضل واحد.
const BRAND_GRADIENTS = [
    ['#0b6f68', '#3aa79a'],
    ['#12626f', '#4a9fb0'],
    ['#0a5b62', '#2f8b8a'],
    ['#157a6e', '#5cb9a8'],
];

function brandGradient(file) {
    let hash = 0;
    for (let i = 0; i < String(file).length; i++) hash = (hash * 31 + String(file).charCodeAt(i)) % 9973;
    return BRAND_GRADIENTS[hash % BRAND_GRADIENTS.length];
}

function writeImage(file, from, to, icon) {
    [from, to] = brandGradient(file);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/>
  </linearGradient></defs>
  <rect width="800" height="600" fill="url(#g)"/>
  <circle cx="680" cy="110" r="150" fill="#ffffff" opacity="0.10"/>
  <circle cx="120" cy="520" r="190" fill="#ffffff" opacity="0.08"/>
  <g fill="#ffffff" opacity="0.92" transform="translate(400 250)">
    <circle r="72" fill="#ffffff" opacity="0.16"/>
    <g transform="translate(-30 -30) scale(2.5)" stroke="#ffffff" stroke-width="3" fill="none" stroke-linecap="round">
      ${icon}
    </g>
  </g>
  <text x="400" y="470" text-anchor="middle" font-family="Segoe UI, Tahoma, sans-serif" font-size="26" font-weight="600" fill="#ffffff" opacity="0.9">Care Way</text>
</svg>`;
    fs.mkdirSync(IMG_DIR, { recursive: true });
    fs.writeFileSync(path.join(IMG_DIR, file), svg, 'utf8');
    return `/uploads/seed/${file}`;
}

const ICONS = {
    clinic: '<path d="M12 3v18M3 12h18"/>',
    doctor: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.5 3.6-7 8-7s8 2.5 8 7"/>'
};

// ── العيادات: [اسم, تخصص, عنوان, تليفون, اسم أول, اسم أخير] ──────────────────
// التخصص ملك العيادة. أكتر من عيادة ممكن يكونوا في نفس التخصص (زي الأطفال هنا:
// عيادة النور وعيادة البسمة) وكل واحدة باسمها وملفها المستقل.
const clinics = [
    ['عيادة النور للأطفال', 'Pediatrics', '12 شارع التحرير، الدقي، الجيزة', '01011110001', 'أحمد', 'النور'],
    ['عيادة البسمة للأطفال', 'Pediatrics', '3 شارع عباس العقاد، مدينة نصر، القاهرة', '01011110002', 'هدى', 'البسمة'],
    ['عيادة الشفاء للباطنة', 'Internal Medicine', '5 شارع مصطفى النحاس، مدينة نصر، القاهرة', '01011110003', 'هالة', 'الشفاء'],
    ['عيادة النيل للباطنة والسكر', 'Internal Medicine', '6 كورنيش النيل، المنصورة', '01011110004', 'سمير', 'النيل'],
    ['عيادة الأمل للنساء والتوليد', 'Gynecology', '30 شارع الجمهورية، المنصورة', '01011110005', 'منال', 'الأمل'],
    ['عيادة الياسمين للنساء', 'Gynecology', '14 شارع النبي دانيال، الإسكندرية', '01011110006', 'نادية', 'الياسمين'],
    ['عيادة السلامة للقلب', 'Cardiology', '9 شارع سوريا، المهندسين، الجيزة', '01011110007', 'طارق', 'السلامة'],
    ['عيادة الابتسامة للأسنان', 'Dentistry', '21 شارع الجيش، طنطا', '01011110008', 'شريف', 'الابتسامة'],
    ['عيادة الرحمة للجلدية', 'Dermatology', '8 شارع الجيزة، المهندسين، الجيزة', '01011110009', 'إيمان', 'الرحمة'],
    ['عيادة الأمان للجلدية', 'Dermatology', '40 شارع الجمهورية، طنطا', '01011110010', 'منى', 'الأمان'],
    ['عيادة المدينة للطب العام', 'General Medicine', '17 شارع التحرير، الدقي، الجيزة', '01011110011', 'ماجد', 'المدينة'],
    ['عيادة الشروق للسكري', 'Diabetes', '22 شارع سعد زغلول، المنصورة', '01011110012', 'رامي', 'الشروق']
];

// ── الدكاترة: [اسم أول, أخير, رقم العيادة, خبرة, مسمى, سعر الكشف, نبذة] ───────
// مفيش تخصص هنا: الدكتور بياخد تخصص عيادته.
const doctors = [
    ['كريم', 'عبد الله', 0, 12, 'استشاري طب الأطفال', 300, 'استشاري طب الأطفال وحديثي الولادة، متابعة النمو والتطعيمات، وخبرة ١٢ سنة في العيادات والمستشفيات.'],
    ['مي', 'حسن', 0, 8, 'أخصائي طب الأطفال', 250, 'أخصائي طب الأطفال، مهتمة بحساسية الأطفال والتغذية ومتابعة الحالات المزمنة.'],
    ['لمياء', 'صابر', 1, 4, 'طبيب أطفال', 180, 'كشف أطفال وتطعيمات ومتابعة النمو.'],
    ['دينا', 'فاروق', 2, 15, 'استشاري باطنة', 350, 'استشاري الباطنة والجهاز الهضمي، متابعة حالات القولون والكبد.'],
    ['عمر', 'فؤاد', 3, 11, 'أخصائي باطنة', 280, 'باطنة عامة، متابعة السكر والضغط والكوليسترول.'],
    ['رانيا', 'عادل', 4, 14, 'استشاري نساء وتوليد', 350, 'استشاري النساء والتوليد، متابعة الحمل والحالات النسائية.'],
    ['هبة', 'مصطفى', 4, 7, 'أخصائي نساء وتوليد', 250, 'أخصائي نساء وتوليد، متابعة الحمل الأول وسونار.'],
    ['نورهان', 'فهمي', 5, 9, 'أخصائي نساء', 260, 'متابعة الحمل والمناعة والحالات النسائية.'],
    ['نهى', 'إبراهيم', 6, 18, 'استشاري قلب وأوعية', 400, 'استشاري القلب والأوعية الدموية، رسم قلب وإيكو ومتابعة ضغط الدم.'],
    ['أيمن', 'قاسم', 6, 9, 'أخصائي قلب', 320, 'متابعة ضغط الدم واضطرابات ضربات القلب.'],
    ['محمود', 'الشريف', 7, 9, 'أخصائي طب أسنان', 300, 'حشو وتركيب وتنظيف الأسنان، وعلاج جذور بدون ألم.'],
    ['حسام', 'الدين', 7, 14, 'استشاري أسنان', 380, 'تركيبات وتجميل الأسنان وزراعة.'],
    ['سارة', 'نبيل', 8, 6, 'أخصائي جلدية', 250, 'أمراض الجلد والشعر، حساسية الجلد وعلاج حب الشباب.'],
    ['ياسمين', 'قدري', 9, 5, 'أخصائي جلدية', 240, 'علاج تساقط الشعر والجلد الدهني.'],
    ['ياسر', 'منصور', 10, 5, 'أخصائي طب عام', 200, 'طب عام وأسرة، كشف شامل وتحاليل دورية ومتابعة الضغط.'],
    ['سلمى', 'راشد', 10, 3, 'طبيب عام', 170, 'كشف عام وتحاليل مبدئية وإحالات للتخصصات.'],
    ['طارق', 'سالم', 11, 10, 'استشاري سكر وغدد', 300, 'متابعة السكر من النوع الأول والتاني، وضبط العلاج والأنسولين.'],
    ['باسم', 'عطية', 11, 13, 'استشاري غدد صماء', 340, 'الغدد الصماء والسمنة ومتابعة السكر.']
];

// صيدلية ومعمل مرتبطين ببعض العيادات (اختياري: العيادة بتضيفهم من حسابها)
// [رقم العيادة, اسم الصيدلية, عنوانها, تليفونها, اسم المعمل, عنوانه, تليفونه]
const linkedPlaces = [
    [0, 'صيدلية النور', '14 شارع التحرير، الدقي، الجيزة', '0223456701', 'معمل الدقة للتحاليل', '8 شارع الجيزة، المهندسين، الجيزة', '0223456702'],
    [2, 'صيدلية الشفاء', '7 شارع مصطفى النحاس، مدينة نصر، القاهرة', '0223456703', 'معمل الحياة للتحاليل', '22 شارع سعد زغلول، المنصورة', '0223456704'],
    [4, 'صيدلية الأمل', '32 شارع الجمهورية، المنصورة', '0223456705', 'مركز الرؤية للأشعة', '17 شارع التحرير، الدقي، الجيزة', '0223456706'],
    [6, 'صيدلية السلامة', '11 شارع سوريا، المهندسين، الجيزة', '0223456707', '', '', ''],
    [7, 'صيدلية الابتسامة', '23 شارع الجيش، طنطا', '0223456708', 'مركز دلتا للأشعة والتشخيص', '40 شارع الجمهورية، طنطا', '0223456709'],
    [10, '', '', '', 'معمل الشروق للتحاليل', '3 شارع عباس العقاد، مدينة نصر، القاهرة', '0223456710'],
    [11, 'صيدلية الشروق', '24 شارع سعد زغلول، المنصورة', '0223456711', 'معمل المختبر للتحاليل', '14 شارع النبي دانيال، الإسكندرية', '0223456712']
];

const patients = [
    ['محمد', 'السيد'], ['فاطمة', 'علي'], ['عمر', 'حسين'], ['سلمى', 'خالد'],
    ['يوسف', 'رمضان'], ['نورا', 'سعيد'], ['حسام', 'الدين'], ['آية', 'محمود'],
    ['مصطفى', 'كمال'], ['ريم', 'عصام'], ['إسلام', 'جمال'], ['هدى', 'شريف'],
    ['كريم', 'نبيل'], ['مروة', 'فتحي'], ['زياد', 'ماهر'], ['أمنية', 'صلاح'],
    ['طه', 'عبد الرحمن'], ['ملك', 'سامي'], ['أدهم', 'فاروق'], ['جنى', 'مراد'],
    ['سيف', 'العلوي'], ['دعاء', 'منير'], ['أنس', 'حمدي'], ['روان', 'ياسر']
];

const schedules = [
    { sunday: ['10:00', '10:30', '11:00', '11:30'], tuesday: ['14:00', '14:30', '15:00'], thursday: ['11:00', '11:30', '12:00'] },
    { monday: ['09:00', '09:30', '10:00', '10:30'], wednesday: ['13:00', '13:30', '14:00'], saturday: ['10:00', '10:30', '11:00'] },
    { sunday: ['16:00', '16:30', '17:00'], tuesday: ['10:00', '10:30', '11:00', '11:30'], friday: ['12:00', '12:30'] },
    { saturday: ['09:00', '09:30', '10:00'], monday: ['15:00', '15:30', '16:00', '16:30'], wednesday: ['10:00', '10:30'] }
];

const DAY_KEYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// أقرب تاريخ لاسم اليوم مع إزاحة بالأسابيع (سالبة = في الماضي)
function dateForWeekday(dayKey, weekOffset = 0) {
    const idx = DAY_KEYS.indexOf(String(dayKey || '').toLowerCase());
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    const delta = idx === -1 ? 0 : (idx - d.getDay() + 7) % 7;
    d.setDate(d.getDate() + delta + weekOffset * 7);
    return iso(d);
}

// رابط خرائط جوجل (إحداثيات ثابتة معقولة عشان اللينك يفتح على الخريطة فعلًا)
const MAP_POINTS = [
    [30.0381, 31.2118], [30.0607, 31.3405], [31.0409, 31.3785], [30.0588, 31.2001],
    [31.0439, 31.3796], [30.0571, 31.3300], [30.0385, 31.2095], [30.7893, 31.0013],
    [30.0626, 31.2497], [30.0459, 31.2243], [30.7885, 31.0007], [30.0375, 31.2130]
];
const mapsUrl = (i) => {
    const p = MAP_POINTS[i % MAP_POINTS.length];
    return `https://www.google.com/maps/search/?api=1&query=${p[0]},${p[1]}`;
};

// ── كلام التقييمات: طبيعي ومتنوع عشان الصفحات ما تبقاش متكررة ────────────────
const REVIEW_TEXTS = [
    'دكتور محترم جدًا وشرح الحالة بالتفصيل، والعيادة منظمة.',
    'الانتظار كان نص ساعة بس والدكتور سمع كل شكوتي.',
    'تعامل راقي مع الأطفال وبنتي ارتاحت له.',
    'زيارة كويسة، بس الميعاد اتأخر شوية.',
    'شرح كل حاجة بالتفصيل ورد على كل أسئلتي.',
    'المكان نظيف والاستقبال محترم، والدكتور مش مستعجل.',
    'متابعة ممتازة، وحسّيت بفرق بعد أسبوعين.',
    'دكتور شاطر بس الميعاد كان مزحوم.',
    'حجزت من الموقع والكود اشتغل على طول، تجربة سهلة.',
    'الدكتور كتب العلاج بالتفصيل وقالي أعمل إيه بالظبط.',
    'الكشف كان دقيق والتحاليل اللي طلبها كانت في محلها.',
    'تعامل هادي معايا أنا وولادي، ونصايحه مفيدة.',
    'الأسعار واضحة من الأول ومفيش أي مفاجآت.',
    'الميعاد اتأكد بكود QR وكل حاجة كانت مظبوطة.',
    'زيارة كويسة، والدكتور رد على استفساراتي بعدها.',
    'استقبال سريع والنتيجة طلعت في نفس اليوم.',
    'المكان نظيف والأسعار مناسبة.',
    'تجربة مريحة، هحجز تاني لو احتجت.',
    'الدكتور شرح الفرق بين العلاجات وساعدني أختار.',
    'المواعيد منتظمة والالتزام بالوقت كان كويس.'
];

const BOOKING_NOTES = [
    'كشف عام ومتابعة.',
    'عندي ألم متكرر من أسبوع.',
    'متابعة نتايج التحاليل.',
    'تطعيم ومتابعة نمو.',
    'حساسية موسمية وعايز استشارة.',
    'كشف دوري للضغط.',
    'ألم في الضرس الشمال.',
    'متابعة حمل أول.',
    'صداع متكرر وتنميل.',
    'متابعة سكر وضبط العلاج.'
];

const TIPS = [
    ['حافظ على رطوبة جسمك', 'Stay hydrated', 'اشرب من ٨ لـ ١٠ أكواب مياه في اليوم، وأكتر في الجو الحار أو بعد المجهود.', 'Drink 8 to 10 glasses of water a day, and more in hot weather or after exercise.', 'fa-glass-water', 'daily'],
    ['النوم الجيد', 'Sleep well', 'حاول تنام من ٧ لـ ٨ ساعات كل ليلة في نفس الميعاد، وابعد عن الشاشات قبل النوم بنص ساعة.', 'Aim for 7 to 8 hours of sleep every night at the same time, and avoid screens 30 minutes before bed.', 'fa-bed', 'daily'],
    ['حركة يومية', 'Daily movement', '٣٠ دقيقة مشي أو رياضة خفيفة في اليوم بتفرق في ضغط الدم والمزاج والوزن.', '30 minutes of walking or light exercise a day helps blood pressure, mood and weight.', 'fa-person-running', 'daily'],
    ['رعاية الأسنان', 'Dental care', 'نظّف أسنانك مرتين في اليوم بالفرشاة والمعجون، وروح لطبيب الأسنان كل ٦ شهور.', 'Brush your teeth twice a day and visit the dentist every 6 months.', 'fa-tooth', 'daily'],
    ['الفحوصات الدورية', 'Regular checkups', 'لو عندك سكر أو ضغط أو تاريخ مرضي في العيلة، اعمل فحص دوري كل ٦ شهور حتى لو حاسس إنك كويس.', 'With diabetes, blood pressure or family history, get a checkup every 6 months even if you feel fine.', 'fa-stethoscope', 'daily'],
    ['طبق متوازن', 'A balanced plate', 'خلي نص الطبق خضار، وربعه بروتين، وربعه نشويات، ودهون صحية زي زيت الزيتون والمكسرات.', 'Fill half your plate with vegetables, a quarter with protein, a quarter with carbs, plus healthy fats.', 'fa-leaf', 'nutrition'],
    ['قلّل السكر المضاف', 'Cut added sugar', 'المشروبات الغازية والعصاير المحلاة أكبر مصدر سكر مخفي. استبدلها بماية أو شاي من غير سكر.', 'Soft drinks and sweetened juices are the biggest hidden sugar source. Swap them for water or unsweetened tea.', 'fa-cup-water', 'nutrition'],
    ['بروتين في كل وجبة', 'Protein at every meal', 'البروتين بيحافظ على العضلات وبيقلل الجوع. بيض أو فول أو زبادي أو فراخ في كل وجبة.', 'Protein keeps muscle and reduces hunger: eggs, beans, yoghurt or chicken with every meal.', 'fa-drumstick-bite', 'nutrition'],
    ['خد نفس عميق', 'Take a breath', 'لو حسّيت بتوتر، وقف دقيقة وخد ٥ أنفاس عميقة. لو استمر أسبوعين، اتكلم مع حد تثق فيه أو دكتور.', 'Feeling tense? Stop and take 5 deep breaths. If it lasts two weeks, talk to someone you trust or a doctor.', 'fa-brain', 'mental'],
    ['ابعد عن التدخين', 'Avoid smoking', 'التدخين بيأثر على القلب والرئة والجلد. لو بتحاول تبطل، حدد يوم واطلب دعم من حد قريب منك.', 'Smoking affects heart, lungs and skin. If you are quitting, set a date and ask someone close for support.', 'fa-ban-smoking', 'mental'],
    ['غسيل الإيدين', 'Wash your hands', 'غسل الإيدين بالمياه والصابون ٢٠ ثانية بيقلل العدوى التنفسية والمعوية بشكل واضح.', 'Washing your hands with soap for 20 seconds clearly cuts respiratory and stomach infections.', 'fa-hands-bubbles', 'daily'],
    ['شمس الصبح', 'Morning sun', '١٠ لـ ١٥ دقيقة شمس في الصبح بتساعد على فيتامين د والنوم المنتظم.', '10 to 15 minutes of morning sun helps vitamin D and steadier sleep.', 'fa-sun', 'daily']
];

const CONTACT_MESSAGES = [
    ['منى', 'عبد الحميد', 'mona.demo@demo.test', 'عايزة أعرف لو ينفع أحجز لدكتورين في نفس اليوم من نفس الحساب؟', 'read'],
    ['أحمد', 'سمير', 'ahmed.demo@demo.test', 'حجزت عند دكتور ومعايا كود الحجز، الكود مش بيتقرأ عند الاستقبال. أعمل إيه؟', 'new'],
    ['سلمى', 'فؤاد', 'salma.demo@demo.test', 'هل في خدمة تذكير بالواتساب ولا الإشعارات جوه الموقع بس؟', 'new'],
    ['إبراهيم', 'الشامي', 'ibrahim.demo@demo.test', 'أنا صاحب عيادة وعايز أضيف صيدلية ومعمل على صفحة العيادة. إيه الخطوات؟', 'read'],
    ['نورهان', 'عادل', 'nourhan.demo@demo.test', 'التقييم اللي كتبته ظهر في صفحة الدكتور، شكرًا على الموقع.', 'read']
];

async function upsertUser(data) {
    const existing = await User.findOne({ email: data.email });
    if (existing) return existing;
    return User.create({ password: PASSWORD, ...data });
}

// ============================================================================
//  التزريع نفسه
// ============================================================================
async function seedDemo(options = {}) {
    const opts = Object.assign({ clean: false, quiet: false, connect: true }, options);
    const log = (...args) => { if (!opts.quiet) console.log(...args); };

    if (opts.connect && mongoose.connection.readyState !== 1) {
        const uri = process.env.MONGO_URI || process.env.MONGODB_URI || process.env.DB_URI || process.env.DATABASE_URL;
        if (!uri) throw new Error('مش لاقي رابط الداتا بيز في .env (MONGO_URI)');
        await mongoose.connect(uri);
    }

    // ── مسح الحسابات التجريبية بس ──────────────────────────────────────────
    if (opts.clean) {
        const ids = (await User.find({ email: new RegExp('@demo\\.test$', 'i'), isAdmin: { $ne: true } }).select('_id').lean()).map((u) => u._id);
        await JoinRequest.deleteMany({ $or: [{ applicant: { $in: ids } }, { clinic: { $in: ids } }] });
        await Invitation.deleteMany({ $or: [{ doctor: { $in: ids } }, { clinic: { $in: ids } }] });
        await Booking.deleteMany({ patient: { $in: ids } });
        await Review.deleteMany({ patient: { $in: ids } });
        await ContactMessage.deleteMany({ email: new RegExp('@demo\\.test$', 'i') });
        const r = await User.deleteMany({ _id: { $in: ids } });
        log(`اتمسح ${r.deletedCount} حساب تجريبي`);
        return { cleaned: r.deletedCount };
    }

    await ensureSeed(); // التخصصات الافتراضية

    // ── النصائح الصحية ────────────────────────────────────────────────────
    let tipsAdded = 0;
    for (let i = 0; i < TIPS.length; i++) {
        const [titleAr, titleEn, bodyAr, bodyEn, icon, category] = TIPS[i];
        if (await Tip.exists({ titleAr })) continue;
        await Tip.create({ titleAr, titleEn, bodyAr, bodyEn, icon, category, order: (i + 1) * 10 });
        tipsAdded += 1;
    }
    if (tipsAdded) log(`اتضاف ${tipsAdded} نصيحة صحية`);

    // ── العيادات ──────────────────────────────────────────────────────────
    const clinicDocs = [];
    for (let i = 0; i < clinics.length; i++) {
        const [name, spec, address, phone, first, last] = clinics[i];
        const image = writeImage(`provider-${i + 1}.svg`, null, null, ICONS.clinic);
        clinicDocs.push(await upsertUser({
            role: 'clinic',
            firstName: first,
            lastName: last,
            email: 'clinic' + pad(i + 1) + DOMAIN,
            phone,
            clinicName: name,
            specialization: spec,
            address,
            mapsUrl: mapsUrl(i),
            image,
            rating: 0,
            reviewCount: 0
        }));
    }

    // ── صيدلية ومعمل لبعض العيادات ────────────────────────────────────────
    for (const [ci, phName, phAddress, phPhone, labName, labAddress, labPhone] of linkedPlaces) {
        const clinic = clinicDocs[ci];
        if (!clinic) continue;
        await User.updateOne({ _id: clinic._id }, {
            $set: {
                pharmacyName: phName,
                pharmacyAddress: phAddress,
                pharmacyPhone: phPhone,
                pharmacyMapsUrl: phName ? mapsUrl(ci) : '',
                labName,
                labAddress,
                labPhone,
                labMapsUrl: labName ? mapsUrl(ci + 1) : ''
            }
        });
    }

    // ── الدكاترة: كل دكتور بياخد تخصص عيادته ──────────────────────────────
    const doctorDocs = [];
    for (let i = 0; i < doctors.length; i++) {
        const [first, last, ci, exp, title, fee, bio] = doctors[i];
        const clinic = clinicDocs[ci];
        if (!clinic) continue;
        doctorDocs.push(await upsertUser({
            role: 'doctor',
            firstName: first,
            lastName: last,
            email: 'doctor' + pad(i + 1) + DOMAIN,
            phone: '0102222' + pad(i + 1) + '00',
            clinic: clinic._id,
            specialization: clinic.specialization,
            experience: exp,
            consultationFee: fee,
            licenseNumber: 'EG-' + (10000 + i * 37),
            availabilityHours: title,
            bio,
            image: writeImage(`doctor-${i + 1}.svg`, null, null, ICONS.doctor),
            mapsUrl: i % 3 === 0 ? mapsUrl(ci) : '',
            schedule: schedules[i % schedules.length]
        }));
    }

    // ── المرضى ────────────────────────────────────────────────────────────
    const patientDocs = [];
    for (let i = 0; i < patients.length; i++) {
        patientDocs.push(await upsertUser({
            role: 'patient',
            firstName: patients[i][0],
            lastName: patients[i][1],
            email: 'patient' + pad(i + 1) + DOMAIN,
            phone: '0111333' + pad(i + 1) + '00'
        }));
    }

    // ── دعوة دكتور من عيادة تانية (قيد المراجعة) ──────────────────────────
    // دينا فاروق (باطنة) في عيادة الشفاء، وعيادة النيل عايزة تضمها لفريقها.
    if (doctorDocs[3] && clinicDocs[3]) {
        const exists = await Invitation.exists({ clinic: clinicDocs[3]._id, doctor: doctorDocs[3]._id, status: 'pending' });
        if (!exists) {
            await Invitation.create({
                clinic: clinicDocs[3]._id,
                doctor: doctorDocs[3]._id,
                message: 'عندنا عيادة باطنة وسكر وعايزين نضيفك للفريق.'
            });
        }
    }

    // ── حجوزات: ماضية (حضرت / ملغية) وحاضرة وجاية ──────────────────────────
    // كل حجز واخد مفتاح ميعاد فريد (دكتور|تاريخ|وقت) فمفيش تعارض مع فهرس الـ unique.
    const now = new Date();
    const usedSlots = new Set();
    const bookingDocs = [];
    let localId = 900000;

    async function makeBooking({ patient, clinic, doctor, date, time, amount, status, note }) {
        const slotKey = Booking.slotKeyFor({
            doctorRef: doctor ? doctor._id : undefined,
            clinicRef: clinic._id,
            appointmentDate: date,
            bookingTime: time
        });
        if (!slotKey || usedSlots.has(slotKey)) return null;
        usedSlots.add(slotKey);

        const appointmentAt = Booking.appointmentDateOf(date, time);
        const id = localId++;
        if (await Booking.exists({ patient: patient._id, localId: id })) return null;

        const booking = await Booking.create({
            code: Booking.generateCode(),
            patient: patient._id,
            localId: id,
            patientName: `${patient.firstName} ${patient.lastName}`,
            patientEmail: patient.email,
            patientPhone: patient.phone,
            doctorRef: doctor ? doctor._id : undefined,
            doctorName: doctor ? `${doctor.firstName} ${doctor.lastName}` : '',
            clinicRef: clinic._id,
            clinicName: clinic.clinicName,
            appointmentDate: date,
            bookingDay: date,
            bookingTime: time,
            appointmentAt,
            slotKey,
            notes: note || 'حجز تجريبي للعرض.',
            amountPaid: amount,
            status: status || 'Confirmed',
            checkedInAt: status === 'CheckedIn' ? appointmentAt : undefined,
            checkedInBy: status === 'CheckedIn' && doctor ? doctor._id : undefined
        });

        await syncBookingReminders(booking, now);
        bookingDocs.push(booking);
        return booking;
    }

    // دكاترة: ٤ حجوزات لكل دكتور (٢ ماضية + ٢ جاية) على مواعيد جدوله
    for (let i = 0; i < doctorDocs.length; i++) {
        const doctor = doctorDocs[i];
        const schedule = doctor.schedule || schedules[i % schedules.length];
        const days = Object.keys(schedule);
        const clinic = clinicDocs[doctors[i][2]];
        if (!clinic) continue;

        const plan = [-3, -1, 1, 2];
        for (let k = 0; k < plan.length; k++) {
            const dayKey = days[k % days.length];
            const times = schedule[dayKey] || [];
            const time = times[k % times.length];
            if (!time) continue;
            const date = dateForWeekday(dayKey, plan[k]);
            const at = Booking.appointmentDateOf(date, time);
            if (!at) continue;

            const past = at.getTime() < now.getTime();
            let status = 'Confirmed';
            if (past) status = (k === 3 && i % 4 === 0) ? 'Cancelled' : 'CheckedIn';

            const patient = patientDocs[(i * 3 + k) % patientDocs.length];
            await makeBooking({
                patient,
                clinic,
                doctor,
                date,
                time,
                amount: doctor.consultationFee || 250,
                status,
                note: BOOKING_NOTES[(i + k) % BOOKING_NOTES.length]
            });
        }
    }

    // نكمّل لرقم الحجوزات اللي في العرض (٨٦) بمواعيد في أسابيع جايه مختلفة
    const extraWeeks = [3, 4, 5];
    let extraRound = 0;
    while (bookingDocs.length < TARGET_BOOKINGS && extraRound < 20) {
        for (let i = 0; i < doctorDocs.length && bookingDocs.length < TARGET_BOOKINGS; i++) {
            const doctor = doctorDocs[i];
            const schedule = doctor.schedule || schedules[i % schedules.length];
            const days = Object.keys(schedule);
            const clinic = clinicDocs[doctors[i][2]];
            if (!clinic) continue;
            const dayKey = days[extraRound % days.length];
            const times = schedule[dayKey] || [];
            const time = times[(extraRound + i) % times.length];
            if (!time) continue;
            const date = dateForWeekday(dayKey, extraWeeks[extraRound % extraWeeks.length]);
            const at = Booking.appointmentDateOf(date, time);
            if (!at || at.getTime() < now.getTime()) continue;
            await makeBooking({
                patient: patientDocs[(i * 5 + extraRound) % patientDocs.length],
                clinic,
                doctor,
                date,
                time,
                amount: doctor.consultationFee || 250,
                status: 'Confirmed',
                note: BOOKING_NOTES[(i + extraRound) % BOOKING_NOTES.length]
            });
        }
        extraRound += 1;
    }

    // ── تقييمات: على الدكاترة والعيادات، وأغلبها من حجوزات حضرت فعلًا ─────────
    const reviewedDoctor = new Set();
    const reviewedProvider = new Set();
    let reviewCount = 0;

    for (let i = 0; i < bookingDocs.length; i++) {
        const b = bookingDocs[i];
        if (b.status !== 'CheckedIn') continue;
        if (i % 3 === 2) continue; // مش كل حجز بيتقيّم

        const patientId = String(b.patient);
        const doctorId = b.doctorRef ? String(b.doctorRef) : null;
        const key = doctorId ? `${patientId}|${doctorId}` : `${patientId}|${b.clinicRef}`;
        if (doctorId ? reviewedDoctor.has(key) : reviewedProvider.has(key)) continue;
        if (doctorId) reviewedDoctor.add(key); else reviewedProvider.add(key);

        const rating = [5, 5, 4, 5, 4, 3, 5, 4][i % 8];
        try {
            await Review.create({
                patient: b.patient,
                patientName: b.patientName,
                provider: b.clinicRef,
                doctor: b.doctorRef || null,
                rating,
                comment: REVIEW_TEXTS[i % REVIEW_TEXTS.length],
                bookingCode: b.code,
                verified: true
            });
            reviewCount += 1;
        } catch (e) { /* تقييم مكرر — بنكمل */ }
    }

    // كام تقييم إضافي على العيادات من غير حجز (لسه بيتحسب في المتوسط)
    for (let i = 0; i < clinicDocs.length; i++) {
        const clinic = clinicDocs[i];
        const patient = patientDocs[(i + 7) % patientDocs.length];
        const key = `${patient._id}|${clinic._id}`;
        if (reviewedProvider.has(key)) continue;
        if (i % 2) continue;
        reviewedProvider.add(key);
        try {
            await Review.create({
                patient: patient._id,
                patientName: `${patient.firstName} ${patient.lastName}`,
                provider: clinic._id,
                doctor: null,
                rating: [5, 4, 4, 5][i % 4],
                comment: REVIEW_TEXTS[(i + 5) % REVIEW_TEXTS.length],
                verified: false
            });
            reviewCount += 1;
        } catch (e) { /* مكرر */ }
    }
    if (reviewCount) log(`اتضاف ${reviewCount} تقييم`);

    // ── متوسط التقييم المخزّن في كل حساب ──────────────────────────────────
    for (const doc of [...doctorDocs, ...clinicDocs]) {
        const all = await Review.find({ $or: [{ doctor: doc._id }, { provider: doc._id }] }).select('rating').lean();
        const avg = all.length ? all.reduce((sum, r) => sum + Number(r.rating || 0), 0) / all.length : 0;
        await User.updateOne({ _id: doc._id }, { $set: { rating: Math.round(avg * 10) / 10, reviewCount: all.length } });
    }

    // ── رسائل صفحة التواصل ────────────────────────────────────────────────
    for (const [first, last, email, message, status] of CONTACT_MESSAGES) {
        if (await ContactMessage.exists({ email, message })) continue;
        await ContactMessage.create({ firstName: first, lastName: last, email, message, status });
    }

    const counts = {
        clinics: clinicDocs.length,
        doctors: doctorDocs.length,
        patients: patientDocs.length,
        bookings: bookingDocs.length,
        reviews: reviewCount
    };
    log(`تمام! ${counts.clinics} عيادة + ${counts.doctors} دكتور + ${counts.patients} مريض + ${counts.bookings} حجز + ${counts.reviews} تقييم`);
    log('الإيميلات: clinic01..12 / doctor01..18 / patient01..24 ' + DOMAIN + ' — الباسورد: ' + PASSWORD);

    return counts;
}

module.exports = { seedDemo, PASSWORD, DOMAIN };

// ── تشغيل من التيرمنال ────────────────────────────────────────────────────
if (require.main === module) {
    const argv = process.argv.slice(2);
    seedDemo({ clean: argv.includes('--clean'), connect: true })
        .then(async () => {
            if (mongoose.connection.readyState === 1) await mongoose.disconnect();
            process.exit(0);
        })
        .catch(async (e) => {
            console.error(e.message);
            if (mongoose.connection.readyState === 1) await mongoose.disconnect();
            process.exit(1);
        });
}
