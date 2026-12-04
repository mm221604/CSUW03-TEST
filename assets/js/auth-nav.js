/**
 * assets/js/auth-nav.js - 導覽列登入狀態顯示與登出控制
 */
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function initAuthNav(containerId = 'authNavContainer') {
  const container = document.getElementById(containerId);
  if (!container) return;

  const renderGuest = () => {
    container.innerHTML = `<a href="./login.html" class="btn btn-primary btn-sm">登入 / 註冊</a>`;
  };

  try {
    const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
    if (!res.ok) {
      renderGuest();
      return;
    }
    const data = await res.json();
    if (data && data.user) {
      container.innerHTML = `
        <div style="display: flex; align-items: center; gap: 0.6rem;">
          <span style="font-size: 0.85rem; color: var(--text-primary); font-weight: 600;">
            👤 ${escapeHtml(data.user.name)}
          </span>
          <button type="button" id="btnNavLogout" class="btn btn-secondary btn-sm">登出</button>
        </div>
      `;
      document.getElementById('btnNavLogout')?.addEventListener('click', async () => {
        await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
        renderGuest();
      });
    } else {
      renderGuest();
    }
  } catch {
    renderGuest();
  }
}
