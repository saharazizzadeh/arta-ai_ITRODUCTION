/* تطبیق سؤال با دانش تیم، بدون هوش مصنوعی. مرورگر و سرور هر دو از همین فایل استفاده می‌کنند. */
{
  const STOP = new Set("از به با در که را رو و یا این آن است هست چیست چیه یعنی چه چی برای تا هم من ما شما تو یک کن کنید کنم کنیم کند بده بگو بگید لطفا سلام چطور چطوره چگونه چجوری کی کیه کیست کجا کجاست می ها های تون تان مون مان شون شان اش ام آیا دارید دارین دارد داره هستید هستین شود میشه میکنید میکنین میکنه میدید میدین میخوام خواهم باید خودمون خودمان چنده چقدر چقدره چیزی چیزایی ارائه the a an is are of to in and or what how for me please do does you your we our i it nə necə bu və siz sizin üçün hansı ما هو هي في من على هل كيف عن هم".split(" "));
  const normal = s => s.toLowerCase()
    .replace(/[يى]/g, "ی").replace(/ك/g, "ک").replace(/[ۀة]/g, "ه").replace(/[أإآ]/g, "ا").replace(/هٔ/g, "ه")
    .replace(/[\u064b-\u065f\u0670]/g, "").replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
  const flat = s => normal(s).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const stop = new Set([...STOP].map(normal));
  // پسوندهای رایج فارسی، تا «خدماتتون» و «خدمات» یکی حساب شوند
  const stem = w => { for (let i = 0; i < 3 && w.length > 4; i++) { const x = w.replace(/(هایی|های|ها|تون|تان|مون|مان|ات|ان|ش|ی|ه)$/, ""); if (x === w || x.length < 3) break; w = x; } return w; };
  const words = s => flat(s).split(" ").filter(w => w.length > 1 && !stop.has(w))
    .map(stem);

  const ready = new WeakMap();
  const phrases = f => { if (!ready.has(f)) ready.set(f, [f.q, ...(f.also ? f.also.split("|") : [])].map(p => ({ flat: flat(p), set: new Set(words(p)) }))); return ready.get(f); };

  // نزدیک‌ترین پرسش آماده و میزان شباهت از ۰ تا ۱
  const match = (facts, text) => {
    const whole = flat(text), q = new Set(words(text)); let best = { fact: null, score: 0 };
    for (const fact of facts) for (const p of phrases(fact)) {
      let same = 0; for (const w of q) if (p.set.has(w)) same++;
      const score = whole && whole === p.flat ? 1 : Math.min(.99, same * 2 / (q.size + p.set.size || 1));
      if (score > best.score) best = { fact, score };
    }
    return best;
  };
  Object.assign(ARTA, { normal, flat, words, match });
}
