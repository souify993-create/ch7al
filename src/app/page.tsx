"use client";

import { useEffect, useState } from "react";
import { ArrowDownRight, ArrowLeft, ArrowUpRight, Flame, Gem, Fuel, Wheat, Fish, Coffee, CarFront, Droplets, Search, MapPin, X, Sparkles, TrendingUp, Clock3 } from "lucide-react";\nimport { loadCh7alCatalog, type VerifiedPrice } from "@/lib/ch7al-data";

type Item = {
  id: string; name: string; ar: string; price: string; unit: string; change: string;
  trend: "up" | "down" | "steady"; icon: typeof Flame; color: string; note: string;
  detail: string; source: string;
};
const items: Item[] = [
  { id:"fuel", name:"GasOil", ar:"الغازوال", price:"13.20", unit:"DH / litre", change:"+0.20", trend:"up", icon:Fuel, color:"amber", note:"Prix indicatif", detail:"Suivez les variations du carburant près de chez vous et comparez les stations.", source:"Donnée illustrative — à vérifier" },
  { id:"gold", name:"Or 18K", ar:"الذهب", price:"690", unit:"DH / gramme", change:"+1.4%", trend:"up", icon:Gem, color:"gold", note:"Marché", detail:"Repère indicatif pour l'or 18 carats. Le prix réel varie selon le bijoutier et la finition.", source:"Donnée illustrative — à vérifier" },
  { id:"bread", name:"Pain", ar:"الخبز", price:"1.50", unit:"DH / unité", change:"Stable", trend:"steady", icon:Wheat, color:"sand", note:"Prix quotidien", detail:"Le prix peut varier selon le poids, la boulangerie et la ville.", source:"Donnée illustrative — à vérifier" },
  { id:"gas", name:"Gaz butane", ar:"بوطا", price:"50", unit:"DH / bouteille", change:"Stable", trend:"steady", icon:Flame, color:"red", note:"Bouteille 12 kg", detail:"Repère indicatif pour une bouteille domestique de 12 kg.", source:"Donnée illustrative — à vérifier" },
  { id:"sardines", name:"Sardines", ar:"السردين", price:"18", unit:"DH / kg", change:"−2 DH", trend:"down", icon:Fish, color:"ocean", note:"Marché", detail:"Le prix dépend de la fraîcheur, du port et du marché local.", source:"Donnée illustrative — à vérifier" },
  { id:"coffee", name:"Café", ar:"القهوة", price:"16", unit:"DH / 250 g", change:"+0.50", trend:"up", icon:Coffee, color:"coffee", note:"Commerce", detail:"Prix indicatif pour un paquet de café courant.", source:"Donnée illustrative — à vérifier" },
  { id:"olive", name:"Huile d'olive", ar:"زيت الزيتون", price:"85", unit:"DH / litre", change:"Stable", trend:"steady", icon:Droplets, color:"green", note:"Produit local", detail:"Le prix dépend de la variété, de la récolte et de la qualité.", source:"Donnée illustrative — à vérifier" },
  { id:"rental", name:"Location voiture", ar:"كراء السيارات", price:"250", unit:"DH / jour", change:"Dès", trend:"steady", icon:CarFront, color:"violet", note:"Service", detail:"Tarif de départ illustratif. Comparez les agences, assurances et conditions.", source:"Donnée illustrative — à vérifier" }
];

