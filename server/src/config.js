export function readConfig(env = process.env) {
  const missing = ['ADMIN_PASSWORD', 'STAFF_PASSWORD', 'AUTH_SECRET'].filter((k) => !env[k]);
  if (missing.length) throw new Error(`Thiếu biến môi trường: ${missing.join(', ')}`);
  return {
    passwords: { admin: env.ADMIN_PASSWORD, staff: env.STAFF_PASSWORD },
    secret: env.AUTH_SECRET,
    origins: (env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim().replace(/\/$/, '')),
    dataFile: env.DATA_FILE || new URL('../data/permissions.json', import.meta.url).pathname,
    redis: env.KV_REST_API_URL ? { url: env.KV_REST_API_URL, token: env.KV_REST_API_TOKEN } : null,
  };
}
