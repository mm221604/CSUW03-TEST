const { getSql, ensureSchema } = require('../_lib/db');
const { getSessionUser, readJsonBody, sendJson } = require('../_lib/auth');

module.exports = async function handler(req, res) {
  try {
    const actor = await getSessionUser(req);
    if (!actor) {
      return sendJson(res, 401, { error: '請先登入' });
    }
    if (actor.role !== 'admin') {
      return sendJson(res, 403, { error: '權限不足，僅限管理員操作' });
    }

    await ensureSchema();
    const sql = getSql();

    if (req.method === 'GET') {
      const users = await sql`
        SELECT id, username, display_name, role, status, created_at
        FROM lab_users
        ORDER BY created_at ASC
      `;
      return sendJson(res, 200, {
        users: users.map(u => ({
          id: u.id,
          username: u.username,
          displayName: u.display_name,
          role: u.role,
          status: u.status,
          createdAt: u.created_at
        }))
      });
    }

    if (req.method === 'PATCH') {
      const body = await readJsonBody(req);
      const userId = Number(body.userId);
      const nextStatus = body.status;
      const nextRole = body.role;

      if (!Number.isInteger(userId) || userId <= 0) {
        return sendJson(res, 400, { error: '無效的使用者 ID' });
      }
      if (userId === actor.id && (nextStatus && nextStatus !== 'active' || nextRole && nextRole !== 'admin')) {
        return sendJson(res, 400, { error: '不可停用或降級目前登入中的管理員帳號' });
      }

      const validStatuses = ['active', 'pending', 'disabled'];
      const validRoles = ['admin', 'member'];

      if (nextStatus && !validStatuses.includes(nextStatus)) {
        return sendJson(res, 400, { error: '無效的帳號狀態' });
      }
      if (nextRole && !validRoles.includes(nextRole)) {
        return sendJson(res, 400, { error: '無效的角色設定' });
      }

      const existing = await sql`SELECT id, role, status FROM lab_users WHERE id = ${userId} LIMIT 1`;
      if (existing.length === 0) {
        return sendJson(res, 404, { error: '找不到該使用者' });
      }

      const finalStatus = nextStatus || existing[0].status;
      const finalRole = nextRole || existing[0].role;

      await sql`
        UPDATE lab_users
        SET status = ${finalStatus}, role = ${finalRole}
        WHERE id = ${userId}
      `;

      if (finalStatus !== 'active') {
        await sql`DELETE FROM lab_sessions WHERE user_id = ${userId}`;
      }

      return sendJson(res, 200, { message: '已更新帳號權限與狀態' });
    }

    if (req.method === 'DELETE') {
      const body = await readJsonBody(req);
      const userId = Number(body.userId);
      if (!Number.isInteger(userId) || userId <= 0) {
        return sendJson(res, 400, { error: '無效的使用者 ID' });
      }
      if (userId === actor.id) {
        return sendJson(res, 400, { error: '不可刪除目前登入中的管理員帳號' });
      }

      await sql`DELETE FROM lab_users WHERE id = ${userId}`;
      return sendJson(res, 200, { message: '已刪除該帳號' });
    }

    return sendJson(res, 405, { error: '不支援的 HTTP 方法' });
  } catch (err) {
    console.error('Admin users error:', err);
    return sendJson(res, 500, { error: err.message || '管理員操作失敗' });
  }
};
