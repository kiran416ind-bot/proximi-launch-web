export async function onRequestGet({ request, env }) {
  const passcode = request.headers.get('x-admin-passcode') || '';
  const expected = env.ADMIN_PASSCODE || 'proximi2026';
  if (passcode !== expected) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const votes = await env.DB.prepare(
    `SELECT id, name, email, city, is_beta, device_os, created_at FROM votes ORDER BY id DESC LIMIT 500`
  ).all();

  const venues = await env.DB.prepare(
    `SELECT id, venue_name, city_area, email, created_at FROM venue_leads ORDER BY id DESC LIMIT 200`
  ).all();

  return Response.json({
    votes: votes.results || [],
    venues: venues.results || []
  });
}
