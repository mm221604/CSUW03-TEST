const {
  SESSION_COOKIE_NAME,
  getSql,
  ensureSchema,
  parseCookies,
  sendJson
} = require('../_lib/auth');

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: '僅支援 GET 請求' });
  }

  try {
    const cookies = parseCookies(req);
    const token = cookies[SESSION_COOKIE_NAME];
    if (!token) {
      return sendJson(res, 200, { user: null });
    }

    const sql = getSql();
    await ensureSchema(sql);

    const rows = await sql`
      SELECT u.id, u.name, u.email
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token = ${token} AND s.expires_at > NOW()
      LIMIT 1
    `;

    return sendJson(res, 200, { user: rows[0] || null });
  } catch (err) {
    console.error('Auth me error:', err);
    return sendJson(res, 200, { user: null });
  }
};
