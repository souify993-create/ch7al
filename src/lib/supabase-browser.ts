import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://vgqtlddlrvlxquclcuzu.supabase.co";
const supabasePublishableKey = "sb_publishable_sc2eMODTE_l1omUBkJsjsQ_SKivxdwO";

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});
