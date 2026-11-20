/**
 * assets/js/excel-helper.js - 共通 Excel / CSV 匯入與匯出輔助函式
 */

export const ExcelHelper = {
  /**
   * 解析 CSV / TSV 格式文字字串
   * @param {string} text - 原始文字內容
   * @returns {Array<Array<string>>} 二維陣列
   */
  parseCsvText(text) {
    if (!text || typeof text !== 'string') return [];
    
    // 判斷是以 Tab 還是逗號分隔
    const firstLine = text.trim().split('\n')[0] || '';
    const delimiter = firstLine.includes('\t') ? '\t' : ',';

    const lines = text.trim().split(/\r\n|\n|\r/);
    return lines
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .map(line => {
        return line.split(delimiter).map(cell => cell.trim().replace(/^["']|["']$/g, ''));
      });
  },

  /**
   * 解析上傳的檔案 (支援 .xlsx, .xls, .csv)
   * @param {File} file 
   * @returns {Promise<Array<Array<any>>>}
   */
  async parseFile(file) {
    return new Promise((resolve, reject) => {
      const fileName = file.name.toLowerCase();

      if (fileName.endsWith('.csv') || fileName.endsWith('.txt')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const rows = this.parseCsvText(e.target.result);
            resolve(rows);
          } catch (err) {
            reject(err);
          }
        };
        reader.onerror = (err) => reject(err);
        reader.readAsText(file);
      } else if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
        // 使用 SheetJS
        if (typeof XLSX === 'undefined') {
          reject(new Error('Excel 解析套件 (SheetJS) 尚未載入，請確認網路連線或改用 CSV 上傳'));
          return;
        }
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
            resolve(rows);
          } catch (err) {
            reject(err);
          }
        };
        reader.onerror = (err) => reject(err);
        reader.readAsArrayBuffer(file);
      } else {
        reject(new Error('不支援的檔案格式，請上傳 .xlsx, .xls 或 .csv 檔'));
      }
    });
  },

  /**
   * 匯出並觸發瀏覽器下載 CSV 檔案
   * @param {Array<Array<any>>} rows 
   * @param {string} filename 
   */
  exportCsv(rows, filename = 'export.csv') {
    const csvContent = '\uFEFF' + rows.map(e => e.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    this.downloadBlob(blob, filename);
  },

  /**
   * 匯出並觸發瀏覽器下載 Excel (.xlsx) 檔案
   * @param {Array<Array<any>>} rows 
   * @param {string} filename 
   * @param {string} sheetName 
   */
  exportExcel(rows, filename = 'export.xlsx', sheetName = '數據結果') {
    if (typeof XLSX === 'undefined') {
      // 若無 SheetJS 則自動降級為 CSV 匯出
      const fallbackName = filename.replace(/\.xlsx$/i, '.csv');
      this.exportCsv(rows, fallbackName);
      return;
    }
    const ws = XLSX.utils.aoa_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    XLSX.writeFile(wb, filename);
  },

  /**
   * 通用 Blob 下載器
   */
  downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },

  /**
   * 產生標準命名格式的時間戳記字串：YYYYMMDD_HHmm
   */
  getTimestamp() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
  }
};
