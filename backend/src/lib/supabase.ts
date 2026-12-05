import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { env } from '../config/env.config';

/**
 * Supabase Admin Client initialized with Secret Key
 */
export const supabaseAdmin: SupabaseClient = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_SECRET_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  },
);

/**
 * Supabase Public Client initialized with Publishable Key
 */
export const supabasePublic: SupabaseClient = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_PUBLISHABLE_KEY,
);

/**
 * Default Supabase Client export
 */
export const supabase = supabaseAdmin;

/**
 * Tests connection to the Supabase Database and Service
 */
export async function testSupabaseConnection(): Promise<{
  success: boolean;
  message: string;
  details?: any;
}> {
  try {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({
      page: 1,
      perPage: 1,
    });

    if (error) {
      return {
        success: false,
        message: `Supabase connection error: ${error.message}`,
        details: error,
      };
    }

    return {
      success: true,
      message: 'Successfully connected to Supabase database & services.',
      details: {
        url: env.SUPABASE_URL,
        totalRegisteredUsers: data.users.length,
      },
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Failed to connect to Supabase: ${err.message}`,
      details: err,
    };
  }
}

