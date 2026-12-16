import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

function defaultKey(envName: string, legacyName: string): string | undefined {
  const keySet = Deno.env.get(envName);
  if (keySet) {
    try {
      const parsed = JSON.parse(keySet);
      if (typeof parsed.default === 'string') return parsed.default;
    } catch {
      // Fall through to the legacy single-key variable.
    }
  }
  return Deno.env.get(legacyName);
}

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = defaultKey('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY');
  const publishableKey = defaultKey('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY');
  if (!supabaseUrl || !serviceKey || !publishableKey) {
    console.error('Username sign-in is missing required Supabase function environment variables.');
    return reply({ error: 'Sign-in is temporarily unavailable' }, 500);
  }

  let payload: { username?: unknown; password?: unknown };
  try {
    payload = await request.json();
  } catch {
    return reply({ error: 'Invalid request' }, 400);
  }

  if (typeof payload.username !== 'string' || typeof payload.password !== 'string'
      || payload.username.length > 80 || payload.password.length < 1 || payload.password.length > 256) {
    return reply({ error: 'Invalid request' }, 400);
  }

  const username = payload.username.trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,40}$/.test(username)) {
    return reply({ error: 'Invalid credentials' }, 401);
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: account, error: lookupError } = await admin
    .from('login_accounts')
    .select('user_id')
    .eq('username', username)
    .maybeSingle();

  if (lookupError) {
    console.error('Username lookup failed:', lookupError.message);
    return reply({ error: 'Sign-in is temporarily unavailable' }, 500);
  }
  if (!account) return reply({ error: 'Invalid credentials' }, 401);

  const { data: userData, error: userError } = await admin.auth.admin.getUserById(account.user_id);
  const email = userData.user?.email;
  if (userError || !email) {
    console.error('Mapped Supabase Auth account is unavailable.');
    return reply({ error: 'Sign-in is temporarily unavailable' }, 500);
  }

  const authClient = createClient(supabaseUrl, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error: signInError } = await authClient.auth.signInWithPassword({
    email,
    password: payload.password,
  });

  if (signInError || !data.session) return reply({ error: 'Invalid credentials' }, 401);

  return reply({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });
});
