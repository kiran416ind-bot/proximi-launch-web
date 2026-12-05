// Dedicated Admin Authentication Module (Email OTP + HMAC Session + Cloudflare Access support)

async function signToken(payload, secret) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const data = btoa(JSON.stringify(payload));
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  const sig = btoa(String.fromCharCode(...new Uint8Array(sigBuf)));
  return `${data}.${sig}`;
}

async function verifyToken(token, secret) {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify']
  );
  const sigBytes = Uint8Array.from(atob(sig), (c) => c.charCodeAt(0));
  const valid = await crypto.subtle.verify('HMAC', key, sigBytes, enc.encode(data));
  if (!valid) return null;
  const payload = JSON.parse(atob(data));
  if (!payload.exp || Date.now() > payload.exp) return null;
  return payload;
}

export function getAllowedAdmins(env) {
  const raw = env.ADMIN_EMAIL || 'hello@proximi.in,kiran416ind@gmail.com';
  return raw.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
}

export async function isAdminAuthorized(request, env, sessionSecret) {
  // 1. Optional Cloudflare Zero Trust Access header check
  const cfEmail = (request.headers.get('cf-access-authenticated-user-email') || '').trim().toLowerCase();
  if (cfEmail && getAllowedAdmins(env).includes(cfEmail)) {
    return true;
  }

  // 2. Email OTP 12-hour HMAC Bearer token
  const authHeader = request.headers.get('authorization') || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const verified = await verifyToken(bearer, sessionSecret);
  if (verified) return true;

  // 3. Optional server-side ADMIN_PASSCODE fallback
  const passcode = request.headers.get('x-admin-passcode') || '';
  if (env.ADMIN_PASSCODE && passcode === env.ADMIN_PASSCODE) {
    return true;
  }

  return false;
}

export async function handleRequestOtp(request, env) {
  if (!env.DB) return Response.json({ error: 'Database not bound' }, { status: 500 });
  try {
    const body = await request.json();
    const email = String(body.email || '').trim().toLowerCase();
    const allowed = getAllowedAdmins(env);
    if (!email || !allowed.includes(email)) {
      return Response.json({ error: 'This email is not authorized for admin access.' }, { status: 403 });
    }

    const rand = new Uint32Array(1);
    crypto.getRandomValues(rand);
    const code = String(100000 + (rand[0] % 900000));
    const expiresAt = Date.now() + 10 * 60 * 1000;

    await env.DB.prepare(
      `INSERT INTO admin_otps (email, code, expires_at) VALUES (?, ?, ?)`
    ).bind(email, code, expiresAt).run();

    if (!env.RESEND_API_KEY) {
      return Response.json({ error: 'Email delivery not configured (missing RESEND_API_KEY).' }, { status: 500 });
    }

    const mailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: env.RESEND_FROM || 'Proximi Admin <onboarding@resend.dev>',
        to: [email],
        subject: `Your Proximi Admin Activation Code: ${code}`,
        html: `<p>Your one-time Proximi admin login code is <strong>${code}</strong>.</p><p>It expires in 10 minutes.</p>`
      })
    });

    if (!mailRes.ok) {
      return Response.json({ error: 'Failed to send activation email.' }, { status: 502 });
    }
    return Response.json({ ok: true, message: `Activation code sent to ${email}` });
  } catch (err) {
    return Response.json({ error: 'Could not process request' }, { status: 500 });
  }
}

export async function handleVerifyOtp(request, env, sessionSecret) {
  if (!env.DB) return Response.json({ error: 'Database not bound' }, { status: 500 });
  try {
    const body = await request.json();
    const email = String(body.email || '').trim().toLowerCase();
    const code = String(body.code || '').trim();
    const row = await env.DB.prepare(
      `SELECT id, expires_at FROM admin_otps
       WHERE email = ? AND code = ? AND used = 0
       ORDER BY id DESC LIMIT 1`
    ).bind(email, code).first();

    if (!row || Date.now() > row.expires_at) {
      return Response.json({ error: 'Invalid or expired activation code.' }, { status: 401 });
    }

    await env.DB.prepare(`UPDATE admin_otps SET used = 1 WHERE id = ?`).bind(row.id).run();
    const token = await signToken({ email, exp: Date.now() + 12 * 60 * 60 * 1000 }, sessionSecret);
    return Response.json({ ok: true, token });
  } catch (err) {
    return Response.json({ error: 'Verification failed' }, { status: 500 });
  }
}
