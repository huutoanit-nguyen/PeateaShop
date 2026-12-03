export function resolveOrigin(req) {
  const rawProto = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim().toLowerCase()
  const proto = rawProto === 'http' || rawProto === 'https' ? rawProto : 'https'
  const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost').split(',')[0].trim()
  const safeHost = rawHost.replace(/[^a-zA-Z0-9.\-:[\]]/g, '') || 'localhost'
  return `${proto}://${safeHost}`
}
