import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { AuthConfig } from '../auth/configSchema';
import { getSecret } from '../auth/secureStore';

/**
 * Initialize Supabase client using stored credentials.
 * The credentials must have been saved via the auth module under keys
 *   - `supabaseUrl`
 *   - `supabaseKey`
 */
export async function initSupabase(config: AuthConfig): Promise<SupabaseClient> {
  const url = await getSecret('supabaseUrl', config);
  const key = await getSecret('supabaseKey', config);
  if (!url || !key) {
    throw new Error('Supabase credentials not found in secret store');
  }
  return createClient(url, key);
}
