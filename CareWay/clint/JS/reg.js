// صفحة التسجيل: مريض / عيادة / دكتور.
// الدكتور بيسجّل حسابه ويختار العيادة ويرفع شهاداته، وبعدها يستنى موافقة العيادة.
(function() {
    // عنوان السيرفر من DCApi زي باقي الصفحات (يشتغل من الموبايل أو أي بورت)
    var API = window.DCApi.origin();
    var $ = function(id) { return document.getElementById(id); };

    // بيسجّل دخول بنفس بيانات التسجيل ويحفظ الجلسة (localStorage). لو فشل نرجع لصفحة الدخول.
    // السيرفر بيطلب role في /api/auth/login، وحساب الدكتور لسه patient لحد موافقة العيادة.
    async function autoLogin(email, password, role) {
        try {
            var res = await fetch(API + '/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ role: role, email: email, password: password })
            });
            var json = await res.json();
            var user = json.user || json.data;
            if (!res.ok || !json.token || !user) return false;
            ['token', 'user'].forEach(function(k) { sessionStorage.removeItem(k); });
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            localStorage.setItem('token', json.token);
            localStorage.setItem('user', JSON.stringify(user));
            return true;
        } catch (e) {
            return false;
        }
    }

    // كروت نوع الحساب: بتظبط القايمة المخفية اللي الفاليديشن بيقرا منها
    function setupRoleCards(typeSelect) {
        var cards = document.querySelectorAll('[data-role-card]');
        if (!cards.length) return;

        function sync(value) {
            Array.prototype.forEach.call(cards, function(card) {
                var on = card.getAttribute('data-role-card') === value;
                card.classList.toggle('is-active', on);
                var input = card.querySelector('input');
                if (input) input.checked = on;
            });
        }

        Array.prototype.forEach.call(cards, function(card) {
            var input = card.querySelector('input');
            if (!input) return;
            input.addEventListener('change', function() {
                typeSelect.value = input.value;
                sync(input.value);
                typeSelect.dispatchEvent(new Event('change', { bubbles: true }));
            });
        });

        sync(typeSelect.value);
        // لو reg.js غيّرت القايمة لوحدها (رابط ?type=doctor) الكروت تتظبط معاها
        typeSelect.addEventListener('change', function() { sync(typeSelect.value); });
    }

    function start() {
        var typeSelect = $('userTypeSelect');
        var form = $('registerForm');
        var btn = $('registerBtn');
        var groups = { patient: $('patientFields'), clinic: $('clinicFields'), doctor: $('doctorFields') };
        var clinicsLoaded = false;

        // نص بلغتين (نفس منطق باقي الموقع)
        function t(ar, en) {
            try { return localStorage.getItem('lang') === 'en' ? en : ar; } catch (e) { return ar; }
        }
        function toast(type, ar, en) {
            if (window.CWAlert) return CWAlert.toast(type, t(ar, en));
            alert(t(ar, en));
        }

        function toggleFields() {
            Object.keys(groups).forEach(function(k) {
                if (groups[k]) groups[k].classList.toggle('d-none', typeSelect.value !== k);
            });
            if (typeSelect.value === 'doctor') loadClinics();
        }
        typeSelect.addEventListener('change', function() {
            $('userTypeError').classList.add('d-none');
            Array.prototype.forEach.call(document.querySelectorAll('[data-role-card].is-invalid'), function(card) {
                card.classList.remove('is-invalid');
            });
            toggleFields();
        });

        // ── قايمة العيادات (للدكتور) ───────────────────────────────
        var clinicsById = {};

        // التخصص مش بيتكتب: بيتعرض من العيادة اللي اختارها الدكتور
        function syncDoctorSpecialty() {
            var sel = $('doctorClinic');
            var field = $('doctorSpecialization');
            if (!sel || !field) return;
            var clinic = clinicsById[sel.value];
            var value = clinic ? (clinic.specialization || '') : '';
            field.value = value ? (window.CWI18n ? CWI18n.spec(value) : value) : '';
            field.dataset.value = value;
        }

        async function loadClinics() {
            if (clinicsLoaded) return;
            var sel = $('doctorClinic');
            try {
                var res = await fetch(API + '/api/clinics');
                var json = await res.json();
                var list = json.clinics || [];
                if (!list.length) {
                    sel.innerHTML = '<option value="">' + t('لا توجد عيادات مسجّلة حالياً', 'No clinics registered yet') + '</option>';
                    return;
                }
                clinicsById = {};
                list.forEach(function(c) { clinicsById[c._id] = c; });
                sel.innerHTML = '<option value="">' + t('اختر العيادة', 'Choose the clinic') + '</option>' + list.map(function(c) {
                    var label = c.name + (c.specialization ? ' — ' + (window.CWI18n ? CWI18n.spec(c.specialization) : c.specialization) : '');
                    return '<option value="' + c._id + '">' + label.replace(/[&<>"']/g, '') + '</option>';
                }).join('');
                clinicsLoaded = true;
                var pre = new URLSearchParams(location.search).get('clinic');
                if (pre) sel.value = pre;
                syncDoctorSpecialty();
            } catch (e) {
                sel.innerHTML = '<option value="">' + t('تعذّر تحميل العيادات', 'Could not load the clinics') + '</option>';
            }
        }

        if ($('doctorClinic')) $('doctorClinic').addEventListener('change', syncDoctorSpecialty);

        // تغيير اللغة: نعيد بناء قايمة العيادات
        if (window.CWI18n && CWI18n.onLangChange) {
            CWI18n.onLangChange(function() {
                clinicsLoaded = false;
                if (typeSelect && typeSelect.value === 'doctor') loadClinics();
                else syncDoctorSpecialty();
            });
        }

        // لينك مباشر: reg.html?type=doctor&clinic=<id>
        var q = new URLSearchParams(location.search);
        if (q.get('type') === 'doctor') typeSelect.value = 'doctor';
        toggleFields();
        setupRoleCards(typeSelect);

        function bindPreview(inputId, imgId, errId) {
            if (!$(inputId)) return;
            $(inputId).addEventListener('change', function(e) {
                var file = e.target.files[0];
                var img = $(imgId);
                if (!file) { img.classList.add('d-none'); return; }
                $(errId).classList.add('d-none');
                img.src = URL.createObjectURL(file);
                img.classList.remove('d-none');
            });
        }
        bindPreview('patientImage', 'patientImagePreview', 'patientImageError');
        bindPreview('clinicImage', 'clinicImagePreview', 'clinicImageError');
        bindPreview('doctorImage', 'doctorImagePreview', 'doctorImageError');

        if ($('doctorCerts')) {
            $('doctorCerts').addEventListener('change', function() {
                $('doctorCertsError').classList.add('d-none');
                $('doctorCertsList').textContent = Array.prototype.map.call(this.files, function(f) { return f.name; }).join(' ، ');
            });
        }

        // ربط رسالة الخطأ بالحقل بتاعها: الحقل نفسه بيتعلّم بالأحمر (is-invalid)
        // وبياخد الفوكس، بدل ما الخطأ يبقى نص أحمر تحت الحقل وخلاص.
        var FIELD_OF_ERROR = { userTypeError: null, agreeError: 'agreeTerms' };

        function fieldOfError(errId) {
            if (Object.prototype.hasOwnProperty.call(FIELD_OF_ERROR, errId)) {
                var mapped = FIELD_OF_ERROR[errId];
                return mapped ? $(mapped) : null;
            }
            return $(errId.replace(/Error$/, ''));
        }

        function validate() {
            var type = typeSelect.value;
            var ok = true;
            var firstBad = null;

            function check(bad, errId) {
                var errEl = $(errId);
                if (errEl) errEl.classList.toggle('d-none', !bad);
                var input = fieldOfError(errId);
                if (input) {
                    input.classList.toggle('is-invalid', !!bad);
                    if (bad) input.setAttribute('aria-invalid', 'true');
                    else input.removeAttribute('aria-invalid');
                }
                if (errId === 'userTypeError') {
                    Array.prototype.forEach.call(document.querySelectorAll('[data-role-card]'), function(card) {
                        card.classList.toggle('is-invalid', !!bad);
                    });
                }
                if (bad) { ok = false; if (!firstBad) firstBad = input || errEl; }
            }
            var email = $('registerEmail').value.trim();

            check(!type, 'userTypeError');
            check(!$('firstName').value.trim(), 'firstNameError');
            check(!$('lastName').value.trim(), 'lastNameError');
            check(email.indexOf('@') < 1 || email.indexOf('.') < 0, 'registerEmailError');
            check($('registerPassword').value.length < 8, 'registerPasswordError');
            check($('confirmPassword').value !== $('registerPassword').value, 'confirmPasswordError');
            check(!$('phone').value.trim(), 'phoneError');

            if (type === 'patient') {
                check(!$('patientImage').files[0], 'patientImageError');
            }
            if (type === 'clinic') {
                check(!$('clinicName').value.trim(), 'clinicNameError');
                check(!$('clinicSpecialization').value, 'clinicSpecializationError');
                check(!$('clinicAddressField').value.trim(), 'clinicAddressFieldError');
                check(!$('clinicImage').files[0], 'clinicImageError');
                var mapsValue = $('clinicMapsUrl') ? $('clinicMapsUrl').value.trim() : '';
                var mapsOk = !mapsValue || /^https?:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(mapsValue);
                $('clinicMapsUrlError').classList.toggle('d-none', mapsOk);
                if (!mapsOk) ok = false;
            }
            if (type === 'doctor') {
                check(!$('doctorClinic').value, 'doctorClinicError');
                // التخصص بييجي من العيادة المختارة
                check(!$('doctorSpecialization').value, 'doctorSpecializationError');
                check(!$('doctorImage').files[0], 'doctorImageError');
                var certs = $('doctorCerts').files;
                var badCerts = !certs.length || certs.length > 5;
                for (var i = 0; i < certs.length; i++) { if (certs[i].size > 5 * 1024 * 1024) badCerts = true; }
                check(badCerts, 'doctorCertsError');
            }
            check(!$('agreeTerms').checked, 'agreeError');

            // أول حقل فيه خطأ بياخد الفوكس، عشان المستخدم يشوفه من غير ما يدوّر
            if (firstBad && firstBad.focus) {
                try { firstBad.focus({ preventScroll: true }); } catch (e) { firstBad.focus(); }
                if (firstBad.scrollIntoView) firstBad.scrollIntoView({ block: 'center' });
            }
            return ok;
        }

        // أي تعديل في الحقل بيشيل علامة الخطأ عنه
        form.addEventListener('input', function(e) {
            var el = e.target;
            if (el && el.classList && el.classList.contains('is-invalid')) {
                el.classList.remove('is-invalid');
                el.removeAttribute('aria-invalid');
            }
        });

        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            e.stopImmediatePropagation();
            if (!validate()) return;

            var type = typeSelect.value;
            var data = new FormData();
            var url = API + '/api/auth/register';

            data.append('firstName', $('firstName').value.trim());
            data.append('lastName', $('lastName').value.trim());
            data.append('email', $('registerEmail').value.trim());
            data.append('password', $('registerPassword').value);
            data.append('phone', $('phone').value.trim());

            if (type === 'doctor') {
                // حساب جديد + طلب انضمام للعيادة (بيستنى موافقتها)
                url = API + '/api/doctors/register';
                data.append('clinicId', $('doctorClinic').value);
                data.append('jobTitle', $('doctorTitle').value.trim());
                data.append('experienceYears', $('doctorExperience').value);
                data.append('licenseNumber', $('doctorLicense').value.trim());
                data.append('bio', $('doctorBio').value.trim());
                data.append('image', $('doctorImage').files[0]);
                var certs = $('doctorCerts').files;
                for (var i = 0; i < certs.length; i++) data.append('certificates', certs[i]);
            } else {
                data.append('role', type);
                if (type === 'patient') {
                    data.append('image', $('patientImage').files[0]);
                } else {
                    data.append('clinicName', $('clinicName').value.trim());
                    data.append('specialization', $('clinicSpecialization').value);
                    data.append('address', $('clinicAddressField').value.trim());
                    data.append('mapsUrl', $('clinicMapsUrl').value.trim());
                    data.append('image', $('clinicImage').files[0]);
                }
            }

            btn.disabled = true;
            try {
                var res = await fetch(url, { method: 'POST', body: data });
                var json = await res.json();
                if (!res.ok) {
                    toast('danger', json.error || 'حصل خطأ أثناء التسجيل', json.error || 'Something went wrong while creating the account');
                    btn.disabled = false;
                    return;
                }
                // دخول تلقائي بعد أول تسجيل (من غير ما يمر على صفحة الدخول)
                var email = $('registerEmail').value.trim();
                var pass = $('registerPassword').value;
                // حساب الدكتور بيتعمل بدور doctor من الأول (من غير عيادة لحد الموافقة)
                var logged = await autoLogin(email, pass, type);
                if (type === 'doctor') {
                    toast('success', 'تم إنشاء حسابك وإرسال طلبك للعيادة. هيظهرلك الرد في صفحة البروفايل.', 'Your account was created and your request was sent to the clinic. The answer shows on your profile page.');
                    window.location.href = logged ? 'profile.html' : 'login.html?registered=1&role=doctor';
                } else {
                    toast('success', 'تم إنشاء الحساب بنجاح', 'Your account was created');
                    window.location.href = logged ? (type === 'clinic' ? 'profile.html' : 'index.html') : 'login.html?registered=1&role=' + type;
                }
            } catch (err) {
                toast('danger', 'مش قادرين نوصل للسيرفر، جرّب تاني.', 'Can not reach the server, try again.');
                btn.disabled = false;
            }
        });
    }

    // الصفحة في React: بنستنى لحد ما الفورم يترسم
    var tries = 0;
    (function wait() {
        if ($('registerForm') && $('userTypeSelect')) { start(); return; }
        if (++tries < 100) setTimeout(wait, 50);
    })();
})();