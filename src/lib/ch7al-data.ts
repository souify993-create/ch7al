const SUPABASE_URL = "https://vgqtlddlrvlxquclcuzu.supabase.co";
const SUPABASE_KEY = "sb_publishable_sc2eMODTE_l1omUBkJsjsQ_SKivxdwO";

export type VerifiedPrice = {
  item_id: string;
  amount: number;
  city: string | null;
  observed_at: string;
  source_label: string | null;
};

export type ReferenceRange = {
  item_id: string;
  source_record_id: string;
  min_amount: number;
  max_amount: number;
  unit_key: string;
  city: string | null;
  region: string | null;
  note_ar: string | null;
};

export type ServiceContact = {
  source_record_id: string;
  subcategory_slug: string;
  name_ar: string;
  name_fr: string | null;
  phone: string | null;
  whatsapp_url: string | null;
  note_ar: string | null;
};

export async function loadCh7alCatalog() {
  const headers = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` };
  const [itemsResponse, pricesResponse, rangesResponse, contactsResponse] = await Promise.all([
    fetch(`${SUPABASE_URL}/rest/v1/ch7al_items?select=id,slug,name_fr,name_ar,unit_fr,description_fr,icon_key,category_id,is_active&is_active=eq.true&order=sort_order.asc`, { headers, cache: "no-store" }),
    fetch(`${SUPABASE_URL}/rest/v1/ch7al_price_observations?select=item_id,amount,city,observed_at,source_label&status=eq.verified&order=observed_at.desc`, { headers, cache: "no-store" }),
    fetch(`${SUPABASE_URL}/rest/v1/ch7al_price_ranges?select=item_id,source_record_id,min_amount,max_amount,unit_key,city,region,note_ar&status=eq.published&order=created_at.desc`, { headers, cache: "no-store" }),
    fetch(`${SUPABASE_URL}/rest/v1/ch7al_service_contacts?select=source_record_id,subcategory_slug,name_ar,name_fr,phone,whatsapp_url,note_ar&status=eq.published&order=name_ar.asc`, { headers, cache: "no-store" })
  ]);
  if (!itemsResponse.ok || !pricesResponse.ok || !rangesResponse.ok || !contactsResponse.ok) {
    throw new Error("Impossible de charger la base de données CH7AL.");
  }
  const items = await itemsResponse.json();
  const prices: VerifiedPrice[] = await pricesResponse.json();
  const ranges: ReferenceRange[] = await rangesResponse.json();
  const contacts: ServiceContact[] = await contactsResponse.json();
  const itemSlugs = new Map<string, string>(items.map((item: { id: string; slug: string }) => [item.id, item.slug] as [string, string]));
  const latestPrices: Record<string, VerifiedPrice> = {};
  for (const price of prices) {
    const slug = itemSlugs.get(price.item_id);
    if (slug && !latestPrices[slug]) latestPrices[slug] = price;
  }
  const latestRanges: Record<string, ReferenceRange> = {};
  for (const range of ranges) {
    const slug = itemSlugs.get(range.item_id);
    if (slug && !latestRanges[slug]) latestRanges[slug] = range;
  }
  return { items, latestPrices, latestRanges, contacts };
}
