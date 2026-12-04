const { deleteSession, sendJson } = require('../_lib/auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: '僅支援 POST 方法' });
  }
  try {
    const clearCookie = await deleteSession(req);
    return sendJson(res, 200, { message: '已登出' }, { 'Set-Cookie': clearCookie });
  } catch (err) {
    console.error('Logout error:', err);
    return sendJson(res, 500, { error: '登出失敗' });
  }
};
