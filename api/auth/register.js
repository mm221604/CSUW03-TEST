const {
  getSql,
  ensureSchema,
  hashPassword,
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
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!name || name.length < 2) {
      return sendJson(res, 400, { error: '請輸入至少 2 個字元的姓名或暱稱' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return sendJson(res, 400, { error: '請輸入有效的 Email 格式' });
    }
    if (password.length < 6) {
      return sendJson(res, 400, { error: '密碼長度至少需要 6 個字元' });
    }

    const sql = getSql();
    await ensureSchema(sql);

    const existing = await sql`SELECT id FROM users WHERE email = ${email} LIMIT 1`;
    if (existing.length > 0) {
      return sendJson(res, 409, { error: '此 Email 已經註冊過，請直接登入' });
    }

    const passwordHash = hashPassword(password);
    const inserted = await sql`
      INSERT INTO users (name, email, password_hash)
      VALUES (${name}, ${email}, ${passwordHash})
      RETURNING id, name, email, created_at
    `;
    const user = inserted[0];

    await createSession(sql, req, res, user.id);
    return sendJson(res, 201, { user });
  } catch (err) {
    console.error('Register error:', err);
    return sendJson(res, 500, { error: '註冊失敗，請稍後再試' });
  }
};
