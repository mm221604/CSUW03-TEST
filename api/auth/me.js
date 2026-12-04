const { getSessionUser, sendJson } = require('../_lib/auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: '僅支援 GET 方法' });
  }
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return sendJson(res, 401, { authenticated: false });
    }
    return sendJson(res, 200, { authenticated: true, user });
  } catch (err) {
    console.error('Auth me error:', err);
    return sendJson(res, 500, { error: '驗證階段發生錯誤' });
  }
};
