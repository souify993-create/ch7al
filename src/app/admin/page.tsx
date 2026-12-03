"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Check, CircleAlert, Clock3, LogOut, Plus, ShieldCheck, X } from "lucide-react";
import { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase-browser";

type CatalogItem = { id: string; name_fr: string; name_ar: string; unit_fr: string };
type Observation = {
  id: string; item_id: string; amount: number; city: string | null; region: string | null;
  source_label: string | null; source_url: string | null; observed_at: string; status: string;
};

export default function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [observations, setObservations] = useState<Observation[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [itemId, setItemId] = useState("");
  const [amount, setAmount] = useState("");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("");
  const [sourceLabel, setSourceLabel] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");

  const loadAdminData = useCallback(async (currentSession: Session) => {
    setLoading(true);
    setError("");
    const { data: admin, error: adminError } = await supabase
      .from("ch7al_admins").select("user_id").eq("user_id", currentSession.user.id).maybeSingle();
    if (adminError || !admin) {
      setSession(null);
      await supabase.auth.signOut();
      setError("Ce compte n’a pas accès à l’administration CH7AL.");
      setLoading(false);
      return;
    }
    const [{ data: catalog, error: catalogError }, { data: rows, error: rowsError }] = await Promise.all([
      supabase.from("ch7al_items").select("id,name_fr,name_ar,unit_fr").eq("is_active", true).order("sort_order"),
      supabase.from("ch7al_price_observations").select("id,item_id,amount,city,region,source_label,source_url,observed_at,status").order("created_at", { ascending: false }).limit(100)
    ]);
    if (catalogError || rowsError) {
      setError(catalogError?.message || rowsError?.message || "Impossible de charger les données.");
    } else {
      setItems(catalog || []);
      setObservations((rows || []) as Observation[]);
      if (!itemId && catalog?.[0]) setItemId(catalog[0].id);
    }
    setLoading(false);
  }, [itemId]);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setSession(data.session);
      if (data.session) void loadAdminData(data.session);
      else setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!alive) return;
      setSession(nextSession);
      if (nextSession) window.setTimeout(() => { if (alive) void loadAdminData(nextSession); }, 0);
      else setLoading(false);
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, [loadAdminData]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    const { error: loginError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (loginError) setError(loginError.message);
    setBusy(false);
  }

  async function handleReset() {
    if (!email.trim()) { setError("Saisissez votre adresse e-mail pour recevoir le lien de réinitialisation."); return; }
    setBusy(true); setError(""); setNotice("");
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/admin`
    });
    if (resetError) setError(resetError.message);
    else setNotice("Lien de réinitialisation envoyé si cette adresse est autorisée.");
    setBusy(false);
  }

  async function addObservation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!itemId || !amount || Number(amount) <= 0) return;
    setBusy(true); setError(""); setNotice("");
    const { error: insertError } = await supabase.from("ch7al_price_observations").insert({
      item_id: itemId, amount: Number(amount), currency: "MAD",
      city: city.trim() || null, region: region.trim() || null,
      source_label: sourceLabel.trim() || null, source_url: sourceUrl.trim() || null,
      status: "pending", observed_at: new Date().toISOString()
    });
    if (insertError) setError(insertError.message);
    else {
      setNotice("Observation ajoutée à la file de validation.");
      setAmount(""); setCity(""); setRegion(""); setSourceLabel(""); setSourceUrl("");
      if (session) await loadAdminData(session);
    }
    setBusy(false);
  }

  async function moderate(id: string, status: "verified" | "rejected") {
    setBusy(true); setError(""); setNotice("");
    const { error: updateError } = await supabase.from("ch7al_price_observations").update({ status }).eq("id", id);
    if (updateError) setError(updateError.message);
    else {
      setNotice(status === "verified" ? "Prix vérifié et publié." : "Observation rejetée.");
      if (session) await loadAdminData(session);
    }
    setBusy(false);
  }

  const itemById = new Map(items.map((item) => [item.id, item]));
  const pending = observations.filter((row) => row.status === "pending");
  const reviewed = observations.filter((row) => row.status !== "pending");

  return <main className="admin-shell">
    <div className="admin-glow" />
    <header className="admin-topbar">
      <a className="brand" href="/"><svg className="admin-brand-emblem" viewBox="0 0 48 48" role="img" aria-label="CH7AL"><rect x="1" y="1" width="46" height="46" rx="14" fill="#173c32"/><path d="M31.7 15.2a13.1 13.1 0 1 0 1.1 16.1" fill="none" stroke="#d9ef75" strokeWidth="4.2" strokeLinecap="round"/><path d="M17 25.2h13.5M25.5 19.2l6 6-6 6" fill="none" stroke="#fffdf6" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/><circle cx="34.5" cy="12.5" r="3" fill="#d9ef75"/></svg><span><b>CH7AL</b><small>إدارة المنصة · Administration</small></span></a>
      <a className="admin-back" href="/">Retour au site ↗</a>
    </header>

    {loading ? <div className="admin-loading"><span className="admin-spinner" /> Chargement de l’espace sécurisé…</div> :
      !session ? <section className="admin-login">
        <div className="admin-emblem"><ShieldCheck size={27}/></div>
        <div className="admin-kicker">ESPACE SÉCURISÉ</div>
        <h1>Administration</h1>
        <p>Connectez-vous pour gérer les observations et les prix CH7AL.</p>
        <form onSubmit={handleLogin} className="admin-form">
          <label>Adresse e-mail<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="admin@exemple.ma"/></label>
          <label>Mot de passe<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Votre mot de passe"/></label>
          <button className="admin-primary" disabled={busy}>{busy ? "Connexion…" : "Se connecter"}</button>
        </form>
        <button className="admin-link" onClick={handleReset} disabled={busy}>Mot de passe oublié ?</button>
        {error && <div className="admin-alert"><CircleAlert size={16}/>{error}</div>}
        {notice && <div className="admin-notice">{notice}</div>}
      </section> :
      <section className="admin-content">
        <div className="admin-heading">
          <div><div className="admin-kicker">TABLEAU DE BORD</div><h1>Bonjour, administrateur.</h1><p>Modérez les prix avant leur publication sur le site.</p></div>
          <button className="admin-logout" onClick={()=>void supabase.auth.signOut()}><LogOut size={15}/> Déconnexion</button>
        </div>
        {error && <div className="admin-alert"><CircleAlert size={16}/>{error}</div>}
        {notice && <div className="admin-notice">{notice}</div>}
        <div className="admin-stats">
          <div><span>À valider</span><strong>{pending.length}</strong></div>
          <div><span>Déjà traitées</span><strong>{reviewed.length}</strong></div>
          <div><span>Catalogue</span><strong>{items.length}</strong></div>
        </div>
        <div className="admin-columns">
          <section className="admin-panel">
            <div className="admin-panel-title"><span className="admin-icon"><Plus size={17}/></span><div><h2>Nouvelle observation</h2><p>Les nouvelles données restent privées jusqu’à validation.</p></div></div>
            <form className="admin-form" onSubmit={addObservation}>
              <label>Produit ou service<select required value={itemId} onChange={e=>setItemId(e.target.value)}><option value="">Choisir…</option>{items.map(item=><option key={item.id} value={item.id}>{item.name_fr} · {item.name_ar}</option>)}</select></label>
              <label>Prix (MAD)<input type="number" min="0.01" step="0.01" required value={amount} onChange={e=>setAmount(e.target.value)} placeholder="Ex. 13.50"/></label>
              <div className="admin-form-row"><label>Ville<input value={city} onChange={e=>setCity(e.target.value)} placeholder="Casablanca"/></label><label>Région<input value={region} onChange={e=>setRegion(e.target.value)} placeholder="Casablanca-Settat"/></label></div>
              <label>Source / référence<input value={sourceLabel} onChange={e=>setSourceLabel(e.target.value)} placeholder="Nom du commerçant ou de la source"/></label>
              <label>URL de la source (facultatif)<input type="url" value={sourceUrl} onChange={e=>setSourceUrl(e.target.value)} placeholder="https://…"/></label>
              <button className="admin-primary" disabled={busy || !items.length}>Ajouter à la validation</button>
            </form>
          </section>
          <section className="admin-panel">
            <div className="admin-panel-title"><span className="admin-icon"><Clock3 size={17}/></span><div><h2>File de validation</h2><p>Vérifiez la source et le montant avant publication.</p></div></div>
            {pending.length === 0 ? <div className="admin-empty">Aucune observation en attente.</div> : <div className="admin-queue">{pending.map(row=><article className="admin-observation" key={row.id}>
              <div className="admin-observation-head"><div><strong>{itemById.get(row.item_id)?.name_fr || "Article"}</strong><small>{row.city || "Ville non précisée"}{row.region ? ` · ${row.region}` : ""}</small></div><b>{new Intl.NumberFormat("fr-MA",{maximumFractionDigits:2}).format(Number(row.amount))} DH</b></div>
              <div className="admin-source">{row.source_label || "Source non précisée"}{row.source_url ? <> · <a href={row.source_url} target="_blank" rel="noreferrer">Consulter la source ↗</a></> : ""}</div>
              <div className="admin-observation-foot"><span>{new Date(row.observed_at).toLocaleDateString("fr-MA")}</span><div><button className="admin-reject" disabled={busy} onClick={()=>void moderate(row.id,"rejected")}><X size={14}/> Rejeter</button><button className="admin-approve" disabled={busy} onClick={()=>void moderate(row.id,"verified")}><Check size={14}/> Vérifier</button></div></div>
            </article>)}</div>}
          </section>
        </div>
      </section>}
    <footer className="admin-footer">CH7AL · Données vérifiées uniquement · المغرب</footer>
  </main>;
}
