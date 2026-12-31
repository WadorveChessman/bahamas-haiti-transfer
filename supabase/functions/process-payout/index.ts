// Supabase Edge Function: process-payout
// Appelle la fonction PostgreSQL atomique process_transfer_payout (verrou FOR UPDATE).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Méthode non autorisée' }), { status: 405 });
  }
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'Authentification requise' }), { status: 401 });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    { global: { headers: { Authorization: authHeader } } }
  );

  const { transferId, branchId, agentId, idType, idNumberMasked } = await req.json();
  if (!transferId || !branchId || !agentId || !idType || !idNumberMasked) {
    return new Response(JSON.stringify({ error: 'Informations de vérification incomplètes' }), { status: 400 });
  }

  const { data, error } = await supabase.rpc('process_transfer_payout', {
    p_transfer_id: transferId,
    p_branch_id: branchId,
    p_agent_id: agentId,
    p_id_type: idType,
    p_id_number_masked: idNumberMasked,
  });

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 409 });
  }

  return new Response(JSON.stringify({ payout: data }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
