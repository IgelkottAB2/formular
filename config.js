// Fyll i uppgifterna från Supabase-projektets Project Settings → API.
window.IGELKOTT_CONFIG = {
  SUPABASE_URL: "https://ogjiovwjzbbydadmoayf.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_T18atk0YKgQbAocgXSt_9w_ogBnQisL"
};
window.igelSupabase = null;
if (window.supabase && window.IGELKOTT_CONFIG.SUPABASE_URL.startsWith("https://") &&
    window.IGELKOTT_CONFIG.SUPABASE_ANON_KEY !== "DIN_SUPABASE_ANON_KEY") {
  window.igelSupabase = window.supabase.createClient(
    window.IGELKOTT_CONFIG.SUPABASE_URL,
    window.IGELKOTT_CONFIG.SUPABASE_ANON_KEY
  );
}
window.requireBackend = function () {
  if (!window.igelSupabase) throw new Error("Supabase är inte konfigurerat ännu. Fyll i js/config.js.");
  return window.igelSupabase;
};
