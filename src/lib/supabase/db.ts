import type { SupabaseClient } from '@supabase/supabase-js';

// The project has no generated database types yet. This is the client shape
// that createClient() and createAdminClient() return.
export type Db = SupabaseClient<any, 'public', any>;