export default function Home() {
  const [active, setActive] = useState<Item | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Tout");
  const [verifiedPrices, setVerifiedPrices] = useState<Record<string, VerifiedPrice>>({});
  const [catalogStatus, setCatalogStatus] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    let mounted = true;
    loadCh7alCatalog()
      .then(({ latestPrices }) => {
        if (mounted) { setVerifiedPrices(latestPrices); setCatalogStatus("ready"); }
      })
      .catch(() => { if (mounted) setCatalogStatus("error"); });
    return () => { mounted = false; };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setActive(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const visible = items.filter(x => (category === "Tout" || (category === "Produits" ? x.id !== "rental" : x.id === "rental")) && (x.name.toLowerCase().includes(query.toLowerCase()) || x.ar.includes(query)));
  return <main className={active ? "app has-active" : "app"}>
    <div className="ambient ambient-one" /><div className="ambient ambient-two" />
    <header className="topbar">
      <a className="brand" href="#"><span className="brand-mark">ش</span><span><b>CH7AL</b><small>شحال كاين؟</small></span></a>
      <div className="location"><MapPin size={14}/><span>Maroc</span><span className="location-dot"/></div>
      <button className="lang">FR <span>⌄</span></button>
    </header>
    <section className="hero">
      <div className="eyebrow"><span/> LE MAROC AU QUOTIDIEN <span/></div>
      <h1>La vie a un prix.<br/><em>Connaissez-le.</em></h1>
      <p>Les prix du quotidien, les bons repères, au même endroit.</p>
      <div className="searchbox"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Rechercher un produit, un service..."/><kbd>⌘ K</kbd></div>
    </section>
    <section className="market">
      <div className="section-head"><div><span className="section-kicker">LE BAROMÈTRE</span><h2>Les essentiels</h2></div><span className="updated"><span/> Repères indicatifs</span></div>
      <div className="filters">{["Tout","Produits","Services"].map(c=><button key={c} onClick={()=>setCategory(c)} className={category===c?"filter selected":"filter"}>{c}</button>)}</div>
      <div className="grid">{visible.map((item,i)=>{const Icon=item.icon; return <button key={item.id} className={`price-card ${item.color} ${active?.id===item.id?"chosen":""}`} style={{"--delay":`${i*55}ms`} as React.CSSProperties} onClick={()=>setActive(item)}>
        <div className="card-top"><span className="card-icon"><Icon size={19}/></span><span className="card-ar" lang="ar">{item.ar}</span></div>
        <div className="card-label">{item.name}</div><div className="price"><strong>{verifiedPrices[item.id] ? new Intl.NumberFormat("fr-MA", { maximumFractionDigits: 2 }).format(verifiedPrices[item.id].amount) : "—"}</strong>{verifiedPrices[item.id] && <span>DH</span>}</div>
        <div className="card-bottom"><span>{item.unit}</span><span className={item.trend==="up"?"change up":item.trend==="down"?"change down":"change"}>{item.trend==="up"?<ArrowUpRight size={13}/>:item.trend==="down"?<ArrowDownRight size={13}/>:<span className="stable-dot"/>}{verifiedPrices[item.id] ? (verifiedPrices[item.id].city || "Vérifié") : "Non coté"}</span></div>
        <span className="card-glint"/>
      </button>})}</div>
      {visible.length===0 && <div className="empty">Aucun résultat pour « {query} ».</div>}
    </section>
    <footer><span>© CH7AL 2026</span><span>Fait avec <b>♥</b> au Maroc</span><span className="footer-status"><i/> {catalogStatus === "loading" ? "Chargement du catalogue" : catalogStatus === "error" ? "Connexion indisponible" : "Prix vérifiés uniquement"}</span></footer>
    <div className={active?"focus-layer open":"focus-layer"} onClick={()=>setActive(null)} aria-hidden={!active}/>
    {active && <section className="detail-panel" role="dialog" aria-modal="true" aria-label={active.name}>
      <button className="close" onClick={()=>setActive(null)} aria-label="Fermer"><X size={19}/></button>
      <div className={`detail-orb ${active.color}`}>{(()=>{const I=active.icon; return <I size={36}/>})()}</div>
      <div className="detail-kicker"><Sparkles size={13}/> FICHE PRODUIT</div>
      <h2>{active.name} <span lang="ar">{active.ar}</span></h2>
      <div className="detail-price"><strong>{verifiedPrices[active.id] ? new Intl.NumberFormat("fr-MA", { maximumFractionDigits: 2 }).format(verifiedPrices[active.id].amount) : "—"}</strong>{verifiedPrices[active.id] && <span>DH</span>}</div><p className="detail-unit">{active.unit}{verifiedPrices[active.id]?.city ? ` · ${verifiedPrices[active.id].city}` : ""}</p>
      <div className="detail-divider"/>
      <p className="detail-description">{active.detail}</p>
      <div className="detail-meta"><span><Clock3 size={14}/> {verifiedPrices[active.id] ? new Date(verifiedPrices[active.id].observed_at).toLocaleDateString("fr-MA") : "Aucune cotation vérifiée"}</span><span><TrendingUp size={14}/> {active.note}</span></div>
      <div className="source-note"><i/> {verifiedPrices[active.id] ? (verifiedPrices[active.id].source_label || "Observation vérifiée") : "Les prix apparaîtront après validation d’une observation."}</div>
      <button className="back-button" onClick={()=>setActive(null)}><ArrowLeft size={16}/> Retour aux essentiels</button>
    </section>}
  </main>;
}