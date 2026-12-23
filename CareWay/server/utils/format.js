// أشكال الرد العامة للعيادات والدكاتره (بدون إيميل/باسورد).

const CLINIC_FIELDS = 'clinicName firstName lastName address phone image specialization mapsUrl rating reviewCount createdAt ' +
    'pharmacyName pharmacyAddress pharmacyPhone pharmacyMapsUrl labName labAddress labPhone labMapsUrl';
const DOCTOR_FIELDS = 'firstName lastName image specialization experience bio consultationFee schedule clinic mapsUrl rating reviewCount';

// الصور: المسار النسبي (/uploads/..) بيفضل زي ما هو والفرونت بيضيف عنوان السيرفر
const imgUrl = (src) => src || '';

const fullName = (u) => `${u.firstName || ''} ${u.lastName || ''}`.trim();

// الصيدلية / المعمل المرتبطين بالعيادة: بيرجعوا null لو العيادة ماضافتهمش،
// عشان الفرونت يعرف يخفي القسم خالص بدل ما يعرض بلوك فاضي.
function linkedPlace(doc, prefix) {
    if (!doc) return null;
    const name = doc[prefix + 'Name'] || '';
    const address = doc[prefix + 'Address'] || '';
    const phone = doc[prefix + 'Phone'] || '';
    const mapsUrl = doc[prefix + 'MapsUrl'] || '';
    if (!name && !address && !phone && !mapsUrl) return null;
    return { name, address, phone, mapsUrl };
}

function clinicPublic(c) {
    return {
        _id: c._id,
        name: c.clinicName || fullName(c) || 'عيادة',
        specialization: c.specialization || '',
        address: c.address || '',
        phone: c.phone || '',
        image: imgUrl(c.image),
        mapsUrl: c.mapsUrl || '',
        pharmacy: linkedPlace(c, 'pharmacy'),
        lab: linkedPlace(c, 'lab'),
        rating: Number(c.rating) || 0,
        reviewCount: Number(c.reviewCount) || 0
    };
}

// تخصص الدكتور = تخصص العيادة اللي هو فيها (الدكتور مش بيملك تخصص لوحده)
function doctorSpecialization(d) {
    if (d.clinic && d.clinic._id) return d.clinic.specialization || '';
    return d.specialization || '';
}

function doctorPublic(d) {
    const clinic = d.clinic && d.clinic._id ? d.clinic : null; // لو اتعمل populate
    return {
        _id: d._id,
        name: fullName(d),
        image: imgUrl(d.image),
        specialization: doctorSpecialization(d),
        experienceYears: d.experience || 1,
        bio: d.bio || '',
        consultationFee: d.consultationFee || 0,
        schedule: d.schedule || {},
        mapsUrl: d.mapsUrl || '',
        rating: Number(d.rating) || 0,
        reviewCount: Number(d.reviewCount) || 0,
        clinicId: clinic ? clinic._id : d.clinic,
        clinicName: clinic ? (clinic.clinicName || '') : '',
        clinicAddress: clinic ? (clinic.address || '') : '',
        clinicMapsUrl: clinic ? (clinic.mapsUrl || '') : ''
    };
}

// تقييم العيادة: تقييمها هي لو عندها تقييمات، وإلا متوسط تقييمات أطبائها
function clinicRating(clinic, doctors) {
    if ((clinic.reviewCount || 0) > 0) return { rating: Number(clinic.rating) || 0, reviewCount: clinic.reviewCount };
    const rated = (doctors || []).filter((d) => Number(d.rating) > 0);
    if (!rated.length) return { rating: 0, reviewCount: 0 };
    const avg = rated.reduce((s, d) => s + Number(d.rating), 0) / rated.length;
    return { rating: Math.round(avg * 10) / 10, reviewCount: rated.reduce((s, d) => s + (d.reviewCount || 0), 0) };
}

module.exports = { imgUrl, clinicPublic, doctorPublic, doctorSpecialization, clinicRating, linkedPlace, CLINIC_FIELDS, DOCTOR_FIELDS };
