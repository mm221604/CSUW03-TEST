const {
  SESSION_COOKIE_NAME,
  getSql,
  ensureSchema,
  parseCookies,
  buildCookieHeader,
  sendJson
} = require('../_lib/auth');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: '僅支援 POST 請求' });
  }

  try {
    const cookies = parseCookies(req);
    const token = cookies[SESSION_COOKIE_NAME];

    if (token) {
      const sql = getSql();
      await ensureSchema(sql);
      await sql`DELETE FROM sessions WHERE token = ${token}`;
    }

    res.setHeader('Set-Cookie', buildCookieHeader(req, '', 0));
    return sendJson(res, 200, { ok: true });
  } catch (err) {
    console.error('Logout error:', err);
    res.setHeader('Set-Cookie', buildCookieHeader(req, '', 0));
    return sendJson(res, 200, { ok: true });
  }
};
