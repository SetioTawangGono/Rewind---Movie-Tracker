// Penjaga halaman. Dep di-inject agar bisa diuji tanpa Supabase.
export async function requireSession(deps) {
  const { getSession, redirect } = deps;
  const session = await getSession();
  if (!session) { redirect('login.html'); return null; }
  return session;
}

export async function redirectIfSignedIn(deps) {
  const { getSession, redirect } = deps;
  const session = await getSession();
  if (session) { redirect('dashboard.html'); return session; }
  return null;
}

export function handleAuthError(err, redirect) {
  if (err && err.status === 401) { redirect('login.html'); return true; }
  return false;
}
