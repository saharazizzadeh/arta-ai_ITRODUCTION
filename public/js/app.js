/* مسیرها، زبان و صفحه‌ها */
{
  const C = ARTA.config, root = document.documentElement, app = document.getElementById("app");
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
  let lang = store.get("arta-lang");
  if (!C.langs[lang]) lang = C.defaultLang;
  const num = x => x.toLocaleString(lang === "ar" ? "ar-EG" : lang);
  const brand = s => `<a class="logo" href="#home">${ARTA.logo(s)}<span>${C.brand}</span></a>`;

  const loadedScripts = new Map();
  const loadScript = src => {
    if (loadedScripts.has(src)) return loadedScripts.get(src);
    const p = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = src; s.async = true;
      s.onload = () => res(); s.onerror = e => { loadedScripts.delete(src); rej(e); };
      document.head.append(s);
    });
    loadedScripts.set(src, p);
    return p;
  };

  let sceneQueued = false;
  function ensureScene() {
    if (ARTA.scene) { ARTA.scene.start(); return; }
    if (sceneQueued) return;
    sceneQueued = true;
    const boot = async () => {
      try {
        if (!window.THREE) await loadScript("vendor/three.min.js");
        if (!ARTA.scene) await loadScript("js/scene.js");
        if (document.getElementById("stage")) ARTA.scene?.start();
      } catch {
        sceneQueued = false;
      }
    };
    if ("requestIdleCallback" in window) requestIdleCallback(boot, { timeout: 500 });
    else setTimeout(boot, 120);
  }

  async function ensureLang(code) {
    if (ARTA.i18n[code]) return code;
    try {
      await loadScript(`js/i18n/${code}.js`);
      return ARTA.i18n[code] ? code : C.defaultLang;
    } catch {
      return C.defaultLang;
    }
  }

  const header = (t, v) => `<header>${brand(34)}<nav id="nav"><a href="#services">${t.nav.services}</a><a href="#chatbot"${v === "chatbot" ? ' aria-current="page"' : ""}>${t.nav.chatbot}</a><a href="#about"${v === "about" ? ' aria-current="page"' : ""}>${t.nav.about}</a><a href="#faq">${t.nav.faq}</a><a href="#account"${v === "account" ? ' aria-current="page"' : ""}>${ARTA.account.nav(lang)}</a><a class="btn" href="#contact">${t.nav.contact}</a></nav>
<select id="lang" aria-label="${t.nav.lang}">${Object.entries(C.langs).map(([k, n]) => `<option value="${k}"${k === lang ? " selected" : ""}>${n}</option>`).join("")}</select><button id="menu" type="button" aria-expanded="false" aria-controls="nav">${t.nav.menu}</button></header>`;

  // خط‌الرأس پله‌ای سبلان بالای فوتر
  const ridge = `<svg class="ridge" viewBox="0 0 96 14" preserveAspectRatio="none" aria-hidden="true"><path d="M0 14${Array.from({ length: 96 }, (_, x) => { const g = (c, w, h) => h * Math.exp(-(((x - c) / w) ** 2)), y = 13 - Math.round(2 * (g(48, 9, 9) + g(66, 7, 5) + g(27, 10, 4) + g(88, 6, 2.5) + g(7, 6, 2))) / 2; return `V${y}H${x + 1}`; }).join("")}V14Z"/></svg>`;

  const team = t => C.team.length > 1 ? `<section class="band" id="team"><div class="head"><h2>${t.team.h}</h2></div><ul class="team">${C.team.map(m => `<li><h3>${m.name[lang] || m.name}</h3><p>${m.role[lang] || m.role}</p></li>`).join("")}</ul><p style="margin-top:20px"><a href="#about">${t.team.more}</a></p></section>` : "";
  const rows = on => ARTA.fill(ARTA.knowledge[lang], lang).filter(f => f.on === on).map(f => `<dt>${f.q}</dt><dd>${f.a}</dd>`).join("");

  const home = t => `<main><section class="story" id="story"><div class="track"><div class="stage" id="stage">${ARTA.logo(280)}</div></div>
<div class="panel"><h1>${t.hero.h}</h1><p>${t.hero.p}</p><div class="row"><a class="btn" href="#contact">${t.nav.contact}</a><a class="btn line" href="#chatbot">${t.hero.a}</a></div></div>
${t.steps.map(([h, p], i) => `<div class="panel step"${i ? "" : ' id="services"'}><div><h2>${h}</h2><p>${p}</p></div></div>`).join("")}</section>
<section class="band"><div class="head"><h2>${t.fit.h}</h2><p>${t.fit.p}</p></div><ul class="fit">${t.fit.rows.map(([a, b, c]) => `<li><h3>${a}</h3><q>${b}</q><p>${c}</p></li>`).join("")}</ul></section>
<section class="band"><div class="head"><h2>${t.how.h}</h2></div><ol class="how">${t.how.rows.map(([h, p], i) => `<li style="--i:${i}"><h3>${h}</h3><p>${p}</p></li>`).join("")}</ol></section>
${team(t)}<section class="band"><div class="faq" id="faq"><h2>${t.faq.h}</h2><dl>${rows("home")}</dl></div></section>
<section class="band"><div class="end"><h2>${t.end.h}</h2><a class="btn" href="#contact">${t.nav.contact}</a></div></section></main>`;

  const about = t => `<main class="band view"><div class="faq about"><div><h1>${t.about.h}</h1><p>${t.about.p}</p><div class="row"><a class="btn" href="#contact">${t.nav.contact}</a><a class="btn line" href="#chatbot">${t.hero.a}</a></div></div><dl>${rows("about")}</dl></div></main>`;

  const privacy = t => { const p = t.privacy; return `<main class="band view"><div class="contact"><div><h1>${p.h}</h1><p style="margin-top:14px">${p.p}</p><dl class="policy">${p.rows.map(([h, x]) => `<div><dt>${h}</dt><dd>${x.replace("{d}", num(C.retentionDays))}</dd></div>`).join("")}</dl></div>
<form class="lead" id="wipe"><h2 style="font-size:24px">${p.del}</h2><p>${p.delP}</p><label>${p.code}<input id="w-code" required dir="ltr" autocomplete="off"></label><button class="btn">${p.btn}</button><output id="w-out"></output></form></div></main>`; };

  function mountPrivacy(t) {
    const p = t.privacy, out = document.getElementById("w-out");
    document.getElementById("wipe").onsubmit = async e => {
      e.preventDefault();
      try {
        const r = await fetch(C.api.lead, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: document.getElementById("w-code").value.trim() }) });
        const j = await r.json(); out.textContent = j.ok === true ? p.ok : j.error === "not_found" ? p.no : p.err;
      } catch { out.textContent = p.err; }
    };
  }

  const contact = t => { const f = t.form; return `<main class="band view"><div class="contact"><div><h1>${f.h}</h1><p style="margin-top:14px">${f.p}</p><dl><div><dt>${f.call}</dt><dd><a href="tel:${C.phone.replace(/\s/g, "")}"><bdi dir="ltr">${C.phone}</bdi></a></dd></div><div><dt>${f.mail}</dt><dd class="mail"><a href="mailto:${C.email}"><bdi dir="ltr">${C.email}</bdi></a></dd></div></dl></div>
<form class="lead" id="lead"><label>${f.name}<input id="f-name" required autocomplete="name"></label><label>${f.phone}<input id="f-phone" required type="tel" autocomplete="tel" dir="ltr"></label><label>${f.email}<input id="f-email" type="email" maxlength="120" autocomplete="email" dir="ltr"></label><label>${f.biz}<select id="f-biz">${f.kinds.map((k, i) => `<option value="${i}">${k}</option>`).join("")}</select></label><label>${f.note}<textarea id="f-note" rows="3"></textarea></label><input id="f-site" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" hidden><label class="check"><input id="f-ok" type="checkbox" required><span>${f.consent} <a href="#privacy">${t.privacy.link}</a></span></label><button class="btn">${f.send}</button><output id="out"></output></form></div></main>`; };

  function mountContact(t) {
    const f = t.form, ids = ["f-name", "f-phone", "f-email", "f-biz", "f-note"], $ = i => document.getElementById(i), form = $("lead"), out = $("out");
    const draft = v => { try { return v === undefined ? JSON.parse(sessionStorage.getItem("arta-draft")) || {} : sessionStorage.setItem("arta-draft", JSON.stringify(v)); } catch { return {}; } };
    try { localStorage.removeItem("arta-draft"); } catch {}
    const d = draft();
    ids.forEach(i => { if (d[i]) $(i).value = d[i]; });
    form.oninput = () => draft(Object.fromEntries(ids.map(i => [i, $(i).value])));
    form.onsubmit = async e => {
      e.preventDefault();
      const v = { name: $("f-name").value, phone: $("f-phone").value, email: $("f-email").value, business: f.kinds[$("f-biz").value], note: $("f-note").value, lang };
      const say = document.createElement("p"), btn = form.querySelector(".btn"); let j;
      btn.disabled = true;
      if (C.api.lead) try { j = await (await fetch(C.api.lead, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...v, consent: $("f-ok").checked, website: $("f-site").value }) })).json(); } catch {}
      btn.disabled = false;
      if (j?.ok === true) {
        form.reset(); draft({}); say.textContent = f.sent;
        const code = document.createElement("pre"), keep = document.createElement("p"), bd = document.createElement("bdi");
        bd.textContent = j.code; code.append(f.code + ": ", bd); keep.textContent = f.keep;
        return out.replaceChildren(say, code, keep);
      }
      say.textContent = C.api.lead ? f.fail : f.ready;
      const pre = document.createElement("pre"), b = document.createElement("button");
      pre.textContent = `${f.name}: ${v.name}
${f.phone}: ${v.phone}
${v.email ? `${f.email}: ${v.email}
` : ""}${f.biz}: ${v.business}${v.note ? `
${f.note} ${v.note}` : ""}`;
      b.type = "button"; b.className = "btn line"; b.textContent = f.copy;
      b.onclick = async () => { try { await navigator.clipboard.writeText(pre.textContent); b.textContent = f.copied; } catch { getSelection().selectAllChildren(pre); } };
      out.replaceChildren(say, pre, b);
    };
  }

  let shown = "";
  async function render(force) {
    lang = await ensureLang(lang);
    const id = location.hash.slice(1), view = ["chatbot", "about", "contact", "privacy", "account"].includes(id) ? id : "home", t = ARTA.fill(ARTA.i18n[lang], lang);
    if (force || view !== shown) {
      root.lang = lang; root.dir = t.dir; document.title = C.brand;
      ARTA.scene?.stop();
      app.innerHTML = header(t, view) + (view === "chatbot" ? ARTA.chat.html(t) : view === "about" ? about(t) : view === "contact" ? contact(t) : view === "privacy" ? privacy(t) : view === "account" ? ARTA.account.html(lang) : home(t)) + ridge + `<footer>${brand(30)}<p>${t.end.foot}</p><a href="#privacy">${t.privacy.link}</a></footer>`;
      if (view === "chatbot") ARTA.chat.mount(t, lang, () => render(true));
      if (view === "contact") mountContact(t);
      if (view === "privacy") mountPrivacy(t);
      if (view === "account") ARTA.account.mount(lang);
      if (view === "home") ensureScene();
      const nav = document.getElementById("nav"), menu = document.getElementById("menu");
      menu.onclick = () => menu.setAttribute("aria-expanded", nav.classList.toggle("open"));
      nav.onclick = () => { nav.classList.remove("open"); menu.setAttribute("aria-expanded", false); };
      document.getElementById("lang").onchange = e => { lang = e.target.value; store.set("arta-lang", lang); render(true); };
      if (view !== shown) scrollTo({ top: 0, behavior: "instant" });
      shown = view;
    }
    if (view === "home" && id) id === "home" ? scrollTo(0, 0) : document.getElementById(id)?.scrollIntoView();
  }
  ARTA.blocks = 1789;
  addEventListener("hashchange", () => render());
  render(true);
}
