export async function onRequestGet({ env }) {
  try {
    const cityCounts = await env.DB.prepare(
      `SELECT city, COUNT(*) as votes, SUM(is_beta) as beta_votes
       FROM votes GROUP BY city ORDER BY votes DESC`
    ).all();

    const recent = await env.DB.prepare(
      `SELECT name, city, is_beta, device_os, created_at
       FROM votes ORDER BY id DESC LIMIT 10`
    ).all();

    return Response.json({
      cityCounts: cityCounts.results || [],
      recent: recent.results || []
    });
  } catch (err) {
    return Response.json({ error: 'Database not bound yet' }, { status: 500 });
  }
}
