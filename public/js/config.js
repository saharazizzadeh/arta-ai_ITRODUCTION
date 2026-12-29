/* تنظیمات سایت: برای تغییر برند، تماس و زبان‌ها فقط همین فایل را عوض کنید. */
window.ARTA = { i18n: {} };
{
  const founder = { fa: "سحر عزیززاده", az: "Səhər Əzizzadə", en: "Sahar Azizzadeh", ar: "سحر عزيززاده" };

  ARTA.config = {
    // نام برند. همه‌جای سایت، چت‌بات و هر چهار زبان از همین یک خط پر می‌شود.
    brand: "ARTAAI",

    // اطلاعات تماس. چت‌بات هم همین‌ها را می‌دهد، هر بار فقط یکی را که کاربر انتخاب کند.
    founder,
    phone: "0991 596 1315",
    email: "saharazizza255@gmail.com",

    // اعضای تیم. بخش «تیم ما» از دو عضو به بالا نمایش داده می‌شود. نمونه: { name: "نام", role: "سمت" }
    // برای چند زبان: { name: { fa: "...", en: "..." }, role: { fa: "...", en: "..." } }
    team: [
      { name: founder, role: { fa: "بنیان‌گذار", az: "Qurucu", en: "Founder", ar: "المؤسِّسة" } },
    ],

    // زبان‌ها: برای حذف یک زبان، آن را از این فهرست بردارید
    defaultLang: "fa",
    langs: { fa: "فارسی", az: "Azərbaycanca", en: "English", ar: "العربية" },

    // بک‌اند روی همین دامنه. اگر در دسترس نباشد، چت‌بات از knowledge.js جواب می‌دهد.
    api: { chat: "/api/chat", lead: "/api/lead" },

    // باید با متغیر RETENTION_DAYS در لیارا یکی باشد
    retentionDays: 90,
  };
}

// {brand} و {founder} را در همهٔ متن‌ها جایگزین می‌کند
ARTA.fill = (o, lang) => {
  const C = ARTA.config;
  const go = o => typeof o === "string" ? o.replaceAll("{brand}", C.brand).replaceAll("{founder}", C.founder[lang] || C.founder[C.defaultLang])
    : Array.isArray(o) ? o.map(go) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, go(v)])) : o;
  return go(o);
};
