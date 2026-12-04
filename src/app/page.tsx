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

  const [activeCategory, setActiveCategory] = useState("all");
  const [sortMode, setSortMode] = useState("default");
  const categoryFor = (item: CatalogItem) => {
    const key = normalize(item.slug + " " + item.name_fr + " " + (item.name_ar || ""));
    if (/phone|smartphone|mobile|هاتف/.test(key)) return "phones";
    if (/fuel|gasoil|diesel|gas|butane|petrol|carburant|غاز|وقود/.test(key)) return "fuel";
    if (/restaurant|meal|food|bread|sardine|coffee|olive|tomato|fruit|vegetable|egg|fish|meat|خبز|سمك|قهوة|زيت|طماطم/.test(key)) return "food";
    return "grocery";
  };
  const categories = [
    { id: "all", label: "All" },
    { id: "fuel", label: "Fuel & Gas" },
    { id: "food", label: "Food & Meals" },
    { id: "grocery", label: "Groceries" },
    { id: "phones", label: "Phones" }
  ];
  const visibleItems = useMemo(() => {
    let list = catalog.filter((item) => activeCategory === "all" || categoryFor(item) === activeCategory);
    if (sortMode === "lowest") list = [...list].sort((a,b) => {
      const av = prices[a.slug]?.amount ?? ranges[a.slug]?.min_amount ?? Number.POSITIVE_INFINITY;
      const bv = prices[b.slug]?.amount ?? ranges[b.slug]?.min_amount ?? Number.POSITIVE_INFINITY;
      return av - bv;
    });
    return list;
  }, [catalog, activeCategory, sortMode, prices, ranges]);
  const tickerItems = catalog.filter((item) => prices[item.slug] || ranges[item.slug]).slice(0, 8);

  return (
    <main className="market-app">
      <div className="market-ticker"><strong>PAY WHAT LOCAL PAYS</strong><div className="ticker-track">{tickerItems.length ? tickerItems.map((item) => <span key={item.id}>• &nbsp;{item.name_fr.toUpperCase()}: <b>{prices[item.slug] ? formatPrice(prices[item.slug]) : formatAmount(ranges[item.slug].min_amount) + "–" + formatAmount(ranges[item.slug].max_amount)} DH</b></span>) : <span>• &nbsp; MOROCCO LOCAL PRICE GUIDE &nbsp; • &nbsp; PRICES FROM VERIFIED LOCAL DATA</span>}</div></div>
      <header className="market-header">
        <a className="market-brand" href="/" aria-label="CH7AL home">
          <span className="market-logo"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" strokeWidth="2.2"/><circle cx="32" cy="32" r="23" fill="none" stroke="currentColor" strokeWidth="1"/><path d="M32 12 37 25 51 25 40 34 44 48 32 40 20 48 24 34 13 25 27 25Z" fill="none" stroke="currentColor" strokeWidth="2"/><circle cx="32" cy="32" r="5" fill="currentColor"/></svg></span>
          <strong>CH7AL</strong><span className="market-dh">DH</span>
        </a>
        <p className="market-slogan">PAY WHAT LOCAL PAYS</p>
        <button className="language-pill" type="button" onClick={() => setInput(input ? "" : "مرحبا")}>EN / دارجة</button>
      </header>
      <nav className="category-nav" aria-label="Product categories">
        {categories.map((category) => <button key={category.id} className={activeCategory === category.id ? "category-pill active" : "category-pill"} onClick={() => setActiveCategory(category.id)}>{category.label}</button>)}
      </nav>
      <section className="market-content">
        <div className="ad-slot"><span>AD</span><strong>Adsterra Top Banner Slot</strong><small>Banner Slot</small></div>
        {messages.length > 0 && <div className="market-chat-history">
          {messages.slice(-4).map((message) => <div key={message.id} className={message.role === "user" ? "history-user" : "history-answer"}><b>{message.role === "user" ? "You" : "CH7AL"}</b><p>{message.text}</p>{message.results?.map(({item,price,range}) => <div className="history-price" key={item.id}><span>{item.name_fr}</span><strong>{price ? formatPrice(price)+" DH" : range ? formatAmount(range.min_amount)+" – "+formatAmount(range.max_amount)+" DH" : "À confirmer"}</strong></div>)}{message.contacts?.map((contact) => <div className="history-price" key={contact.source_record_id}><span>{contact.name_ar}</span><strong>{contact.phone || "—"}</strong></div>)}</div>)}
        </div>}
        <div className="catalog-heading"><h1>Morocco Local Price Guide</h1><select aria-label="Sort products" value={sortMode} onChange={(event) => setSortMode(event.target.value)}><option value="default">Default Order</option><option value="lowest">Lowest Price</option></select></div>
        {status === "loading" && <p className="catalog-state">Loading local price database…</p>}
        {status === "error" && <p className="catalog-state">Unable to connect to the CH7AL database.</p>}
        {status === "ready" && <div className="product-grid">
          {visibleItems.map((item) => {
            const price = prices[item.slug]; const range = ranges[item.slug];
            return <button className="product-card" key={item.id} onClick={() => sendQuestion("شحال ثمن "+item.name_fr+"؟")}>
              <div className="product-photo"><img src={photoForItem(item)} alt={item.name_fr} loading="lazy"/><span className="unit-chip">{item.unit_fr || "unit"}</span></div>
              <div className="product-card-copy"><strong>{item.name_fr}</strong><b className="product-price">{price ? formatPrice(price)+" DH" : range ? formatAmount(range.min_amount)+" – "+formatAmount(range.max_amount)+" DH" : "À confirmer"}</b>{price && <small>Verified · {price.city || "Morocco"}</small>}{range && !price && <small>Indicative reference range</small>}</div>
            </button>;
          })}
          {!visibleItems.length && <p className="catalog-state">No products in this category yet.</p>}
        </div>}
      </section>
      <div className="market-composer-wrap">
        <form className="market-composer" onSubmit={handleSubmit}>
          <button className="market-search-icon" type="button" aria-label="Search" onClick={() => document.querySelector<HTMLInputElement>(".market-composer input")?.focus()}><Search size={21}/></button>
          <input value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={handleKeyDown} placeholder="Search gasoil, tajine, tomatoes… / سول على الثمن" aria-label="Search local prices"/>
          <button className="sos-button" type="button" onClick={() => sendQuestion("أرقام الطوارئ والشرطة والإسعاف")}>SOS</button>
          <button className="wa-button" type="button" onClick={() => sendQuestion("رقم واتساب التواصل")}>WA</button>
          <button className="market-send" type="submit" disabled={!input.trim() || sending}>Send <ArrowUp size={17}/></button>
        </form>
        <p className="market-disclaimer">CH7AL · Local prices across Morocco. Indicative ranges are not guaranteed offers.</p>
      </div>
    </main>
  );\n}\n