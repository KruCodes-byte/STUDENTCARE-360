/*
 * Browser-side Supabase connection for this static site.
 * Publishable keys are intended for client use. Protect data with RLS policies.
 */
(() => {
  const url = 'https://ykjaonkcavseyffrtkeu.supabase.co';
  const publishableKey = 'sb_publishable_sA3k53PoLyTRq4motgXthw__7xPMn8Q';

  if (!window.supabase?.createClient) {
    console.error('Supabase JS did not load. Check the @supabase/supabase-js CDN script.');
    return;
  }

  window.supabaseClient = window.supabase.createClient(url, publishableKey);
})();
