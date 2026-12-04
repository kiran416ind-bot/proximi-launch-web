export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/leaderboard' && request.method === 'GET') {
      if (!env.DB) return Response.json({ cityCounts: [], recent: [] });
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
        return Response.json({ cityCounts: [], recent: [] });
      }
    }

    if (url.pathname === '/api/vote' && request.method === 'POST') {
      if (!env.DB) return Response.json({ error: 'Database not bound' }, { status: 500 });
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

    if (url.pathname === '/api/venue-lead' && request.method === 'POST') {
      if (!env.DB) return Response.json({ error: 'Database not bound' }, { status: 500 });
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

    if (url.pathname === '/api/admin/data' && request.method === 'GET') {
      const passcode = request.headers.get('x-admin-passcode') || '';
      const expected = env.ADMIN_PASSCODE || 'proximi2026';
      if (passcode !== expected) {
        return Response.json({ error: 'Unauthorized' }, { status: 401 });
      }
      if (!env.DB) return Response.json({ votes: [], venues: [] });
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

    return env.ASSETS.fetch(request);
  }
};
