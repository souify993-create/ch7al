const SUPABASE_URL = "https://vgqtlddlrvlxquclcuzu.supabase.co";
const SUPABASE_KEY = "sb_publishable_sc2eMODTE_l1omUBkJsjsQ_SKivxdwO";

export type VerifiedPrice = {
  item_id: string;
  amount: number;
  city: string | null;
  observed_at: string;
  source_label: string | null;
};

export async function loadCh7alCatalog() {
  const headers = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` };
  const [itemsResponse, pricesResponse] = await Promise.all([
    fetch(`${SUPABASE_URL}/rest/v1/ch7al_items?select=id,slug,name_fr,name_ar,unit_fr,description_fr,icon_key,category_id,is_active&is_active=eq.true&order=sort_order.asc`, { headers, cache: "no-store" }),
    fetch(`${SUPABASE_URL}/rest/v1/ch7al_price_observations?select=item_id,amount,city,observed_at,source_label&status=eq.verified&order=observed_at.desc`, { headers, cache: "no-store" })
  ]);
  if (!itemsResponse.ok || !pricesResponse.ok) {
    throw new Error("Impossible de charger le catalogue CH7AL.");
  }
  const items = await itemsResponse.json();
  const prices: VerifiedPrice[] = await pricesResponse.json();
  const itemSlugs = new Map<string, string>(items.map((item: { id: string; slug: string }) => [item.id, item.slug] as [string, string]));
  const latestPrices: Record<string, VerifiedPrice> = {};
  for (const price of prices) {
    const slug = itemSlugs.get(price.item_id);
    if (slug && !latestPrices[slug]) latestPrices[slug] = price;
  }
  return { items, latestPrices };
}
