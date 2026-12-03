"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { ArrowUp, Check, MessageCircle, Search, ShieldCheck } from "lucide-react";
import { loadCh7alCatalog, type ReferenceRange, type ServiceContact, type VerifiedPrice } from "@/lib/ch7al-data";

type CatalogItem = {
  id: string; slug: string; name_fr: string; name_ar: string | null;
  unit_fr: string | null; description_fr: string | null; category_id: string | null;
};
type PriceResult = { item: CatalogItem; price?: VerifiedPrice; range?: ReferenceRange };
type ChatMessage = { id: number; role: "user" | "assistant"; text: string; results?: PriceResult[]; contacts?: ServiceContact[] };

const productPhotos: Record<string, string> = {
  tomatoes: "https://images.pexels.com/photos/35482670/pexels-photo-35482670.jpeg?auto=compress&cs=tinysrgb&w=900",
  fruit: "https://images.pexels.com/photos/15511985/pexels-photo-15511985.jpeg?auto=compress&cs=tinysrgb&w=900",
  gas: "https://commons.wikimedia.org/wiki/Special:FilePath/Bombonas.jpg?width=900",
  olive: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=900&q=85",
  sardines: "https://images.unsplash.com/photo-1510130387422-82bed34b37e9?auto=format&fit=crop&w=900&q=85",
  bread: "https://images.pexels.com/photos/30478768/pexels-photo-30478768.jpeg?auto=compress&cs=tinysrgb&w=900",
  coffee: "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=900&q=85",
  fuel: "https://images.pexels.com/photos/16725456/pexels-photo-16725456.jpeg?auto=compress&cs=tinysrgb&w=900",
  gold: "https://images.unsplash.com/photo-1610375461246-83df859d849d?auto=format&fit=crop&w=900&q=85",
  rental: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=900&q=85",
  "eur-mad": "https://images.unsplash.com/photo-1561414927-6d86591d0c4f?auto=format&fit=crop&w=900&q=85"
};
const photoFallback = productPhotos.fruit;
function photoForItem(item: CatalogItem) {
  if (productPhotos[item.slug]) return productPhotos[item.slug];
  const key = normalize(item.slug + " " + item.name_fr + " " + (item.name_ar || ""));
  if (/fruit|orange|banane|banana|pomme|apple|تفاح|موز|برتقال/.test(key)) return productPhotos.fruit;
  if (/legume|vegetable|tomate|potato|carotte|بطاطس|جزر|مطيشة/.test(key)) return productPhotos.tomatoes;
  return photoFallback;
}
const quickQuestions = [
  { label: "الخضر والفواكه", query: "شحال ثمن البرتقال؟", slug: "fruit" },
  { label: "الوقود والغاز", query: "شحال ثمن الغازوال؟", slug: "fuel" },
  { label: "الكراء والسكن", query: "شحال ثمن كراء سيارة؟", slug: "rental" },
  { label: "المواد الأساسية", query: "شحال ثمن الخبز؟", slug: "bread" },
  { label: "السمك والبحر", query: "شحال ثمن السردين؟", slug: "sardines" },
  { label: "الذهب والمعادن", query: "شحال ثمن الذهب؟", slug: "gold" }
];
const normalize = (value: string) => value.toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[؟?،,.:;!]/g, " ").trim();
const stopWords = new Set(["ch7al", "chhal", "combien", "prix", "price", "de", "du", "la", "le", "les", "des", "pour", "au", "en", "maroc", "f", "fi", "ثمن", "شحال", "بشحال", "ديال", "في", "ف", "واش", "هو", "هي"]);

