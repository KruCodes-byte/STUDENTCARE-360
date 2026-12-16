import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const roles = new Set(['teacher', 'student', 'parent']);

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
  if (!supabaseUrl || !serviceKey || !publishableKey) return reply({ error: 'Unavailable' }, 500);

  const bearer = request.headers.get('Authorization');
  if (!bearer?.startsWith('Bearer ')) return reply({ error: 'Unauthorized' }, 401);
  const caller = createClient(supabaseUrl, publishableKey, {
    global: { headers: { Authorization: bearer } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user }, error: authError } = await caller.auth.getUser();
  if (authError || !user) return reply({ error: 'Unauthorized' }, 401);
  if (user.app_metadata?.role !== 'admin') return reply({ error: 'Forbidden' }, 403);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return reply({ error: 'Invalid request' }, 400);
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (body.action === 'list') {
    const { data, error } = await admin.from('login_accounts')
      .select('user_id, username, display_name, role')
      .in('role', ['teacher', 'student', 'parent'])
      .order('role').order('display_name');
    if (error) return reply({ error: 'Could not load accounts' }, 500);
    return reply({ accounts: data });
  }

  if (body.action === 'create') {
    const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    const displayName = typeof body.display_name === 'string' ? body.display_name.trim() : '';
    const role = typeof body.role === 'string' ? body.role : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!/^[a-z0-9._-]{3,40}$/.test(username) || displayName.length < 1 || displayName.length > 100
        || !roles.has(role) || password.length < 8 || password.length > 128) {
      return reply({ error: 'ตรวจสอบชื่อผู้ใช้ ชื่อ-นามสกุล บทบาท และรหัสผ่านอีกครั้ง' }, 400);
    }

    const { data: existing } = await admin.from('login_accounts').select('user_id').eq('username', username).maybeSingle();
    if (existing) return reply({ error: 'ชื่อผู้ใช้นี้มีอยู่แล้ว' }, 409);

    // Supabase Auth still needs an email identifier; users sign in with the mapped username instead.
    const email = `${username}@ykjaonkcavseyffrtkeu.supabase.co`;
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: { role },
    });
    if (createError || !created.user) {
      console.error('Could not create Auth account:', createError?.message);
      return reply({ error: 'สร้างบัญชีไม่สำเร็จ โปรดลองอีกครั้ง' }, 400);
    }

    const { error: mappingError } = await admin.from('login_accounts').insert({
      user_id: created.user.id,
      username,
      display_name: displayName,
      role,
    });
    if (mappingError) {
      await admin.auth.admin.deleteUser(created.user.id);
      console.error('Could not save username mapping:', mappingError.message);
      return reply({ error: 'บันทึกบัญชีไม่สำเร็จ' }, 500);
    }
    return reply({ account: { user_id: created.user.id, username, display_name: displayName, role } }, 201);
  }

  if (body.action === 'delete') {
    const userId = typeof body.user_id === 'string' ? body.user_id : '';
    if (!/^[0-9a-f-]{36}$/i.test(userId)) return reply({ error: 'Invalid account' }, 400);
    if (userId === user.id) return reply({ error: 'ไม่สามารถลบบัญชีที่กำลังใช้งานอยู่ได้' }, 400);
    const { data: account, error: lookupError } = await admin.from('login_accounts')
      .select('user_id, role').eq('user_id', userId).maybeSingle();
    if (lookupError) return reply({ error: 'ไม่สามารถตรวจสอบบัญชีได้' }, 500);
    if (!account || !roles.has(account.role)) return reply({ error: 'ไม่พบบัญชีนี้' }, 404);

    const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
    if (deleteError) return reply({ error: 'ลบบัญชีไม่สำเร็จ' }, 500);
    return reply({ ok: true });
  }

  return reply({ error: 'Unknown action' }, 400);
});
