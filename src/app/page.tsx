"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, CheckCircle2, ChevronDown, Clock3, Coffee, Droplets, Fish, Fuel, Gem, Search, ShieldCheck, Wheat, X, CarFront, Package } from "lucide-react";
import { loadCh7alCatalog, type VerifiedPrice } from "@/lib/ch7al-data";

type Item = {
  id: string; name: string; ar: string; unit: string; icon: typeof Fuel;
  category: "Essentiels" | "Alimentation" | "Marché" | "Services";
  description: string;
};
const items: Item[] = [
  { id:"fuel", name:"Gasoil", ar:"الغازوال", unit:"DH / litre", icon:Fuel, category:"Essentiels", description:"Le prix du gasoil peut varier selon la station et la ville. Comparez les relevés récents avant de faire le plein." },
  { id:"gas", name:"Butane", ar:"قنينة الغاز", unit:"DH / bouteille", icon:Package, category:"Essentiels", description:"Le prix dépend du format de la bouteille et du point de vente." },
  { id:"bread", name:"Pain", ar:"الخبز", unit:"DH / unité", icon:Wheat, category:"Alimentation", description:"Comparez les prix selon le format, le quartier et le type de commerce." },
  { id:"coffee", name:"Café", ar:"القهوة", unit:"DH / verre", icon:Coffee, category:"Alimentation", description:"Le prix varie selon l'établissement et le type de café." },
  { id:"sardines", name:"Sardines", ar:"السردين", unit:"DH / kg", icon:Fish, category:"Marché", description:"Le prix dépend de la fraîcheur, de la saison et du marché local." },
  { id:"tomatoes", name:"Tomates", ar:"مطيشة", unit:"DH / kg", icon:Wheat, category:"Marché", description:"Les prix évoluent selon la saison, la provenance et le marché." },
  { id:"olive", name:"Huile d'olive", ar:"زيت الزيتون", unit:"DH / litre", icon:Droplets, category:"Marché", description:"Le prix dépend de la variété, de la récolte et de la qualité." },
  { id:"gold", name:"Or 24 carats", ar:"الذهب عيار 24", unit:"DH / gramme", icon:Gem, category:"Marché", description:"Le cours de référence ne comprend pas nécessairement les frais de fabrication ni la marge du vendeur." },
  { id:"eur-mad", name:"Euro / Dirham", ar:"اليورو / الدرهم", unit:"DH / euro", icon:ArrowUpRight, category:"Essentiels", description:"Le taux appliqué peut varier selon la banque ou le bureau de change." },
  { id:"rental", name:"Location de voiture", ar:"كراء السيارات", unit:"DH / jour", icon:CarFront, category:"Services", description:"Comparez le tarif, l'assurance, le kilométrage, le dépôt de garantie et les conditions du contrat." }
];

const filters = ["Tout", "Essentiels", "Alimentation", "Marché", "Services"] as const;

