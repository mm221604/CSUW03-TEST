/**
 * assets/js/utils.js - 實驗室工具箱共通工具函式
 */

export const LabUtils = {
  /**
   * 數值格式化：依據設定的小數點位數與科學記號開關進行轉換
   * @param {number|string} val - 要格式化的數值
   * @param {number} decimals - 小數點位數 (0~10)
   * @param {boolean} useScientific - 是否使用科學記號
   * @param {boolean} asHtml - 是否輸出為 HTML 上標格式 (10<sup>-3</sup>)
   * @returns {string} 格式化字串
   */
  formatNumber(val, decimals = 4, useScientific = false, asHtml = false) {
    if (val === null || val === undefined || isNaN(Number(val))) {
      return '-';
    }
    const num = Number(val);
    if (!isFinite(num)) {
      return num > 0 ? '∞' : '-∞';
    }

    if (useScientific) {
      const expStr = num.toExponential(decimals);
      if (!asHtml) return expStr;

      // 轉換成 1.23 × 10⁻⁴ 格式
      const [coeff, exp] = expStr.split('e');
      const expNum = parseInt(exp, 10);
      return `${coeff} × 10<sup>${expNum}</sup>`;
    }

    return num.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      useGrouping: false
    });
  },

  /**
   * 檢查輸入是否為有效數值
   */
  isValidNumber(val) {
    if (val === null || val === undefined || val === '') return false;
    const num = Number(val);
    return !isNaN(num) && isFinite(num);
  },

  /**
   * 一鍵複製文字到剪貼簿
   * @param {string} text - 要複製的文字
   * @param {string} successMessage - 成功訊息
   */
  async copyToClipboard(text, successMessage = '已複製到剪貼簿！') {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        // Fallback
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      this.showToast(successMessage, 'success');
      return true;
    } catch (err) {
      console.error('複製失敗:', err);
      this.showToast('複製失敗，請手動選取複製', 'danger');
      return false;
    }
  },

  /**
   * 輕量浮動提示 (Toast)
   */
  showToast(message, type = 'info') {
    let container = document.getElementById('lab-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'lab-toast-container';
      container.style.cssText = `
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 9999;
        display: flex;
        flex-direction: column;
        gap: 8px;
        pointer-events: none;
      `;
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    const bgColors = {
      success: '#2e7d32',
      danger: '#d32f2f',
      warning: '#ed6c02',
      info: '#1976d2'
    };
    toast.style.cssText = `
      background-color: ${bgColors[type] || bgColors.info};
      color: #fff;
      padding: 10px 18px;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      font-size: 0.9rem;
      font-weight: 500;
      opacity: 0;
      transform: translateY(10px);
      transition: all 0.25s ease;
      pointer-events: auto;
    `;
    toast.textContent = message;
    container.appendChild(toast);

    // 動畫進入
    requestAnimationFrame(() => {
      toast.style.opacity = '1';
      toast.style.transform = 'translateY(0)';
    });

    // 2.5 秒後消失
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      setTimeout(() => {
        if (toast.parentElement) toast.parentElement.removeChild(toast);
      }, 300);
    }, 2500);
  },

  /**
   * 線性回歸運算 (最小平方法 OLS)
   * 計算 y = m*x + b
   * @param {Array<{x: number, y: number}>} points
   * @returns {{ slope: number, intercept: number, r: number, r2: number, n: number }}
   */
  linearRegression(points) {
    const validPoints = points.filter(p => this.isValidNumber(p.x) && this.isValidNumber(p.y));
    const n = validPoints.length;
    if (n < 2) {
      return { slope: null, intercept: null, r: null, r2: null, n };
    }

    let sumX = 0;
    let sumY = 0;
    let sumXY = 0;
    let sumXX = 0;
    let sumYY = 0;

    for (const p of validPoints) {
      sumX += p.x;
      sumY += p.y;
      sumXY += p.x * p.y;
      sumXX += p.x * p.x;
      sumYY += p.y * p.y;
    }

    const denominator = (n * sumXX - sumX * sumX);
    if (denominator === 0) {
      return { slope: null, intercept: null, r: null, r2: null, n };
    }

    const slope = (n * sumXY - sumX * sumY) / denominator;
    const intercept = (sumY - slope * sumX) / n;

    // 計算相關係數 r 與決定係數 r2
    const numR = (n * sumXY - sumX * sumY);
    const denR = Math.sqrt((n * sumXX - sumX * sumX) * (n * sumYY - sumY * sumY));
    const r = denR === 0 ? 0 : (numR / denR);
    const r2 = r * r;

    return { slope, intercept, r, r2, n };
  }
};
