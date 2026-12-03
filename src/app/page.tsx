"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownRight, ArrowLeft, ArrowUpRight, Bell, CarFront, CheckCircle2, Coffee, Droplets, Fish, Fuel, Gem, MapPin, Mic, Send, Wheat, X, Sparkles, Clock3, ShieldCheck } from "lucide-react";
import { loadCh7alCatalog, type VerifiedPrice } from "@/lib/ch7al-data";

type Item = {
  id: string; name: string; ar: string; unit: string; icon: typeof Fuel;
  tone: string; category: "product" | "service"; description: string;
};
const items: Item[] = [
  { id:"fuel", name:"Gasoil", ar:"الغازوال", unit:"DH / litre", icon:Fuel, tone:"fuel", category:"product", description:"Le prix du gasoil varie selon la station et la ville. Consultez uniquement les observations vérifiées." },
  { id:"gold", name:"Gold 24K", ar:"الذهب", unit:"DH / gramme", icon:Gem, tone:"gold", category:"product", description:"Repère du cours de l'or. Le prix final dépend du poids, du travail et du vendeur." },
  { id:"bread", name:"Bread", ar:"الخبز", unit:"DH / unité", icon:Wheat, tone:"bread", category:"product", description:"Comparez les prix du pain selon le format et le commerce." },
  { id:"sardines", name:"Sardines", ar:"السردين", unit:"DH / kg", icon:Fish, tone:"fish", category:"product", description:"Le prix dépend de la fraîcheur, du port et du marché local." },
  { id:"gas", name:"Butagaz", ar:"بوطا", unit:"DH / bouteille", icon:Fuel, tone:"gas", category:"product", description:"Prix indicatif de la bouteille de gaz domestique. Vérifiez le format et le lieu." },
  { id:"coffee", name:"Coffee", ar:"القهوة", unit:"DH / verre", icon:Coffee, tone:"coffee", category:"product", description:"Le prix varie selon le café et l'établissement." },
  { id:"tomatoes", name:"Tomatoes", ar:"مطيشة", unit:"DH / kg", icon:Wheat, tone:"tomato", category:"product", description:"Le prix des tomates évolue selon la saison et le marché." },
  { id:"olive", name:"Olive Oil", ar:"زيت الزيتون", unit:"DH / litre", icon:Droplets, tone:"olive", category:"product", description:"Le prix dépend de la variété, de la récolte et de la qualité." },
  { id:"eur-mad", name:"EUR / MAD", ar:"اليورو", unit:"DH / euro", icon:Gem, tone:"currency", category:"product", description:"Taux de change à consulter auprès d'une source actualisée." },
  { id:"rental", name:"Car Rental", ar:"كراء السيارات", unit:"DH / day", icon:CarFront, tone:"rental", category:"service", description:"Comparez le tarif journalier, l'assurance, le dépôt de garantie et les conditions de location." }
];

