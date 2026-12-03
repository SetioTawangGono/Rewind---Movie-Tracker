import { handleTmdbRequest } from '../_shared/tmdb.js';

const corsHeaders = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        ...corsHeaders,
        'Access-Control-Allow-Headers': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
      },
    });
  }

  const body = await req.json();
  const { status, json } = await handleTmdbRequest(body, fetch, Deno.env.get('TMDB_TOKEN'));
  return new Response(JSON.stringify(json), { status, headers: corsHeaders });
});
