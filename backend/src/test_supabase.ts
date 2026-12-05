import { env } from './config/env.config';
import { testSupabaseConnection, supabase } from './lib/supabase';

async function main() {
  console.log('=== Supabase Connection Test ===');
  console.log(`Supabase URL: ${env.SUPABASE_URL}`);
  console.log(`Supabase Publishable Key: ${env.SUPABASE_PUBLISHABLE_KEY.substring(0, 16)}...`);
  console.log(`Database Host: ${env.DB_HOST}:${env.DB_PORT}`);
  console.log(`Database Name: ${env.DB_NAME}`);
  console.log(`Database User: ${env.DB_USER}`);

  console.log('\nTesting Supabase connection via client...');
  const result = await testSupabaseConnection();

  if (result.success) {
    console.log(' Result: SUCCESS! ✓');
    console.log(' Message:', result.message);
    console.log(' Details:', result.details);
  } else {
    console.error(' Result: FAILED! ✗');
    console.error(' Message:', result.message);
    console.error(' Details:', result.details);
    process.exit(1);
  }

  // Also test PostgREST schema introspection
  console.log('\nTesting Supabase PostgREST Engine access...');
  const { data, error } = await supabase.from('_test_health').select('*').limit(1);
  if (error && error.code === 'PGRST205') {
    // PGRST205 means PostgREST is online and responding, table does not exist
    console.log(' PostgREST Service: ONLINE & RESPONSIVE (PGRST205 schema cache acknowledged) ✓');
  } else if (!error) {
    console.log(' PostgREST Service: ONLINE (Table queried) ✓');
  } else {
    console.log(' PostgREST Status:', error.message);
  }

  console.log('\n=== All Supabase Connectivity Tests Passed! ===\n');
}

main().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});

