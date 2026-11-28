/**
 * When GB_API_BASE is set on Pages, legacy KV JSON APIs are retired (Express is source of truth).
 */
function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Cache-Control': 'no-store',
  };
}

function gone(apiBase) {
  return new Response(
    JSON.stringify({
      error: 'legacy_pages_api_gone',
      message:
        'This Pages KV API is retired. Use the SEO Board Express API (GB_API_BASE) with Postgres-backed routes.',
      apiBase: apiBase.replace(/\/$/, ''),
    }),
    {
      status: 410,
      headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders() },
    }
  );
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (!url.pathname.startsWith('/api/')) {
    return context.next();
  }
  const apiBase = String(context.env.GB_API_BASE || context.env.GB_API_BASE_URL || '').trim();
  if (!apiBase) {
    return context.next();
  }
  if (context.request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }
  return gone(apiBase);
}