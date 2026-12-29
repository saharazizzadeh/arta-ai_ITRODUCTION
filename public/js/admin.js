/* رمز فقط در حافظهٔ همین صفحه می‌ماند و با بستن آن پاک می‌شود */
{
  const $ = i => document.getElementById(i), n = x => (x || 0).toLocaleString("fa"); let token = "", editing = "";
  const api = async (path, method = "GET", body) => {
    const r = await fetch("/api/admin/" + path, { method, headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error); return j;
  };
  const el = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text ?? ""; if (cls) e.className = cls; return e; };
  const say = { token: "رمز درست نیست.", slow_down: "تعداد درخواست زیاد بود. یک دقیقه صبر کنید.", admin_off: "ADMIN_TOKEN تنظیم نشده یا کوتاه است.", server: "سرور به دیتابیس وصل نیست یا ENCRYPTION_KEY درست نیست. لاگ برنامه را در لیارا ببینید.", notes_full: "حجم دانستنی‌ها به سقف رسیده است.", fields: "عنوان و متن را پر کنید." };
  const btn = (text, f) => { const b = el("button", text); b.type = "button"; b.onclick = f; return b; };
  const sure = f => { const b = btn("حذف", () => b.dataset.sure ? act(f) : (b.dataset.sure = 1, b.textContent = "مطمئنید؟ برای همیشه حذف کن")); return b; };
  const item = (cls, ...kids) => { const li = el("li", "", cls); li.append(...kids); return li; };
  const bar = (...b) => { const d = el("div"); d.append(...b); return d; };

  async function load() {
    const [d, t] = await Promise.all([api("leads"), api("notes")]);
    $("login").hidden = true; $("panel").hidden = false;
    $("list").replaceChildren(...(d.leads.length ? d.leads.map(x => {
      const phone = el("bdi", x.phone); phone.dir = "ltr";
      return item(x.status, el("b", x.name), phone, el("bdi", x.email || ""), el("span", x.business), el("span", x.note), el("small", new Date(x.created_at).toLocaleString("fa-IR", { timeZone: "Asia/Tehran" }) + " · " + x.lang),
        bar(btn(x.status === "done" ? "برگرداندن" : "انجام شد", () => act(() => api("leads/" + x.id, "PATCH", { status: x.status === "done" ? "new" : "done" }))), sure(() => api("leads/" + x.id, "DELETE", {}))));
    }) : [item("", el("span", "هنوز درخواستی نیست."))]));
    $("notes").replaceChildren(...t.notes.map(x => item("", el("b", x.title), el("span", x.body.length > 220 ? x.body.slice(0, 220) + "…" : x.body),
      bar(btn("ویرایش", () => { editing = x.id; $("n-title").value = x.title; $("n-body").value = x.body; $("n-save").textContent = "ذخیره"; $("n-cancel").hidden = false; $("n-title").focus(); }), sure(() => api("notes/" + x.id, "DELETE", {}))))));
    const s = d.chat, last = { ok: "سالم", daily: "سهمیهٔ امروز تمام شد", timeout: "دیر جواب داد", network: "در دسترس نبود", "": "هنوز استفاده نشده" };
    $("status").replaceChildren(
      ...d.providers.map(p => item("", el("b", p.name), el("span", `${n(d.usage["ai:" + p.name])} از ${n(p.daily)} درخواست امروز`), el("small", `${last[p.last] ?? "خطا: " + p.last}${p.resting ? "، موقتاً کنار گذاشته شده" : ""} · ${p.model}`))),
      ...(d.providers.length ? [] : [item("", el("b", "هیچ سرویس هوش مصنوعی تنظیم نشده"), el("span", "چت‌بات فقط از دانش تیم جواب می‌دهد."))]),
      item("", el("b", "پاسخ‌ها از آخرین راه‌اندازی"), el("span", `${n(s.instant)} فوری، ${n(s.memory + s.database)} از کش، ${n(s.ai)} از هوش مصنوعی، ${n(s.notes)} از موتور لوکال، ${n(s.none)} ارجاع چون سرویسی در دسترس نبود`)),
      item("", el("b", "برنامه"), el("span", `رم: ${n(d.memory)} مگابایت · دیتابیس: ${d.database} · فرم امروز: ${n(d.usage.form)} از ${n(d.formLimit)}`)));
  }
  const act = async f => { $("msg").textContent = ""; try { await f(); await load(); return true; } catch (e) { $("msg").textContent = say[e.message] || "ارتباط برقرار نشد."; $("msg").scrollIntoView({ block: "center" }); } };
  const clear = () => { editing = ""; $("note").reset(); $("n-save").textContent = "افزودن"; $("n-cancel").hidden = true; };
  $("login").onsubmit = e => { e.preventDefault(); token = $("token").value; $("token").value = ""; act(async () => {}); };
  $("note").onsubmit = async e => { e.preventDefault(); if (await act(() => api("notes" + (editing ? "/" + editing : ""), "POST", { title: $("n-title").value, body: $("n-body").value }))) clear(); };
  $("n-cancel").onclick = clear;
}