export default function Home() {
  const [active, setActive] = useState<Item | null>(null);
  const [message, setMessage] = useState("");
  const [verifiedPrices, setVerifiedPrices] = useState<Record<string, VerifiedPrice>>({});
  const [catalogStatus, setCatalogStatus] = useState<"loading" | "ready" | "error">("loading");
  const [slide, setSlide] = useState(1);
  useEffect(() => {
    let mounted = true;
    loadCh7alCatalog().then(({ latestPrices }) => {
      if (mounted) { setVerifiedPrices(latestPrices); setCatalogStatus("ready"); }
    }).catch(() => { if (mounted) setCatalogStatus("error"); });
    return () => { mounted = false; };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setActive(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const rental = items.find(item => item.id === "rental")!;
  const activePrice = active ? verifiedPrices[active.id] : undefined;
  const formatPrice = (id: string) => verifiedPrices[id] ? new Intl.NumberFormat("fr-MA", { maximumFractionDigits: 2 }).format(verifiedPrices[id].amount) : "—";
  const visibleItems = useMemo(() => items.slice(0, 9), []);
  return <main className="ch7al-scene">
    <div className="souk-backdrop" aria-hidden="true">
      <div className="souk-lights"/><div className="souk-lantern lantern-left"/><div className="souk-lantern lantern-right"/>
      <div className="souk-stall stall-left"/><div className="souk-stall stall-right"/><div className="souk-ground"/>
    </div>
    <div className="scene-vignette"/>
    <div className="phone-stage">
      <div className="phone-shell">
        <div className="phone-screen">
          <div className="phone-status"><span>9:41</span><span className="status-icons">●  ▮▮  ▰</span></div>
          <header className="ch7al-header">
            <div className="ch7al-brand-seal"><span>✦</span></div>
            <div className="ch7al-wordmark"><strong>CH7AL</strong><small>PAY WHAT LOCAL PAYS</small></div>
            <span className="dh-token">DH</span>
            <button className="phone-lang" aria-label="Langue">FR⌄</button>
          </header>
          <div className="phone-intro"><span className="intro-kicker">✧ LE MAROC, AU JUSTE PRIX ✧</span><h1>Know the <em>local price.</em></h1><p>Les bons repères, partout au Maroc.</p></div>
          <div className="market-strip"><span>PRIX DU QUOTIDIEN</span><span className={catalogStatus === "ready" ? "live-state" : "live-state pending"}><i/> {catalogStatus === "ready" ? "DONNÉES VÉRIFIÉES" : catalogStatus === "error" ? "HORS LIGNE" : "ACTUALISATION"}</span></div>
          <div className="card-carousel">
            <button className="carousel-nudge" onClick={() => setSlide((slide + 3) % 4)} aria-label="Défiler vers la gauche">‹</button>
            <div className="trading-grid">
              {visibleItems.map((item, index) => {
                const Icon = item.icon;
                const price = verifiedPrices[item.id];
                return <button key={item.id} className={`trading-card tone-${item.tone}`} onClick={() => setActive(item)} style={{"--card-order": index} as React.CSSProperties}>
                  <span className="trading-corner corner-tl"/><span className="trading-corner corner-br"/>
                  <span className="trading-icon"><Icon size={22}/></span>
                  <span className="trading-name">{item.name}</span>
                  <strong className="trading-price">{formatPrice(item.id)}<small>{price ? " DH" : ""}</small></strong>
                  <span className="trading-unit">{item.unit}</span>
                  <span className="trading-foot">{price?.city || (price ? "✓ VERIFIED" : "NOT YET LISTED")}</span>
                  <span className="trading-shine"/>
                </button>;
              })}
            </div>
          </div>
          <div className="carousel-pagination" aria-label="Pagination">
            {[0,1,2,3].map(dot => <button key={dot} className={slide === dot ? "page-dot active" : "page-dot"} onClick={() => setSlide(dot)} aria-label={`Page ${dot+1}`}/>)}
          </div>
          <button className="rental-shortcut" onClick={() => setActive(rental)}><CarFront size={15}/><span>Comparer les prix de location de voiture</span><span>›</span></button>
          <div className="chat-composer">
            <button className="voice-button" aria-label="Microphone"><Mic size={18}/></button>
            <input value={message} onChange={e => setMessage(e.target.value)} onKeyDown={e => { if(e.key === "Enter" && message.trim()) { setActive(rental); setMessage(""); } }} placeholder="Ask anything about local prices…"/>
            <button className="send-button" onClick={() => { if(message.trim()) { setActive(rental); setMessage(""); } }} aria-label="Envoyer"><Send size={16}/></button>
          </div>
          <div className="home-indicator"/>
        </div>
      </div>
      <div className="phone-reflection"/>
    </div>
    <div className="scene-caption"><span>CH7AL</span><i/> THE LOCAL PRICE COMPANION <i/><span>MAROC</span></div>
    <div className={active ? "focus-scrim visible" : "focus-scrim"} onClick={() => setActive(null)}/>
    {active && <section className="price-focus-card" role="dialog" aria-modal="true" aria-label={active.name}>
      <button className="focus-close" onClick={() => setActive(null)} aria-label="Fermer"><X size={19}/></button>
      <div className="focus-car-art"><div className="car-glow"/><CarFront size={76}/></div>
      <div className="focus-topline"><span className="fair-pill"><ShieldCheck size={12}/> LOCAL FAIR PRICE</span><span className="focus-category">{active.category === "service" ? "SERVICE" : "PRODUCT"}</span></div>
      <div className="focus-title">{active.name.toUpperCase()} <span>•</span> <strong>{formatPrice(active.id)} {activePrice ? "DH" : ""}{active.id === "rental" ? "/day" : ""}</strong></div>
      <p className="focus-ar" lang="ar">{active.ar}</p>
      <p className="focus-description">{active.description}</p>
      <div className="focus-range"><span>LOCAL PRICE</span><strong>{activePrice ? `${formatPrice(active.id)} DH` : "No verified quote yet"}</strong><small>{activePrice?.city || "Aucune ville confirmée"}</small></div>
      <div className="tourist-warning"><Sparkles size={14}/> Comparez toujours les conditions et les frais supplémentaires.</div>
      <div className="agency-box"><strong>PRICE CHECKLIST</strong><span>✓ Tarif journalier clairement affiché</span><span>✓ Assurance et kilométrage précisés</span><span>✓ Dépôt de garantie confirmé par écrit</span></div>
      <div className="focus-actions"><button className="ask-button" onClick={() => { setActive(null); document.querySelector<HTMLInputElement>(".chat-composer input")?.focus(); }}>Ask Ch7al</button><button className="alert-button" onClick={() => setActive(null)}><Bell size={15}/> Set Alert</button></div>
      <div className="focus-source"><CheckCircle2 size={13}/> {activePrice ? `Verified observation · ${new Date(activePrice.observed_at).toLocaleDateString("fr-MA")}` : "Verified community prices only — no invented figures."}</div>
    </section>}
  </main>;
}
