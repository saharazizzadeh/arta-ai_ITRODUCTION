/* ورود و حساب کاربری. همه‌ی متن‌ها با textContent نوشته می‌شوند. */
ARTA.account = (() => {
  const T = {
    fa: { nav: "حساب من", h: "حساب من", p: "با شناسه و رمز خودتان وارد شوید. گفتگوها و درخواست‌های خود را اینجا می‌بینید.", user: "شناسه (حروف انگلیسی و عدد)", pass: "رمز (حداقل ۸ نویسه)", phone: "شمارهٔ تماس", email: "ایمیل", login: "ورود", register: "ساخت حساب", logout: "خروج", wipe: "حذف حساب و همهٔ داده‌هایم", sure: "مطمئنید؟ برای حذف دوباره بزنید", chats: "گفتگوهای من", leads: "درخواست‌های من", none: "هنوز چیزی ثبت نشده است.",
      err: { credentials: "شناسه یا رمز درست نیست.", taken: "این شناسه قبلاً گرفته شده است.", username: "شناسه باید ۳ تا ۳۲ حرف انگلیسی یا عدد باشد.", password: "رمز باید حداقل ۸ نویسه باشد.", fields: "همهٔ خانه‌ها را درست پر کنید.", slow_down: "کمی صبر کنید و دوباره امتحان کنید.", x: "ارتباط برقرار نشد." } },
    az: { nav: "Hesabım", h: "Hesabım", p: "Öz ID və şifrənizlə daxil olun. Söhbət və müraciətlərinizi burada görürsünüz.", user: "ID (latın hərfləri və rəqəm)", pass: "Şifrə (ən azı 8 simvol)", phone: "Telefon", email: "E-poçt", login: "Daxil ol", register: "Hesab yarat", logout: "Çıxış", wipe: "Hesabımı və bütün məlumatımı sil", sure: "Əminsiniz? Silmək üçün yenidən basın", chats: "Söhbətlərim", leads: "Müraciətlərim", none: "Hələ heç nə yoxdur.",
      err: { credentials: "ID və ya şifrə səhvdir.", taken: "Bu ID artıq tutulub.", username: "ID 3–32 latın hərfi və ya rəqəm olmalıdır.", password: "Şifrə ən azı 8 simvol olmalıdır.", fields: "Bütün xanaları düzgün doldurun.", slow_down: "Bir az gözləyin.", x: "Əlaqə alınmadı." } },
    en: { nav: "My account", h: "My account", p: "Sign in with your own ID and password. Your chats and requests are listed here.", user: "ID (letters and digits)", pass: "Password (at least 8 characters)", phone: "Phone", email: "Email", login: "Sign in", register: "Create account", logout: "Sign out", wipe: "Delete my account and all my data", sure: "Sure? Press again to delete", chats: "My chats", leads: "My requests", none: "Nothing yet.",
      err: { credentials: "Wrong ID or password.", taken: "That ID is taken.", username: "The ID needs 3–32 letters or digits.", password: "The password needs at least 8 characters.", fields: "Please fill in every field correctly.", slow_down: "Please wait a moment.", x: "Couldn't connect." } },
    ar: { nav: "حسابي", h: "حسابي", p: "ادخل بمعرّفك وكلمة مرورك. ترى محادثاتك وطلباتك هنا.", user: "المعرّف (حروف لاتينية وأرقام)", pass: "كلمة المرور (8 أحرف على الأقل)", phone: "الهاتف", email: "البريد الإلكتروني", login: "دخول", register: "إنشاء حساب", logout: "خروج", wipe: "احذف حسابي وكل بياناتي", sure: "متأكد؟ اضغط مرة أخرى للحذف", chats: "محادثاتي", leads: "طلباتي", none: "لا شيء بعد.",
      err: { credentials: "المعرّف أو كلمة المرور غير صحيحة.", taken: "هذا المعرّف مستخدم.", username: "المعرّف من 3 إلى 32 حرفاً أو رقماً.", password: "كلمة المرور 8 أحرف على الأقل.", fields: "املأ كل الحقول بشكل صحيح.", slow_down: "انتظر قليلاً.", x: "تعذّر الاتصال." } },
  };
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const api = async (path, method = "GET", body) => {
    const r = await fetch("/api/" + path, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error); return j;
  };

  async function mount(lang) {
    const t = T[lang], box = document.getElementById("account");
    const fail = (out, e) => { out.textContent = t.err[e.message] || t.err.x; };
    const field = (label, type, auto) => { const l = el("label", label), i = el("input"); i.type = type; i.autocomplete = auto; i.required = true; i.dir = "ltr"; l.append(i); return [l, i]; };
    const form = (path, title, extra) => {
      const f = el("form", null, "lead"), [ul, u] = field(t.user, "text", "username"), [pl, p] = field(t.pass, "password", extra ? "new-password" : "current-password");
      const more = extra ? [field(t.phone, "tel", "tel"), field(t.email, "email", "email")] : [];
      const out = el("output");
      f.append(el("h2", title), ul, pl, ...more.map(x => x[0]), el("button", title, "btn"), out);
      f.onsubmit = async e => {
        e.preventDefault();
        const body = { username: u.value, password: p.value };
        if (extra) { body.phone = more[0][1].value; body.email = more[1][1].value; }
        try { await api(path, "POST", body); mount(lang); } catch (x) { fail(out, x); }
      };
      return f;
    };
    const list = (title, items) => {
      const s = el("section"), ul = el("ul", null, "items");
      ul.append(...(items.length ? items : [el("li", t.none)])); s.append(el("h2", title), ul); return s;
    };
    const item = (...lines) => { const li = el("li"); li.append(...lines.filter(Boolean).map(x => el("p", x))); return li; };
    const when = x => new Date(x).toLocaleString(lang, { timeZone: "Asia/Tehran" });

    let me;
    try { me = await api("me"); }
    catch (e) {
      const out = el("p", e.message === "login" ? "" : t.err.x);
      return box.replaceChildren(form("login", t.login), form("register", t.register, true), out);
    }
    const out = el("button", t.logout, "btn line"), wipe = el("button", t.wipe, "btn line");
    out.type = wipe.type = "button";
    out.onclick = async () => { await api("logout", "POST"); mount(lang); };
    wipe.onclick = async () => {
      if (!wipe.dataset.sure) { wipe.dataset.sure = 1; wipe.textContent = t.sure; return; }
      await api("me", "DELETE"); mount(lang);
    };
    const row = el("div", null, "row"); row.append(out, wipe);
    box.replaceChildren(el("h2", me.username), item(me.phone, me.email), row,
      list(t.leads, me.leads.map(x => item(x.business, x.note, when(x.at)))),
      list(t.chats, me.chats.map(x => item(x.q, x.a, when(x.at)))));
  }

  const html = lang => `<main class="band view"><div class="account"><h1>${T[lang].h}</h1><p>${T[lang].p}</p><div id="account"></div></div></main>`;
  return { html, mount, nav: lang => T[lang].nav };
})();