export default function Home() {
  const [active, setActive] = useState<Item | null>(null);
  const [verifiedPrices, setVerifiedPrices] = useState<Record<string, VerifiedPrice>>({});
  const [catalogStatus, setCatalogStatus] = useState<"loading" | "ready" | "error">("loading");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("Tout");

  useEffect(() => {
    let mounted = true;
    loadCh7alCatalog().then(({ latestPrices }) => {
      if (mounted) { setVerifiedPrices(latestPrices); setCatalogStatus("ready"); }
    }).catch(() => { if (mounted) setCatalogStatus("error"); });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setActive(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const visibleItems = useMemo(() => items.filter((item) => {
    const matchesFilter = filter === "Tout" || item.category === filter;
    const term = search.trim().toLocaleLowerCase();
    const matchesSearch = !term || item.name.toLocaleLowerCase().includes(term) || item.ar.includes(term) || item.category.toLocaleLowerCase().includes(term);
    return matchesFilter && matchesSearch;
  }), [filter, search]);

  const formatPrice = (price?: VerifiedPrice) => price
    ? new Intl.NumberFormat("fr-MA", { maximumFractionDigits: 2 }).format(price.amount)
    : null;

  return (
    <main className="ch7al-site">
      <header className="site-header">
        <div className="header-inner">
          <a className="brand-lockup" href="/" aria-label="CH7AL accueil">
            <span className="brand-symbol">ش</span>
            <span className="brand-copy"><strong>CH7AL</strong><small>LE JUSTE PRIX, AU MAROC</small></span>
          </a>
          <nav className="main-nav" aria-label="Navigation principale">
            <a className="nav-active" href="#prices">Prix du quotidien</a>
            <a href="#method">Notre méthode</a>
          </nav>
          <div className="header-tools">
            <span className="country-label"><span className="country-dot"/> Maroc</span>
            <span className="language-label">FR <ChevronDown size={13}/></span>
          </div>
        </div>
      </header>

      <section className="hero-section">
        <div className="hero-inner">
          <div className="hero-copy">
            <div className="eyebrow"><span/> LE REPÈRE DES PRIX AU MAROC</div>
            <h1>Le vrai prix.<br/><span>En toute transparence.</span></h1>
            <p>Comparez les prix du quotidien et repérez ce qui est juste, où que vous soyez au Maroc.</p>
            <a className="hero-link" href="#prices">Explorer les prix <ArrowUpRight size={16}/></a>
          </div>
          <div className="hero-aside" aria-label="Statut des données">
            <div className="aside-mark"><ShieldCheck size={25}/></div>
            <strong>La confiance avant le chiffre.</strong>
            <p>Seules les observations contrôlées sont publiées. Pas de prix inventés, pas de fausses moyennes.</p>
            <div className={`data-status ${catalogStatus}`}><span/>{catalogStatus === "ready" ? "Catalogue synchronisé" : catalogStatus === "error" ? "Données temporairement indisponibles" : "Synchronisation du catalogue"}</div>
          </div>
        </div>
      </section>

      <section className="prices-section" id="prices">
        <div className="section-heading">
          <div><span className="section-eyebrow">SUIVI DES PRIX</span><h2>Les prix du quotidien</h2><p>Un aperçu clair des repères disponibles au Maroc.</p></div>
          <div className="verified-legend"><CheckCircle2 size={15}/> Prix vérifiés uniquement</div>
        </div>
        <div className="catalog-toolbar">
          <div className="filter-tabs" role="group" aria-label="Filtrer par catégorie">
            {filters.map((value) => <button key={value} className={filter === value ? "filter-tab selected" : "filter-tab"} onClick={() => setFilter(value)}>{value}</button>)}
          </div>
          <label className="catalog-search"><Search size={17}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher un produit…"/><kbd>⌘ K</kbd></label>
        </div>

        <div className="price-grid">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const price = verifiedPrices[item.id];
            return <button className="price-tile" key={item.id} onClick={() => setActive(item)}>
              <div className="tile-top"><span className="tile-icon"><Icon size={19}/></span><span className="tile-category">{item.category}</span></div>
              <div className="tile-name-row"><strong>{item.name}</strong><span lang="ar" dir="rtl">{item.ar}</span></div>
              <div className="tile-price">{formatPrice(price) ? <><strong>{formatPrice(price)}</strong><span>DH</span></> : <strong className="price-pending">À confirmer</strong>}</div>
              <div className="tile-bottom"><span>{item.unit}</span><span className={price ? "tile-verified" : "tile-pending"}>{price ? <><CheckCircle2 size={12}/> Vérifié</> : "Pas encore de relevé"}</span></div>
              {price && <div className="tile-meta"><span>{price.city || "Maroc"}</span><span>{new Date(price.observed_at).toLocaleDateString("fr-MA")}</span></div>}
              <span className="tile-arrow"><ArrowUpRight size={15}/></span>
            </button>;
          })}
          {visibleItems.length === 0 && <div className="empty-results">Aucun résultat pour cette recherche.</div>}
        </div>
      </section>

      <section className="method-section" id="method">
        <div className="method-icon"><ShieldCheck size={22}/></div>
        <div><span className="section-eyebrow">NOTRE ENGAGEMENT</span><h2>Un prix n'est utile que s'il est fiable.</h2><p>Chaque observation est examinée avant publication. La ville, la date et la source sont affichées lorsqu'elles sont disponibles.</p></div>
        <div className="method-note"><CheckCircle2 size={16}/><span>Transparence<br/>sur les sources</span></div>
      </section>

      <footer className="site-footer">
        <a className="footer-brand" href="/"><span className="brand-symbol">ش</span><strong>CH7AL</strong></a>
        <span>© {new Date().getFullYear()} CH7AL · Le juste prix, au Maroc.</span>
        <span className="footer-status"><span/> Données communautaires vérifiées</span>
      </footer>

      {active && <>
        <button className="modal-backdrop" aria-label="Fermer les détails" onClick={() => setActive(null)}/>
        <section className="detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title">
          <button className="modal-close" onClick={() => setActive(null)} aria-label="Fermer"><X size={19}/></button>
          <div className="modal-kicker"><ShieldCheck size={14}/> FICHE PRIX CH7AL</div>
          <div className="modal-title-row"><div><span lang="ar" dir="rtl">{active.ar}</span><h2 id="detail-title">{active.name}</h2></div><span className="modal-icon">{(() => { const Icon = active.icon; return <Icon size={24}/>; })()}</span></div>
          <div className="modal-price-block">{verifiedPrices[active.id] ? <><strong>{formatPrice(verifiedPrices[active.id])}</strong><span>DH</span></> : <strong className="price-pending">Aucun prix vérifié</strong>}<small>{active.unit}</small></div>
          <p className="modal-description">{active.description}</p>
          <div className="modal-facts">
            <div><span>Zone</span><strong>{verifiedPrices[active.id]?.city || "Non renseignée"}</strong></div>
            <div><span>Dernier relevé</span><strong>{verifiedPrices[active.id] ? new Date(verifiedPrices[active.id].observed_at).toLocaleDateString("fr-MA") : "En attente"}</strong></div>
            <div><span>Source</span><strong>{verifiedPrices[active.id]?.source_label || "Non renseignée"}</strong></div>
          </div>
          <div className="modal-footnote"><CheckCircle2 size={15}/><span>CH7AL publie uniquement les observations validées.</span></div>
        </section>
      </>}
    </main>
  );
}
