/* مغز ربات.
   شماره و ایمیل تیم فقط از config.js و داخل مرورگر داده می‌شود؛ مدل زبانی آن‌ها را نمی‌بیند و نمی‌تواند اشتباه بنویسد.
   بقیهٔ سؤال‌ها به config.api.chat می‌رود؛ اگر بک‌اند نبود، پاسخ از knowledge.js داده می‌شود. */
ARTA.createBot = lang => {
  const C = ARTA.config, c = ARTA.fill(ARTA.i18n[lang], lang).chat, facts = ARTA.fill(ARTA.knowledge[lang], lang), history = [];
  const menu = [...facts.filter(f => f.chip).map(f => f.q), c.reach], choice = [c.byPhone, c.byEmail];
  let choosing = false, offline = !C.api.chat;

  const list = s => s.split("|").map(ARTA.flat), has = (text, keys) => { const x = ` ${ARTA.flat(text)} `; return keys.some(k => x.includes(k)); };
  const PHONE = list("تلفن|شماره|زنگ|تماس|phone|call|number|telefon|zəng|nömrə|هاتف|اتصال|اتصل|رقم"), MAIL = list("ایمیل|ايميل|email|e-mail|mail|e-poçt|بريد");
  const ASK_PHONE = list("شماره تماس|شماره تلفن|شماره شما|شماره‌تون|شماره‌تان|شمارتون|شماره بنیان|شماره فاندر|شماره بده|زنگ بزنم|تماس بگیرم|تلفن شما|phone number|your number|call you|nömrəniz|telefon nömrə|zəng edim|رقم الهاتف|رقمكم|أتصل بكم");
  const REACH = list("راه ارتباط|راه تماس|راه‌های ارتباط|ارتباط با|چطور تماس|اطلاعات تماس|با کی صحبت|contact|get in touch|əlaqə|التواصل|أتواصل");

  const HELLO = list("سلام|درود|وقت بخیر|hi|hello|salam|مرحبا|السلام عليكم"), THANKS = list("ممنون|مرسی|متشکرم|خیلی ممنون|سپاس|thanks|thank you|sağ ol|təşəkkür|شكرا");

  const phone = () => ({ reply: c.phoneIs, link: { text: C.phone, href: "tel:" + C.phone.replace(/\s/g, "") }, options: menu });
  const email = () => ({ reply: c.emailIs, link: { text: C.email, href: "mailto:" + C.email }, options: menu });
  const prefer = before => { choosing = true; return { reply: before ? before + "\n\n" + c.prefer : c.prefer, options: choice }; };

  // هر بار فقط یکی از دو راه، همان که کاربر خواسته است
  function contact(text) {
    if (text === c.byPhone) return phone();
    if (text === c.byEmail) return email();
    if (text === c.reach) return prefer();
    if (HELLO.includes(ARTA.flat(text))) return { reply: c.hi, options: menu };
    if (THANKS.includes(ARTA.flat(text))) return { reply: c.welcome, options: menu };
    if (ARTA.flat(text).split(" ").length > 7) return;
    const p = has(text, choosing ? PHONE : ASK_PHONE), m = has(text, MAIL);
    if (p && m) return prefer();
    if (p) return phone();
    if (m) return email();
    if (has(text, REACH)) return prefer();
  }

  const finish = o => o.off ? { reply: c.off, options: menu } : o.ask ? prefer(o.reply || c.unknown) : { reply: o.reply, options: menu };
  function local(text) {
    const { fact, score } = ARTA.match(facts, text);
    return finish(score >= .7 ? { reply: fact.a, ask: fact.ask } : { ask: true });
  }
  async function remote(message) {
    const r = await fetch(C.api.chat, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang, message, history: history.slice(-6) }) });
    if (r.status === 404 || r.status === 405) offline = true;
    if (!r.ok) throw new Error(r.status);
    const o = await r.json();
    if (!o.reply && !o.ask && !o.off) throw new Error("empty");
    return finish(o);
  }

  return {
    hello: { reply: c.hi, options: menu },
    async send(message) {
      const direct = contact(message);
      if (direct) { choosing = direct.options === choice; return direct; }
      choosing = false;
      let out; if (!offline) try { out = await remote(message); } catch {}
      out ||= local(message);
      history.push({ role: "user", content: message }, { role: "assistant", content: out.reply });
      return out;
    },
  };
};
