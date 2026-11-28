/* Public client config (placeholders only — never commit live keys).
   Production: deploy script injects window.GB_CONFIG from GB_API_BASE, SUPABASE_URL, SUPABASE_ANON_KEY. */
(function () {
  var local = /^(localhost|127\.0\.0\.1)$/i.test(location.hostname);
  var existing = window.GB_CONFIG || {};
  window.GB_CONFIG = {
    productName: existing.productName || 'SEO Board',
    supabaseUrl: existing.supabaseUrl || '',
    supabaseAnonKey: existing.supabaseAnonKey || '',
    apiBase: existing.apiBase || (local ? 'http://localhost:8787' : ''),
  };
})();
