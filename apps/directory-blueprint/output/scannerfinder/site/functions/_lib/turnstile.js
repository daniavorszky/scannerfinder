// Cloudflare Turnstile: tokenul din formular se verifică aici, înainte de orice mail, scriere sau scanare.
// Secret: TURNSTILE_SECRET. Fără el nu trece nimeni: lipsa trebuie văzută, nu sărită. Local: cheile de test Cloudflare în .dev.vars.
export async function verificat(request, env, token) {
  if (!env.TURNSTILE_SECRET) { console.log('[turnstile] TURNSTILE_SECRET lipsește'); return false; }
  if (typeof token !== 'string' || !token || token.length > 4096) return false;
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, remoteip: request.headers.get('cf-connecting-ip') || '' }),
      signal: AbortSignal.timeout(6000),
    });
    return (await r.json()).success === true;
  } catch { console.log('[turnstile] siteverify nu răspunde'); return false; }
}