function findMatches(question: string, items: CatalogItem[]): CatalogItem[] {
  const q = normalize(question);
  const aliases: Record<string, string[]> = {
    gas: ["gaz", "butane", "bouteille", "bonbonne", "بوطة", "بوطا", "الغاز", "قنينة"],
    tomatoes: ["tomate", "tomates", "maticha", "مطيشة", "طماطم"],
    sardines: ["sardine", "sardines", "sardin", "السردين", "سردين"],
    bread: ["pain", "khobz", "خبز", "الخبز"],
    fuel: ["gasoil", "diesel", "carburant", "mazot", "مازوط", "الغازوال"],
    olive: ["huile olive", "huile d olive", "zit zitoun", "زيت الزيتون", "زيت"],
    coffee: ["cafe", "قهوة", "القهوة"],
    gold: ["or", "gold", "ذهب", "الذهب"],
    rental: ["location voiture", "كراء السيارات", "كراء طوموبيل"]
  };
  const tokens = q.split(/\s+/).filter((token) => token.length > 1 && !stopWords.has(token));
  const scored = items.map((item) => {
    const slug = normalize(item.slug);
    const name = normalize(item.name_fr || "");
    const arabic = item.name_ar || "";
    const alias = (aliases[item.slug] || []).map(normalize);
    let score = 0;
    if (q.includes(name) || q.includes(slug)) score += 8;
    if (arabic && question.includes(arabic)) score += 8;
    for (const word of tokens) {
      if (name.includes(word) || slug.includes(word) || arabic.includes(word)) score += 3;
      if (alias.some((entry) => entry.includes(word) || word.includes(entry))) score += 4;
    }
    if (aliases[item.slug]?.some((entry) => q.includes(normalize(entry)))) score += 7;
    return { item, score };
  }).filter((entry) => entry.score > 0).sort((a, b) => b.score - a.score);
  if (!scored.length) return [];
  const topScore = scored[0].score;
  return scored.filter((entry) => entry.score >= Math.max(3, topScore - 2)).slice(0, 3).map((entry) => entry.item);
}

function findContactMatches(question: string, contacts: ServiceContact[]): ServiceContact[] {
  const q = normalize(question);
  const aliases: Record<string, string[]> = {
    emergency: ["طوارئ", "الطوارئ", "استعجال", "نجدة", "urgence"],
    police: ["شرطة", "البوليس", "بوليس", "الأمن", "امن", "police"],
    gendarmerie: ["الدرك", "درك", "gendarmerie"],
    ambulance: ["اسعاف", "الإسعاف", "طبي", "طبية", "ambulance", "samu"],
    fire: ["حريق", "إطفاء", "مطافي", "الوقاية المدنية"],
    poison: ["تسمم", "السموم", "دواء", "poison"],
    cnss: ["cnss", "الضمان", "الاجتماعي"],
    tax: ["ضرائب", "الضريبة", "dgi"],
    train: ["قطار", "القطارات", "oncf", "البراق"],
    telecom: ["اتصالات", "اتصالات المغرب", "اورنج", "orange", "انوي", "inwi"]
  };
  const terms = [...new Set([
    ...q.split(/\s+/).filter((token) => token.length > 1 && !stopWords.has(token)),
    ...Object.values(aliases).flat().filter((alias) => q.includes(normalize(alias))).map(normalize)
  ])];
  return contacts.map((contact) => {
    const haystack = normalize([contact.name_ar, contact.name_fr || "", contact.note_ar || "", contact.subcategory_slug].join(" "));
    let score = 0;
    if (q.includes(normalize(contact.name_ar))) score += 10;
    for (const term of terms) if (haystack.includes(term)) score += 3;
    if (contact.phone && q.includes(contact.phone)) score += 12;
    return { contact, score };
  }).filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((entry) => entry.contact);
}

