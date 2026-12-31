// Supabase Edge Function: confirm-funding
// Enregistre la confirmation effective de réception des fonds côté serveur.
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

  const { transferId, fundingChannel, fundingReference } = await req.json();
  if (!transferId || !fundingChannel || !fundingReference) {
    return new Response(JSON.stringify({ error: 'Paramètres de financement incomplets' }), { status: 400 });
  }

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return new Response(JSON.stringify({ error: 'Session invalide' }), { status: 401 });
  }

  const { data, error } = await supabase
    .from('transfers')
    .update({
      funding_confirmed: true,
      funding_channel: fundingChannel,
      funding_reference: fundingReference,
      funding_confirmed_by: userData.user.id,
      funding_confirmed_at: new Date().toISOString(),
      status: 'DISPONIBLE_AU_RETRAIT',
      updated_at: new Date().toISOString(),
    })
    .eq('id', transferId)
    .eq('status', 'EN_ATTENTE_DE_FINANCEMENT')
    .select()
    .single();

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 400 });
  }

  return new Response(JSON.stringify({ transfer: data }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
