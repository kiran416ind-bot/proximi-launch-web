export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const name = String(body.name || '').trim().slice(0, 40);
    const city = String(body.city || '').trim().slice(0, 50);
    const isBeta = body.is_beta ? 1 : 0;
    const email = isBeta ? String(body.email || '').trim().slice(0, 120) : '';
    const os = isBeta ? String(body.device_os || 'Android').trim().slice(0, 20) : '';

    if (!name || !city || (isBeta && !email.includes('@'))) {
      return Response.json({ error: 'Invalid input' }, { status: 400 });
    }

    await env.DB.prepare(
      `INSERT INTO votes (name, city, is_beta, email, device_os) VALUES (?, ?, ?, ?, ?)`
    ).bind(name, city, isBeta, email, os).run();

    return Response.json({ ok: true });
  } catch (err) {
    return Response.json({ error: 'Could not save vote' }, { status: 500 });
  }
}
