/**
 * assets/js/auth-guard.js - 全站登入保護與導覽列使用者狀態
 */
document.documentElement.style.visibility = 'hidden';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function redirectToLogin() {
  const next = encodeURIComponent(window.location.pathname + window.location.search);
  window.location.replace(`/login.html?next=${next}`);
}

function injectNavbarUser(user) {
  const navbar = document.querySelector('.navbar');
  if (!navbar || document.getElementById('authUserBar')) return;

  const bar = document.createElement('div');
  bar.id = 'authUserBar';
  bar.style.cssText = 'display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap;';

  const roleBadge = user.role === 'admin'
    ? '<span class="badge badge-primary" style="font-size: 0.75rem;">管理員</span>'
    : '<span class="badge badge-success" style="font-size: 0.75rem;">成員</span>';

  const adminLink = user.role === 'admin'
    ? '<a href="/admin.html" class="btn btn-outline btn-sm">⚙️ 帳號管理</a>'
    : '';

  bar.innerHTML = `
    <span style="font-size: 0.85rem; color: var(--text-primary); font-weight: 500;">
      👤 ${escapeHtml(user.displayName)}
    </span>
    ${roleBadge}
    ${adminLink}
    <button id="btnGlobalLogout" class="btn btn-secondary btn-sm">登出</button>
  `;

  navbar.appendChild(bar);

  document.getElementById('btnGlobalLogout').addEventListener('click', async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    } finally {
      window.location.replace('/login.html');
    }
  });
}

async function initAuthGuard() {
  try {
    const res = await fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' });

    // 本機純靜態 server.js 無 /api 路由時僅於 localhost 放行並提示
    const isLocalhost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
    if (res.status === 404 && isLocalhost) {
      document.documentElement.style.visibility = 'visible';
      window.__CURRENT_USER__ = null;
      import('./assistant.js').catch(err => console.error('Assistant load error:', err));
      return null;
    }

    if (!res.ok) {
      redirectToLogin();
      return null;
    }

    const data = await res.json();
    if (!data.authenticated || !data.user) {
      redirectToLogin();
      return null;
    }

    window.__CURRENT_USER__ = data.user;
    document.documentElement.style.visibility = 'visible';

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => injectNavbarUser(data.user));
    } else {
      injectNavbarUser(data.user);
    }

    window.dispatchEvent(new CustomEvent('lab-auth-ready', { detail: data.user }));
    import('./assistant.js').catch(err => console.error('Assistant load error:', err));
    return data.user;
  } catch (err) {
    console.error('Auth guard error:', err);
    redirectToLogin();
    return null;
  }
}

export const authReady = initAuthGuard();
