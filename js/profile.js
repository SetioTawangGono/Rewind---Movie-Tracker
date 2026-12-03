import { supabase } from './supabase.js';

/** @returns {Promise<{display_name: string|null, country: string}>} */
export async function getProfile() {
  const { data, error } = await supabase
    .from('profiles')
    .select('display_name,country')
    .single();
  if (error) throw error;
  return data;
}

/** @param {{display_name?: string|null, country?: string}} patch */
export async function updateProfile(patch) {
  const { data: { user } } = await supabase.auth.getUser();
  const { error } = await supabase.from('profiles').update(patch).eq('id', user.id);
  if (error) throw error;
}
