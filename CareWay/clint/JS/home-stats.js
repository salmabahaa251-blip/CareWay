// أرقام الصفحة الرئيسية: بتتجاب من السيرفر (/api/public/stats) بدل الأرقام الثابتة القديمة.
(function() {
    var API = window.DCApi.base();
    var tries = 0;

    function setNum(id, value) {
        var el = document.getElementById(id);
        if (!el) return;
        el.textContent = window.CWI18n ? CWI18n.num(value || 0) : Number(value || 0).toLocaleString('ar-EG');
    }

    async function load() {
        var ids = ['statDoctors', 'statProviders', 'statPatients'];
        if (!ids.every(function(id) { return document.getElementById(id); })) return false;
        try {
            var res = await fetch(API + '/public/stats');
            if (!res.ok) throw new Error('bad status');
            var d = await res.json();
            setNum('statDoctors', d.doctors);
            setNum('statProviders', d.clinics);
            setNum('statPatients', d.patients);
        } catch (e) {
            // سايبين الأصفار لو السيرفر مش شغال
        }
        return true;
    }

    // تغيير اللغة: نعيد رسم اللي جاي من السيرفر
    if (window.CWI18n && CWI18n.onLangChange) {
        CWI18n.onLangChange(function() { void load(); });
    }

    (function wait() {
        if (load()) return;
        if (++tries < 100) setTimeout(wait, 50);
    })();
})();
