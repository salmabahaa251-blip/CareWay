// شات بوت الطوارئ: أيقونة ثابتة تحت يمين الشاشة في كل الصفحات.
// بيحقن نفسه في الـ body (ماله علاقة بالـ layout) وبيدعم الدارك مود (.dark).
(function() {
    if (window.__emergencyChat) return;
    window.__emergencyChat = true;

    var API = window.DCApi.origin();
    var EMERGENCY_NUMBER = '123'; // إسعاف مصر

    var RED_FLAGS = /(ألم (في )?(ال)?صدر|وجع (في )?(ال)?صدر|ضيق (في )?(ال)?(نفس|تنفس)|مش (قادر|عارف) (أ|ا)تنفس|اختناق|بيختنق|فقد(ان)? (ال)?وعي|أغمي|اغمي|إغماء|اغماء|نزيف شديد|نزيف مش|تشنج|سكتة|جلطة|ميلان (ال)?وش|تسمم|جرعة زيادة|ابتلع|حساسية شديدة|انتحر|أنتحر|اموت نفسي|أموت نفسي|أذي نفسي|اذي نفسي)/;

    var QUICK = ['ألم في الصدر', 'نزيف', 'حروق', 'اختناق', 'كسر أو التواء', 'إغماء', 'حرارة عالية عند طفل', 'تسمم'];

    var css = '' +
        '#ecWrap,#ecWrap *{box-sizing:border-box;font-family:"Segoe UI",Tahoma,Geneva,Verdana,sans-serif}' +
        '#ecBtn{position:fixed;right:20px;bottom:20px;left:auto;z-index:2147483000;width:60px;height:60px;border-radius:50%;border:0;cursor:pointer;' +
        'background:linear-gradient(135deg,#d62839,#f0566a);color:#fff;display:flex;align-items:center;justify-content:center;' +
        'box-shadow:0 8px 24px rgba(214,40,57,.45);transition:transform .2s}' +
        '#ecBtn:hover{transform:scale(1.08)}' +
        '#ecBtn::after{content:"";position:absolute;inset:0;border-radius:50%;border:2px solid #d62839;animation:ecPulse 2s infinite}' +
        '@keyframes ecPulse{0%{transform:scale(1);opacity:.8}100%{transform:scale(1.5);opacity:0}}' +
        '#ecPanel{position:fixed;right:20px;bottom:92px;left:auto;z-index:2147483000;width:360px;max-width:calc(100vw - 24px);height:520px;max-height:calc(100vh - 120px);' +
        'display:none;flex-direction:column;background:#fff;color:#173b3a;border-radius:18px;overflow:hidden;direction:rtl;' +
        'box-shadow:0 18px 50px rgba(0,0,0,.28);border:1px solid rgba(8,127,121,.15)}' +
        '#ecPanel.open{display:flex}' +
        '.ec-head{background:linear-gradient(135deg,#087f79,#65c5b7);color:#fff;padding:12px 14px;display:flex;align-items:center;gap:10px}' +
        '.ec-head h6{margin:0;font-size:1rem;font-weight:700;flex:1;color:#fff}' +
        '.ec-head small{display:block;font-weight:400;opacity:.9;font-size:.75rem}' +
        '.ec-x{background:none;border:0;color:#fff;font-size:1.4rem;line-height:1;cursor:pointer}' +
        '.ec-sos{background:#d62839;color:#fff;padding:8px 12px;font-size:.85rem;text-align:center}' +
        '.ec-sos a{color:#fff;font-weight:800;text-decoration:underline}' +
        '.ec-msgs{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:#f5faf8}' +
        '.ec-m{max-width:86%;padding:9px 12px;border-radius:14px;font-size:.9rem;line-height:1.7;word-break:break-word}' +
        '.ec-m.bot{align-self:flex-start;background:#fff;border:1px solid #dff3ee;border-bottom-right-radius:4px}' +
        '.ec-m.user{align-self:flex-end;background:#087f79;color:#fff;border-bottom-left-radius:4px}' +
        '.ec-m.alert{background:#fde8ea;border-color:#f5b5bc;color:#7a1522}' +
        '.ec-chips{display:flex;flex-wrap:wrap;gap:6px;padding:0 12px 8px;background:#f5faf8}' +
        '.ec-chip{border:1px solid #65c5b7;background:#fff;color:#087f79;border-radius:20px;padding:4px 10px;font-size:.78rem;cursor:pointer}' +
        '.ec-chip:hover{background:#087f79;color:#fff}' +
        '.ec-form{display:flex;gap:8px;padding:10px;border-top:1px solid #e9ecef;background:#fff}' +
        '.ec-form input{flex:1;min-width:0;border:2px solid #e9ecef;border-radius:12px;padding:8px 12px;font-size:.9rem;outline:0;background:#fff;color:#212529}' +
        '.ec-form input:focus{border-color:#087f79}' +
        '.ec-form button{border:0;background:linear-gradient(135deg,#087f79,#65c5b7);color:#fff;border-radius:12px;padding:0 16px;cursor:pointer;font-weight:700}' +
        '.ec-form button:disabled{opacity:.5;cursor:default}' +
        '.ec-note{font-size:.68rem;text-align:center;color:#6c757d;padding:0 10px 8px;background:#fff}' +
        '.ec-dots span{display:inline-block;width:6px;height:6px;margin:0 2px;border-radius:50%;background:#65c5b7;animation:ecDot 1s infinite}' +
        '.ec-dots span:nth-child(2){animation-delay:.15s}.ec-dots span:nth-child(3){animation-delay:.3s}' +
        '@keyframes ecDot{0%,80%,100%{opacity:.3}40%{opacity:1}}' +
        'body.dark #ecPanel,.dark #ecPanel{background:#15302f;color:#e7fefc;border-color:#2c514f}' +
        '.dark .ec-msgs,.dark .ec-chips{background:#0f1a19}' +
        '.dark .ec-m.bot{background:#1c3332;border-color:#2c514f;color:#e7fefc}' +
        '.dark .ec-m.alert{background:#4a1a21;border-color:#8a2c38;color:#ffd7db}' +
        '.dark .ec-chip{background:#1c3332;color:#a4f9f5;border-color:#2c514f}' +
        '.dark .ec-form,.dark .ec-note{background:#15302f;border-color:#2c514f}' +
        '.dark .ec-form input{background:#132625;color:#e7fefc;border-color:#2c514f}';

    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    var ICON = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/><rect x="3" y="3" width="18" height="18" rx="4"/></svg>';

    var wrap = document.createElement('div');
    wrap.id = 'ecWrap';
    wrap.innerHTML =
        '<button id="ecBtn" type="button" aria-label="مساعد الطوارئ" title="مساعد الطوارئ">' + ICON + '</button>' +
        '<div id="ecPanel" role="dialog" aria-label="مساعد الطوارئ">' +
        '<div class="ec-head"><div style="flex:1"><h6>مساعد الطوارئ<small>إسعافات أولية وتوجيه سريع</small></h6></div><button class="ec-x" type="button" aria-label="إغلاق">&times;</button></div>' +
        '<div class="ec-sos">حالة خطيرة؟ اتصل بالإسعاف <a href="tel:' + EMERGENCY_NUMBER + '">' + EMERGENCY_NUMBER + '</a> فوراً</div>' +
        '<div class="ec-msgs" id="ecMsgs"></div>' +
        '<div class="ec-chips" id="ecChips"></div>' +
        '<form class="ec-form" id="ecForm"><input id="ecInput" type="text" maxlength="500" placeholder="اكتب حالتك..." data-en-placeholder="Describe your case..." data-ar-placeholder="اكتب حالتك..." autocomplete="off"><button type="submit" id="ecSend">إرسال</button></form>' +
        '<div class="ec-note">المساعد مش بديل للدكتور ومابيشخّصش الحالات.</div>' +
        '</div>';
    document.body.appendChild(wrap);

    var $ = function(id) { return document.getElementById(id); };
    var panel = $('ecPanel'),
        msgs = $('ecMsgs'),
        input = $('ecInput'),
        send = $('ecSend');
    var history = [];
    try { history = JSON.parse(sessionStorage.getItem('ecHistory') || '[]'); } catch (e) {}
    var busy = false;

    function esc(v) {
        return String(v).replace(/[&<>"']/g, function(c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    // markdown بسيط: **غامق** + نقاط + أسطر
    function fmt(t) {
        return esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/^\s*[*-]\s+/gm, '• ').replace(/\n/g, '<br>');
    }

    function add(role, text, alert) {
        var d = document.createElement('div');
        d.className = 'ec-m ' + role + (alert ? ' alert' : '');
        d.innerHTML = role === 'bot' ? fmt(text) : esc(text);
        msgs.appendChild(d);
        msgs.scrollTop = msgs.scrollHeight;
        return d;
    }

    function save() { try { sessionStorage.setItem('ecHistory', JSON.stringify(history.slice(-20))); } catch (e) {} }

    function welcome() {
        add('bot', 'أهلاً، أنا مساعد الطوارئ. احكيلي إيه اللي حصل أو اختار من الاختيارات تحت.\nلو الحالة خطيرة اتصل بالإسعاف ' + EMERGENCY_NUMBER + ' فوراً.');
    }

    function render() {
        msgs.innerHTML = '';
        if (!history.length) welcome();
        history.forEach(function(m) { add(m.role, m.text); });
    }

    $('ecChips').innerHTML = QUICK.map(function(q) {
        return '<button type="button" class="ec-chip">' + esc(q) + '</button>';
    }).join('');
    $('ecChips').addEventListener('click', function(e) {
        if (e.target.classList.contains('ec-chip')) ask(e.target.textContent);
    });

    async function ask(text) {
        text = text.trim();
        if (!text || busy) return;
        busy = true;
        send.disabled = true;
        input.value = '';
        $('ecChips').style.display = 'none';

        history.push({ role: 'user', text: text });
        add('user', text);
        if (RED_FLAGS.test(text)) {
            // تنبيه فوري من غير ما نستنى الـ AI
            add('bot', 'ده ممكن يكون طارئ. اتصل بالإسعاف ' + EMERGENCY_NUMBER + ' فوراً ولا تستنى.', true);
        }

        var typing = add('bot', '');
        typing.innerHTML = '<span class="ec-dots"><span></span><span></span><span></span></span>';
        try {
            var res = await fetch(API + '/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messages: history.slice(-10) })
            });
            var json = await res.json().catch(function() { return {}; });
            var reply = json.reply || json.error || 'حصل خطأ. لو الحالة طارئة اتصل ' + EMERGENCY_NUMBER + ' فوراً.';
            typing.innerHTML = fmt(reply);
            if (json.reply) history.push({ role: 'bot', text: reply });
            else history.pop(); // الرسالة ماوصلتش، ماتتسجلش في المحادثة
        } catch (err) {
            typing.innerHTML = fmt('تعذّر الاتصال بالسيرفر. لو الحالة طارئة اتصل ' + EMERGENCY_NUMBER + ' فوراً.');
            history.pop();
        }
        save();
        msgs.scrollTop = msgs.scrollHeight;
        busy = false;
        send.disabled = false;
        input.focus();
    }

    function toggle(open) {
        panel.classList.toggle('open', open);
        if (open) {
            render();
            input.focus();
        }
    }

    $('ecBtn').addEventListener('click', function() { toggle(!panel.classList.contains('open')); });
    panel.querySelector('.ec-x').addEventListener('click', function() { toggle(false); });
    $('ecForm').addEventListener('submit', function(e) {
        e.preventDefault();
        ask(input.value);
    });
})();