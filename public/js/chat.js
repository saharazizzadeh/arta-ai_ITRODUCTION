/* صفحهٔ چت‌بات */
ARTA.chat = {
  html(t) {
    const c = t.chat;
    return `<main class="band view"><div class="talk"><div class="head"><h1>${c.h}</h1><p>${c.p}</p></div>
<section class="chat"><div>${ARTA.logo(34)}<span>${c.name}<small>${c.online}</small></span><button id="again">${c.again}</button></div>
<div id="log" role="log" aria-label="${c.log}" tabindex="0"></div><div id="opts"></div>
<form id="say"><input id="msg" autocomplete="off" maxlength="300" placeholder="${c.ph}" aria-label="${c.ph}"><button class="btn">${c.send}</button></form></section><p class="fine">${c.ai} <a href="#privacy">${t.privacy.link}</a></p></div></main>`;
  },
  mount(t, lang, rerender) {
    const $ = id => document.getElementById(id), log = $("log"), c = t.chat, bot = ARTA.createBot(lang);
    let busy = false;
    const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
    const add = e => { log.append(e); log.scrollTop = log.scrollHeight; return e; };
    const show = o => {
      const p = el("p", o.reply);
      if (o.link) { const a = el("a"), b = el("bdi", o.link.text); a.href = o.link.href; b.dir = "ltr"; a.append(b); p.append("\n", a); }
      add(p);
      $("opts").replaceChildren(...(o.options || []).map(x => { const e = el("button", x); e.type = "button"; e.onclick = () => say(x); return e; }));
      log.scrollTop = log.scrollHeight;
    };
    const say = async text => {
      if (busy || !(text = text.trim())) return;
      busy = true; add(el("p", text, "me")); $("opts").replaceChildren();
      const w = el("p", null, "wait"); w.innerHTML = "<i></i><i></i><i></i>"; add(w);
      try { const o = await bot.send(text); w.remove(); show(o); } catch { w.remove(); show({ reply: c.fail }); }
      busy = false;
    };
    $("say").onsubmit = e => { e.preventDefault(); if (busy) return; const v = $("msg").value; $("msg").value = ""; say(v); };
    $("again").onclick = rerender;
    show(bot.hello);
  },
};
