import { handleAvailabilityRequest } from '../_shared/availability.js';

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
  const { status, json } = await handleAvailabilityRequest(
    body,
    fetch,
    Deno.env.get('RAPIDAPI_KEY') ?? '',
  );
  return new Response(JSON.stringify(json), { status, headers: corsHeaders });
});
