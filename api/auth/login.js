const {
  getSql,
  ensureSchema,
  verifyPassword,
  createSession,
  readJsonBody,
  sendJson
} = require('../_lib/auth');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: '僅支援 POST 請求' });
  }

  try {
    const body = await readJsonBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !password) {
      return sendJson(res, 400, { error: '請輸入 Email 與密碼' });
    }

    const sql = getSql();
    await ensureSchema(sql);

    const rows = await sql`
      SELECT id, name, email, password_hash
      FROM users
      WHERE email = ${email}
      LIMIT 1
    `;

    if (rows.length === 0 || !verifyPassword(password, rows[0].password_hash)) {
      return sendJson(res, 401, { error: 'Email 或密碼錯誤' });
    }

    const user = {
      id: rows[0].id,
      name: rows[0].name,
      email: rows[0].email
    };

    await createSession(sql, req, res, user.id);
    return sendJson(res, 200, { user });
  } catch (err) {
    console.error('Login error:', err);
    return sendJson(res, 500, { error: '登入失敗，請稍後再試' });
  }
};