export default function Home() {
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [prices, setPrices] = useState<Record<string, VerifiedPrice>>({});
  const [ranges, setRanges] = useState<Record<string, ReferenceRange>>({});
  const [contacts, setContacts] = useState<ServiceContact[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    loadCh7alCatalog().then(({ items, latestPrices, latestRanges, contacts: serviceContacts }) => {
      if (!mounted) return;
      setCatalog(items as CatalogItem[]);
      setPrices(latestPrices);
      setRanges(latestRanges);
      setContacts(serviceContacts);
      setStatus("ready");
    }).catch(() => { if (mounted) setStatus("error"); });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  const verifiedCount = useMemo(() => Object.keys(prices).length, [prices]);
  const sendQuestion = (value: string) => {
    const question = value.trim();
    if (!question || sending) return;
    setInput("");
    setMessages((current) => [...current, { id: Date.now(), role: "user", text: question }]);
    setSending(true);
    window.setTimeout(() => {
      const matches = findMatches(question, catalog);
      const serviceMatches = findContactMatches(question, contacts);
      const results = matches.map((item) => ({ item, price: prices[item.slug], range: ranges[item.slug] }));
      let answer = "";
      if (status === "loading") answer = "كنحمّل دابا آخر المعطيات. عاود جرّب بعد لحظات.";
      else if (status === "error") answer = "ما قدرتش نتاصل بقاعدة بيانات CH7AL دابا. جرّب من جديد بعد شوية.";
      else if (!matches.length && !serviceMatches.length) answer = "ما لقيتش هاد المعلومة فقاعدة بيانات CH7AL حالياً. جرّب صياغة أخرى أو اسم أكثر تحديداً.";
      else if (!matches.length && serviceMatches.length) answer = "لقيت ليك معلومات التواصل المسجلة فقاعدة البيانات. تأكد من الرقم قبل الاتصال فالحالات غير المستعجلة.";
      else if (results.every((result) => !result.price && !result.range)) answer = "لقيت المنتوج فقاعدة CH7AL، ولكن مازال ما عندناش عليه سعر موثّق أو نطاق مرجعي منشور. ما غاديش نعطيك رقم غير مؤكد.";
      else if (results.every((result) => !result.price)) answer = "ها النطاقات المرجعية المنشورة حالياً. هي مؤشرات تقريبية وقد تختلف حسب المدينة والجودة والمحل، وماشي عرض ثمن مضمون.";
      else answer = "ها آخر الأثمنة المرصودة والموثّقة. الثمن مرتبط بالمدينة وتاريخ الرصد وممكن يتبدل من محل لآخر.";
      setMessages((current) => [...current, { id: Date.now() + 1, role: "assistant", text: answer, results, contacts: serviceMatches }]);
      setSending(false);
    }, 180);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); sendQuestion(input); };
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendQuestion(input); }
  };
  const formatPrice = (price?: VerifiedPrice) => price ? new Intl.NumberFormat("fr-MA", { maximumFractionDigits: 2 }).format(price.amount) : null;
  const formatAmount = (value: number) => new Intl.NumberFormat("fr-MA", { maximumFractionDigits: 2 }).format(Number(value));
  const formatDate = (value: string) => new Date(value).toLocaleDateString("fr-MA");

  return (
    <main className="chat-app">
      <header className="chat-header">
        <a className="chat-brand" href="/" aria-label="CH7AL accueil">
          <svg className="brand-emblem" viewBox="0 0 48 48" role="img" aria-label="CH7AL">
            <rect x="1" y="1" width="46" height="46" rx="14" fill="#173c32"/>
            <path d="M31.7 15.2a13.1 13.1 0 1 0 1.1 16.1" fill="none" stroke="#d9ef75" strokeWidth="4.2" strokeLinecap="round"/>
            <path d="M17 25.2h13.5M25.5 19.2l6 6-6 6" fill="none" stroke="#fffdf6" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="34.5" cy="12.5" r="3" fill="#d9ef75"/>
          </svg>
          <span className="brand-copy"><strong>CH7AL</strong><small>PRICE INTELLIGENCE</small></span>
        </a>
        <p>Pay what locals pay.</p>
      </header>
      <section className="chat-workspace" aria-label="Assistant CH7AL">
        <div className={messages.length ? "conversation has-messages" : "conversation"} ref={scrollRef}>
          {messages.length === 0 ? (
            <div className="welcome-screen">
              <span className="welcome-eyebrow">PRIX LOCAUX · DONNÉES VÉRIFIÉES</span>
              <h1>شحال كيسوى؟</h1>
              <p>سول على ثمن أي حاجة فالمغرب. كنقلبو فقاعدة بيانات محلية، وكنبيّنو غير الأثمنة اللي عندها مصدر وتاريخ.</p>
              <div className="quick-questions">
                {quickQuestions.map((question) => <button key={question.slug} className="quick-question" onClick={() => sendQuestion(question.query)}>
                  <img src={productPhotos[question.slug] || photoFallback} alt="" loading="lazy"/>
                  <span>{question.label}</span><small>اكتشف الثمن <b>↗</b></small>
                </button>)}
              </div>
              <div className="welcome-footnote"><ShieldCheck size={14}/> الأثمنة غير الموثّقة ما كنظهروهاش كحقائق.</div>
            </div>
          ) : (
            <div className="message-list">
              {messages.map((message) => (
                <article className={message.role === "user" ? "message-row user-message" : "message-row assistant-message"} key={message.id}>
                  {message.role === "assistant" && <div className="assistant-avatar">ش</div>}
                  <div className="message-content">
                    <div className="message-bubble">{message.text}</div>
                    {message.results && message.results.length > 0 && <div className="chat-results">
                      {message.results.map(({ item, price, range }) => <div className="chat-result" key={item.id}>
                        <img src={photoForItem(item)} alt={item.name_fr} loading="lazy"/>
                        <div className="chat-result-info"><strong>{item.name_fr}</strong>{item.name_ar && <span lang="ar" dir="rtl">{item.name_ar}</span>}<small>{item.unit_fr || "Unité non précisée"}</small></div>
                        <div className="chat-result-price">
                          {price ? <><strong>{formatPrice(price)} <small>DH</small></strong><span><Check size={11}/> Vérifié</span></> : range ? <><strong>{formatAmount(range.min_amount)}–{formatAmount(range.max_amount)} <small>DH</small></strong><span className="range-tag">Fourchette indicative</span></> : <strong className="no-price">À confirmer</strong>}
                          {price && <small className="result-city">{[price.city || "Maroc", formatDate(price.observed_at), price.source_label].filter(Boolean).join(" · ")}</small>}
                          {range && !price && <small className="result-city">{[range.city, range.region, range.note_ar].filter(Boolean).join(" · ")}</small>}
                        </div>
                      </div>)}
                      {message.results.some((result) => result.price) && <div className="result-source"><ShieldCheck size={13}/> Prix issu d'un relevé vérifié. Consulte la date et la source affichées.</div>}
                      {message.results.some((result) => result.range && !result.price) && <div className="result-source range-source">Fourchettes indicatives publiées dans la base CH7AL — elles ne remplacent pas un relevé local récent.</div>}
                    </div>}
                    {message.contacts && message.contacts.length > 0 && <div className="chat-contacts">
                      {message.contacts.map((contact) => {
                        const safePhone = contact.phone?.replace(/[^\d+]/g, "");
                        const safeWhatsApp = contact.whatsapp_url?.startsWith("https://wa.me/") ? contact.whatsapp_url : null;
                        return <div className="chat-contact" key={contact.source_record_id}>
                          <div className="contact-copy"><strong>{contact.name_ar}</strong>{contact.note_ar && <small>{contact.note_ar}</small>}</div>
                          <div className="contact-actions">
                            {safePhone && <a href={`tel:${safePhone}`}>اتصال <b>{contact.phone}</b></a>}
                            {safeWhatsApp && <a href={safeWhatsApp} target="_blank" rel="noreferrer">WhatsApp</a>}
                          </div>
                        </div>;
                      })}
                    </div>}
                  </div>
                </article>
              ))}
              {sending && <div className="message-row assistant-message"><div className="assistant-avatar">ش</div><div className="typing-indicator"><i/><i/><i/></div></div>}
            </div>
          )}
        </div>
        <div className="composer-area">
          {messages.length > 0 && <div className="composer-hint"><span className={status === "ready" ? "status-dot ready" : "status-dot"}/>{status === "ready" ? verifiedCount + " relevé(s) de prix vérifié(s) disponibles" : status === "error" ? "Connexion aux prix indisponible" : "Synchronisation des prix…"}</div>}
          <form className="chat-composer" onSubmit={handleSubmit}>
            <Search size={19} className="composer-search-icon"/>
            <input value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={handleKeyDown} placeholder="سول على الثمن… / Rechercher un prix" aria-label="Votre question sur les prix"/>
            <button type="submit" disabled={!input.trim() || sending} aria-label="Envoyer la question"><ArrowUp size={19}/></button>
          </form>
          <p className="composer-disclaimer">CH7AL كيعرض غير الأثمنة المتوفرة فقاعدة البيانات. ماشي كل الأثمنة كتكون متاحة فكل مدينة.</p>
        </div>
      </section>
    </main>
  );
}
