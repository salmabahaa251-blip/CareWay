// ============================================================
// admin-i18n.js — لوحة الأدمن
// اللوحة دي مبنية قبل ما نعمل قاعدة data-en/data-ar، ونصوصها عربي
// جوه JSX وفي نفس الوقت جوه HTML بيتولد من JS/admin.js.
// عشان كده بدل ما نلف 130 نص بأساليب مختلفة، بنستخدم قاموس واحد
// بيطابق النص الظاهر ويبدّله، وبيشتغل في الاتجاهين (عربي/إنجليزي).
// مقتصر على صفحة الأدمن بس.
// ============================================================
(function() {
    var DICT = {
        'لوحة الأدمن': 'Admin dashboard',
        'نظرة عامة': 'Overview',
        'الحسابات': 'Accounts',
        'طلبات الانضمام': 'Join requests',
        'التخصصات': 'Specialties',
        'الحجوزات': 'Bookings',
        'الرسائل': 'Messages',
        'سجل العمليات': 'Activity log',

        'الكل': 'All',
        'المرضى': 'Patients',
        'الأطباء': 'Doctors',
        'العيادات': 'Clinics',
        'الأدمن': 'Admins',
        'الموقوفين': 'Suspended',

        'الاسم': 'Name',
        'النوع': 'Type',
        'البريد': 'Email',
        'الهاتف': 'Phone',
        'التخصص / العيادة': 'Specialty / Clinic',
        'الحالة': 'Status',
        'التسجيل': 'Joined',
        'الكود': 'Code',
        'المريض': 'Patient',
        'الدكتور': 'Doctor',
        'العيادة': 'Clinic',
        'الموعد': 'Appointment',
        'المبلغ': 'Amount',
        'الوقت': 'Time',
        'الرسالة': 'Message',
        'العملية': 'Action',
        'على': 'Target',
        'تفاصيل': 'Details',

        'إجمالي الحسابات': 'Total accounts',
        'حسابات موقوفة': 'Suspended accounts',
        'طلبات انضمام معلّقة': 'Pending join requests',
        'إجمالي الحجوزات': 'Total bookings',

        'قيد المراجعة': 'Pending',
        'المقبولة': 'Approved',
        'المرفوضة': 'Rejected',
        'كل الحالات': 'All statuses',
        'مؤكد': 'Confirmed',
        'تم الحضور': 'Checked in',
        'ملغي': 'Cancelled',
        'كل الرسائل': 'All messages',
        'جديدة': 'New',
        'مقروءة': 'Read',

        'إضافة تخصص جديد': 'Add a specialty',
        'إضافة': 'Add',
        'بالعربي': 'Arabic',
        'عيادات': 'Clinics',
        'أطباء': 'Doctors',

        'تفاصيل الحساب': 'Account details',
        'البيانات': 'Details',
        'المرضى والحجوزات': 'Patients and bookings',
        'الاسم الأول': 'First name',
        'الاسم الأخير': 'Last name',
        'البريد الإلكتروني': 'Email',
        'اسم العيادة': 'Clinic name',
        'العنوان': 'Address',
        'التخصص': 'Specialty',
        'سعر الكشف': 'Consultation fee',
        'سنوات الخبرة': 'Years of experience',
        'رقم الترخيص': 'License number',
        'نبذة': 'About',
        'عدد الحجوزات': 'Bookings',
        'آخر حجز': 'Last booking',

        'حفظ التعديلات': 'Save changes',
        'الدخول بحسابه': 'Sign in as user',
        'حذف الحساب': 'Delete account',
        'إيقاف الحساب': 'Suspend account',
        'تفعيل الحساب': 'Activate account',
        'إعادة تعيين كلمة المرور': 'Reset password',
        'تعديل الاسم': 'Rename',
        'تعطيل': 'Disable',
        'تفعيل': 'Enable',
        'حذف': 'Delete',
        'إلغاء': 'Cancel',
        'قبول': 'Accept',
        'رفض': 'Reject',
        'تعليم كمقروءة': 'Mark as read',

        'نشط': 'Active',
        'موقوف': 'Suspended',
        'مفعّل': 'Enabled',
        'معطّل': 'Disabled',
        'مقبول': 'Approved',
        'مرفوض': 'Rejected',
        'مريض': 'Patient',
        'دكتور': 'Doctor',
        'عيادة': 'Clinic',
        'أدمن': 'Admin',

        'جاري التحقق من الصلاحيات...': 'Checking your permissions...',
        'جاري التحميل...': 'Loading...',
        'لا توجد نتائج': 'No results',
        'لا توجد حجوزات': 'No bookings',
        'لا توجد رسائل': 'No messages',
        'لا توجد عمليات بعد': 'No activity yet',
        'لا توجد تخصصات': 'No specialties',
        'لا يوجد أطباء': 'No doctors',
        'لا يوجد مرضى': 'No patients',
        'لا توجد طلبات.': 'No requests.',
        'لا توجد شهادات': 'No certificates'
    };

    var PLACEHOLDERS = {
        'بحث بالاسم أو البريد أو الهاتف...': 'Search by name, email or phone...',
        'كود الحجز / مريض / دكتور / عيادة...': 'Booking code / patient / doctor / clinic...',
        'الاسم بالعربي (مثال: طب العيون)': 'Arabic name (e.g. Eye care)',
        'سبب الرفض (اختياري):': 'Reason for rejection (optional):'
    };

    function isEn() {
        return document.documentElement.lang === 'en';
    }

    // النص الأصلي لكل عقدة، عشان نقدر نرجّعه عربي تاني
    var mem = new WeakMap();
    var applying = false;

    function translateTextNode(node) {
        var raw = node.nodeValue;
        var key = raw.trim();
        if (!key) return;
        var parent = node.parentElement;
        if (!parent) return;
        if (parent.closest('[data-en][data-ar]')) return;   // دي theme.js مسؤول عنها
        if (parent.closest('script, style, textarea')) return;

        var rec = mem.get(node);
        if (!rec) {
            if (!Object.prototype.hasOwnProperty.call(DICT, key)) return;
            rec = {
                ar: key,
                en: DICT[key],
                lead: raw.slice(0, raw.indexOf(key)),
                trail: raw.slice(raw.indexOf(key) + key.length)
            };
            mem.set(node, rec);
        }
        var want = isEn() ? rec.en : rec.ar;
        if (raw.trim() !== want) node.nodeValue = rec.lead + want + rec.trail;
    }

    function translatePlaceholders(root) {
        var list = root.querySelectorAll('input[placeholder], textarea[placeholder]');
        for (var i = 0; i < list.length; i++) {
            var el = list[i];
            var rec = mem.get(el);
            if (!rec) {
                var cur = el.getAttribute('placeholder');
                if (!cur) continue;
                var key = cur.trim();
                if (!Object.prototype.hasOwnProperty.call(PLACEHOLDERS, key)) continue;
                rec = { ar: key, en: PLACEHOLDERS[key] };
                mem.set(el, rec);
            }
            el.setAttribute('placeholder', isEn() ? rec.en : rec.ar);
        }
    }

    function apply() {
        if (applying) return;
        applying = true;
        try {
            var root = document.getElementById('root') || document.body;
            var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
            var node;
            var batch = [];
            while ((node = walker.nextNode())) batch.push(node);
            for (var i = 0; i < batch.length; i++) translateTextNode(batch[i]);
            translatePlaceholders(root);
        } finally {
            applying = false;
        }
    }

    // المحتوى بيتغيّر مع كل تاب وكل بحث، فبنراقب التغيير ونطبّق بهدوء
    var timer = null;
    function schedule() {
        if (applying) return;
        if (timer) clearTimeout(timer);
        timer = setTimeout(function() { timer = null; apply(); }, 60);
    }

    function start() {
        apply();
        var root = document.getElementById('root') || document.body;
        if (window.MutationObserver) {
            new MutationObserver(schedule).observe(root, { childList: true, subtree: true, characterData: true });
        }
        if (window.CWI18n && CWI18n.onLangChange) CWI18n.onLangChange(function() { setTimeout(apply, 30); });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
