const { getSql, ensureSchema } = require('../_lib/db');
const { hashPassword, createSession, readJsonBody, sendJson } = require('../_lib/auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: '僅支援 POST 方法' });
  }

  try {
    const body = await readJsonBody(req);
    const username = String(body.username || '').trim().toLowerCase();
    const displayName = String(body.displayName || '').trim();
    const password = String(body.password || '');

    if (!/^[a-z0-9_.-]{3,32}$/.test(username)) {
      return sendJson(res, 400, { error: '帳號需為 3～32 碼英數字、底線、點或減號' });
    }
    if (!displayName || displayName.length > 60) {
      return sendJson(res, 400, { error: '請輸入顯示名稱（60 字以內）' });
    }
    if (password.length < 8) {
      return sendJson(res, 400, { error: '密碼長度至少需 8 個字元' });
    }

    await ensureSchema();
    const sql = getSql();

    const existing = await sql`SELECT id FROM lab_users WHERE username = ${username} LIMIT 1`;
    if (existing.length > 0) {
      return sendJson(res, 409, { error: '此帳號已被註冊，請更換其他帳號' });
    }

    const countRows = await sql`SELECT COUNT(*)::int AS cnt FROM lab_users`;
    const isFirstUser = countRows[0].cnt === 0;
    const role = isFirstUser ? 'admin' : 'member';
    const status = isFirstUser ? 'active' : 'pending';
    const passwordHash = hashPassword(password);

    const inserted = await sql`
      INSERT INTO lab_users (username, display_name, password_hash, role, status)
      VALUES (${username}, ${displayName}, ${passwordHash}, ${role}, ${status})
      RETURNING id, username, display_name, role, status
    `;
    const user = inserted[0];

    if (isFirstUser) {
      const { cookie } = await createSession(user.id);
      return sendJson(res, 201, {
        message: '已建立首位管理員帳號並自動登入',
        autoLogin: true,
        user: {
          id: user.id,
          username: user.username,
          displayName: user.display_name,
          role: user.role,
          status: user.status
        }
      }, { 'Set-Cookie': cookie });
    }

    return sendJson(res, 201, {
      message: '註冊成功！請等待管理員核准啟用帳號後再登入。',
      autoLogin: false,
      user: {
        id: user.id,
        username: user.username,
        displayName: user.display_name,
        role: user.role,
        status: user.status
      }
    });
  } catch (err) {
    console.error('Register error:', err);
    return sendJson(res, 500, { error: err.message || '註冊過程發生錯誤' });
  }
};
