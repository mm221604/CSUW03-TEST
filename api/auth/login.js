const { getSql, ensureSchema } = require('../_lib/db');
const { verifyPassword, createSession, readJsonBody, sendJson } = require('../_lib/auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: '僅支援 POST 方法' });
  }

  try {
    const body = await readJsonBody(req);
    const username = String(body.username || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!username || !password) {
      return sendJson(res, 400, { error: '請輸入帳號與密碼' });
    }

    await ensureSchema();
    const sql = getSql();
    const rows = await sql`
      SELECT id, username, display_name, password_hash, role, status
      FROM lab_users
      WHERE username = ${username}
      LIMIT 1
    `;

    if (rows.length === 0 || !verifyPassword(password, rows[0].password_hash)) {
      return sendJson(res, 401, { error: '帳號或密碼錯誤' });
    }

    const user = rows[0];
    if (user.status === 'pending') {
      return sendJson(res, 403, { error: '您的帳號尚待管理員核准啟用' });
    }
    if (user.status !== 'active') {
      return sendJson(res, 403, { error: '您的帳號已被停用，請洽管理員' });
    }

    const { cookie } = await createSession(user.id);
    return sendJson(res, 200, {
      message: '登入成功',
      user: {
        id: user.id,
        username: user.username,
        displayName: user.display_name,
        role: user.role,
        status: user.status
      }
    }, { 'Set-Cookie': cookie });
  } catch (err) {
    console.error('Login error:', err);
    return sendJson(res, 500, { error: err.message || '登入過程發生錯誤' });
  }
};
