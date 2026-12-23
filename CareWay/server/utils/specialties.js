const Specialty = require('../models/Specialty');

// التخصصات الأساسية + وصف قصير وأيقونة لكل واحد.
// الوصف بيتعرض في كارت التخصص في الصفحة الرئيسية، فمفيش نص مكتوب في الصفحة نفسها.
const DEFAULTS = [
    {
        en: 'Pediatrics',
        ar: 'طب الأطفال',
        descriptionAr: 'متابعة نمو الطفل والتطعيمات والأمراض الشائعة عند الأطفال.',
        descriptionEn: 'Child growth, vaccinations and common childhood illnesses.',
        icon: 'fa-baby'
    },
    {
        en: 'General Medicine',
        ar: 'الطب العام',
        descriptionAr: 'كشف عام وتشخيص أولي وتحويل للتخصص المناسب.',
        descriptionEn: 'General checkups, first diagnosis and referral to the right specialty.',
        icon: 'fa-user-doctor'
    },
    {
        en: 'Internal Medicine',
        ar: 'الطب الداخلي',
        descriptionAr: 'متابعة الأمراض الباطنية المزمنة والضغط والكوليسترول.',
        descriptionEn: 'Chronic internal conditions, blood pressure and cholesterol.',
        icon: 'fa-heart-pulse'
    },
    {
        en: 'Diabetes',
        ar: 'السكري',
        descriptionAr: 'متابعة سكر الدم والأنسولين والنظام الغذائي مع تحاليل دورية.',
        descriptionEn: 'Blood sugar, insulin and diet follow-up with regular tests.',
        icon: 'fa-droplet'
    },
    {
        en: 'Gynecology',
        ar: 'أمراض النساء',
        descriptionAr: 'متابعة الحمل وصحة المرأة والفحوصات الدورية.',
        descriptionEn: 'Pregnancy follow-up, women’s health and routine checks.',
        icon: 'fa-person-pregnant'
    },
    {
        en: 'Cardiology',
        ar: 'أمراض القلب',
        descriptionAr: 'فحص القلب ورسم القلب ومتابعة ضغط الدم.',
        descriptionEn: 'Heart examination, ECG and blood pressure follow-up.',
        icon: 'fa-heart'
    },
    {
        en: 'Dermatology',
        ar: 'الأمراض الجلدية',
        descriptionAr: 'علاج مشاكل الجلد والشعر والأمراض الجلدية المزمنة.',
        descriptionEn: 'Skin, hair and chronic skin conditions.',
        icon: 'fa-hand-dots'
    },
    {
        en: 'Dentistry',
        ar: 'طب الأسنان',
        descriptionAr: 'فحص وتنظيف الأسنان وعلاج التسوس والتركيبات.',
        descriptionEn: 'Dental checkups, cleaning, fillings and restorations.',
        icon: 'fa-tooth'
    }
];

// أول مرة بس: لو الجدول فاضي نزرع التخصصات الحالية عشان الداتا القديمة تفضل شغالة
let seeding = null;

function ensureSeed() {
    if (!seeding) {
        seeding = (async() => {
            if (await Specialty.countDocuments() === 0) {
                await Specialty.insertMany(DEFAULTS.map((d, i) => ({
                    value: d.en,
                    en: d.en,
                    ar: d.ar,
                    descriptionAr: d.descriptionAr,
                    descriptionEn: d.descriptionEn,
                    icon: d.icon,
                    order: i + 1
                })));
            } else {
                // التخصصات القديمة اللي اتزرعت قبل كده: نكمّل الوصف والأيقونة الناقصين
                for (let i = 0; i < DEFAULTS.length; i++) {
                    const d = DEFAULTS[i];
                    await Specialty.updateOne({
                        value: d.en,
                        $or: [{ descriptionAr: '' }, { descriptionAr: null }, { icon: null }]
                    }, {
                        $set: {
                            descriptionAr: d.descriptionAr,
                            descriptionEn: d.descriptionEn,
                            icon: d.icon,
                            order: i + 1
                        }
                    });
                }
            }
        })().catch((e) => { seeding = null; throw e; });
    }
    return seeding;
}

async function isValidSpecialty(value) {
    await ensureSeed();
    return !!(await Specialty.exists({ value, active: true }));
}

module.exports = { ensureSeed, isValidSpecialty, DEFAULTS };
