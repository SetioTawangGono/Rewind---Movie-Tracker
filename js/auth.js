import { supabase } from './supabase.js';

export async function signUp(email, password) {
  const { data, error } = await supabase.auth.signUp({ email, password });
  return {
    error: error ? error.message : null,
    code: error ? error.code ?? null : null,
    needsConfirm: !error && !data.session,
  };
}

export async function signIn(email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return {
    error: error ? error.message : null,
    code: error ? error.code ?? null : null,
  };
}

export async function signOut() {
  await supabase.auth.signOut();
}

export function getSession() {
  return supabase.auth.getSession().then((r) => r.data.session);
}
