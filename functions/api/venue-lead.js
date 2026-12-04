export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const venueName = String(body.venue_name || '').trim().slice(0, 80);
    const cityArea = String(body.city_area || '').trim().slice(0, 80);
    const email = String(body.email || '').trim().slice(0, 120);

    if (!venueName || !cityArea || !email.includes('@')) {
      return Response.json({ error: 'Invalid input' }, { status: 400 });
    }

    await env.DB.prepare(
      `INSERT INTO venue_leads (venue_name, city_area, email) VALUES (?, ?, ?)`
    ).bind(venueName, cityArea, email).run();

    return Response.json({ ok: true });
  } catch (err) {
    return Response.json({ error: 'Could not save venue lead' }, { status: 500 });
  }
}
