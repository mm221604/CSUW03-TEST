/**
 * tools/units/app.js
 * 稀釋與單位換算核心邏輯
 */

import { LabUtils } from '../../assets/js/utils.js';
import { ExcelHelper } from '../../assets/js/excel-helper.js';

// DOM 快取
const dataTableBody = document.getElementById('dataTableBody');
const btnLoadSample = document.getElementById('btnLoadSample');
const btnAddRow = document.getElementById('btnAddRow');
const btnClearAll = document.getElementById('btnClearAll');
const btnCopyResults = document.getElementById('btnCopyResults');
const btnExportCsv = document.getElementById('btnExportCsv');
const btnExportExcel = document.getElementById('btnExportExcel');
const decimalSelect = document.getElementById('decimalSelect');
const sciNotationCheck = document.getElementById('sciNotationCheck');
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');

const statTotal = document.getElementById('statTotal');
const statSuccess = document.getElementById('statSuccess');
const statWarning = document.getElementById('statWarning');

// 內建 sample_results (2).csv 示範數據
const DEMO_ROWS = [
  { id: 'W-101', type: '水樣', element: 'Pb', rawConc: '3.42', unit: 'ug/L', df: '1', volume: '', weight: '' },
  { id: 'W-102', type: '水樣', element: 'Pb', rawConc: '0.0125', unit: 'mg/L', df: '5', volume: '', weight: '' },
  { id: 'W-103', type: '水樣', element: 'Cd', rawConc: '0.86', unit: 'ppb', df: '10', volume: '', weight: '' },
  { id: 'W-104', type: '水樣', element: 'As', rawConc: '12.3', unit: 'µg/L', df: '2', volume: '', weight: '' },
  { id: 'W-105', type: '水樣', element: 'Cu', rawConc: '0.215', unit: 'ppm', df: '20', volume: '', weight: '' },
  { id: 'W-106', type: '水樣', element: 'Cr', rawConc: '7.8', unit: 'ng/mL', df: '1', volume: '', weight: '' },
  { id: 'W-107 ', type: '水樣', element: 'Ni', rawConc: '4.05', unit: 'UG/L', df: '50', volume: '', weight: '' },
  { id: 'S-201', type: '土壤', element: 'Pb', rawConc: '25.6', unit: 'ug/L', df: '10', volume: '50', weight: '0.5012' },
  { id: 'S-202', type: '土壤', element: 'Cd', rawConc: '0.94', unit: 'ug/L', df: '1', volume: '50', weight: '0.4987' },
  { id: 'S-203', type: '土壤', element: 'Cu', rawConc: '0.0482', unit: 'mg/L', df: '10', volume: '50', weight: '0.5103' },
  { id: 'S-204', type: '土壤', element: 'Zn', rawConc: '1.37', unit: 'ppm', df: '20', volume: '100', weight: '1.0021' },
  { id: 'S-205', type: '土壤', element: 'As', rawConc: '18.9', unit: 'ppb', df: '5', volume: '50', weight: '0.4995' },
  { id: 'F-301', type: '食品', element: 'Pb', rawConc: '0.62', unit: 'ug/L', df: '1', volume: '25', weight: '0.2508' },
  { id: 'F-302', type: '食品', element: 'Cd', rawConc: '0.0011', unit: 'mg/L', df: '2', volume: '25', weight: '0.2496' },
  { id: 'F-303', type: '食品', element: 'As', rawConc: '3.7', unit: 'ng/mL', df: '1', volume: '25', weight: '0.2501' },
  { id: 'F-304', type: '食品', element: 'Hg', rawConc: '', unit: 'ug/L', df: '1', volume: '25', weight: '0.2512' }
];

document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  // 初始載入示範數據
  loadDataRows(DEMO_ROWS);
});

function setupEventListeners() {
  btnLoadSample.addEventListener('click', () => {
    loadDataRows(DEMO_ROWS);
    LabUtils.showToast('已載入 16 筆示範數據！', 'info');
  });

  btnAddRow.addEventListener('click', () => {
    appendTableRow({
      id: `Sample-${dataTableBody.children.length + 1}`,
      type: '水樣',
      element: 'Pb',
      rawConc: '',
      unit: 'ug/L',
      df: '1',
      volume: '',
      weight: ''
    });
    recalculateAll();
  });

  btnClearAll.addEventListener('click', () => {
    if (confirm('確定要清除表格中所有數據嗎？')) {
      dataTableBody.innerHTML = '';
      recalculateAll();
      LabUtils.showToast('已清空全部數據', 'info');
    }
  });

  decimalSelect.addEventListener('change', recalculateAll);
  sciNotationCheck.addEventListener('change', recalculateAll);

  btnCopyResults.addEventListener('click', copyResultsToClipboard);
  btnExportCsv.addEventListener('click', () => exportDataFile('csv'));
  btnExportExcel.addEventListener('click', () => exportDataFile('xlsx'));

  // 檔案拖曳與選取
  dropZone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', handleFileSelect);

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processImportFile(e.dataTransfer.files[0]);
    }
  });
}

/**
 * 載入資料列陣列至表格中
 */
function loadDataRows(rows) {
  dataTableBody.innerHTML = '';
  rows.forEach((r, idx) => {
    appendTableRow(r, idx + 1);
  });
  recalculateAll();
}

/**
 * 新增單一資料列至 DOM
 */
function appendTableRow(data, rowNum) {
  const tr = document.createElement('tr');
  const index = rowNum || (dataTableBody.children.length + 1);

  tr.innerHTML = `
    <td style="text-align: center; color: var(--text-muted); font-size: 0.8rem;" class="row-index">${index}</td>
    <td><input type="text" class="table-input f-id" value="${data.id || ''}" placeholder="編號"></td>
    <td>
      <select class="table-input f-type">
        <option value="水樣" ${data.type === '水樣' ? 'selected' : ''}>水樣</option>
        <option value="土壤" ${data.type === '土壤' ? 'selected' : ''}>土壤</option>
        <option value="食品" ${data.type === '食品' ? 'selected' : ''}>食品</option>
      </select>
    </td>
    <td><input type="text" class="table-input f-element" value="${data.element || ''}" placeholder="元素" style="width: 55px;"></td>
    <td><input type="number" step="any" class="table-input f-rawConc mono" value="${data.rawConc ?? ''}" placeholder="濃度"></td>
    <td>
      <input type="text" class="table-input f-unit" value="${data.unit || 'ug/L'}" placeholder="單位" style="width: 75px;">
    </td>
    <td><input type="number" step="any" min="0" class="table-input f-df mono" value="${data.df || '1'}" placeholder="DF"></td>
    <td><input type="number" step="any" min="0" class="table-input f-vol mono" value="${data.volume || ''}" placeholder="mL"></td>
    <td><input type="number" step="any" min="0" class="table-input f-weight mono" value="${data.weight || ''}" placeholder="g"></td>
    
    <!-- 換算結果欄位 -->
    <td class="td-result mono f-res-norm">-</td>
    <td class="td-result mono f-res-report">-</td>
    <td class="td-result f-res-unit">-</td>

    <td style="text-align: center;">
      <button class="btn btn-danger btn-sm btn-row-del" title="刪除此列">✕</button>
    </td>
  `;

  // 綁定輸入時即時重算
  tr.querySelectorAll('input, select').forEach(el => {
    el.addEventListener('input', () => recalculateRow(tr));
  });

  // 刪除按鈕
  tr.querySelector('.btn-row-del').addEventListener('click', () => {
    tr.remove();
    updateRowIndices();
    recalculateAll();
  });

  dataTableBody.appendChild(tr);
}

/**
 * 更新行號 (1, 2, 3...)
 */
function updateRowIndices() {
  const rows = dataTableBody.querySelectorAll('tr');
  rows.forEach((r, idx) => {
    const idxCell = r.querySelector('.row-index');
    if (idxCell) idxCell.textContent = idx + 1;
  });
}

/**
 * 單位轉換倍率解析
 * 返回對齊至 µg/L 的乘數；無法識別則回傳 null
 */
function parseUnitMultiplier(rawUnit) {
  if (!rawUnit) return null;
  // 正規化：去掉前後空白、全轉小寫、微米符號替換
  const clean = rawUnit.trim().toLowerCase().replace(/µ/g, 'u');

  if (clean === 'ug/l' || clean === 'ppb' || clean === 'ng/ml') {
    return 1;
  }
  if (clean === 'mg/l' || clean === 'ppm') {
    return 1000;
  }
  return null;
}

/**
 * 單列計算與 UI 更新
 */
function recalculateRow(tr) {
  const decimals = parseInt(decimalSelect.value, 10);
  const useScientific = sciNotationCheck.checked;

  const idInput = tr.querySelector('.f-id');
  const type = tr.querySelector('.f-type').value.trim();
  const rawConcStr = tr.querySelector('.f-rawConc').value.trim();
  const unitStr = tr.querySelector('.f-unit').value.trim();
  const dfStr = tr.querySelector('.f-df').value.trim();
  const volStr = tr.querySelector('.f-vol').value.trim();
  const weightStr = tr.querySelector('.f-weight').value.trim();

  const resNorm = tr.querySelector('.f-res-norm');
  const resReport = tr.querySelector('.f-res-report');
  const resUnit = tr.querySelector('.f-res-unit');

  // 資料清洗：編號前後自動去除空白
  const cleanId = idInput.value.trim();

  // 預設稀釋倍數為 1
  let df = 1;
  if (LabUtils.isValidNumber(dfStr) && parseFloat(dfStr) > 0) {
    df = parseFloat(dfStr);
  }

  // 1. 檢查上機濃度是否缺失
  if (!LabUtils.isValidNumber(rawConcStr)) {
    tr.classList.add('row-warning');
    resNorm.innerHTML = `<span class="status-tag error">缺失</span>`;
    resReport.innerHTML = `<span class="status-tag error">資料缺失</span>`;
    resUnit.textContent = type === '水樣' ? 'µg/L' : 'mg/kg';
    return { ok: false, cleanId };
  }

  const rawConc = parseFloat(rawConcStr);

  // 2. 檢查單位
  const multiplier = parseUnitMultiplier(unitStr);
  if (multiplier === null) {
    tr.classList.add('row-warning');
    resNorm.innerHTML = `<span class="status-tag error">未知單位</span>`;
    resReport.innerHTML = `<span class="status-tag error">無法換算</span>`;
    resUnit.textContent = '-';
    return { ok: false, cleanId };
  }

  // 標準化上機濃度 (µg/L)
  const normConc = rawConc * multiplier;
  resNorm.textContent = LabUtils.formatNumber(normConc, decimals, useScientific);

  // 3. 依樣品類型計算報告濃度
  if (type === '水樣') {
    // 水樣公式：C_norm * DF (µg/L)
    const reportVal = normConc * df;
    tr.classList.remove('row-warning');
    resReport.textContent = LabUtils.formatNumber(reportVal, decimals, useScientific);
    resReport.style.color = 'var(--primary)';
    resUnit.innerHTML = '<strong>µg/L</strong>';
    return { ok: true, cleanId };
  } else {
    // 土壤或食品：需檢驗定容體積 (V) 與稱樣重 (W)
    if (!LabUtils.isValidNumber(volStr) || !LabUtils.isValidNumber(weightStr) || parseFloat(volStr) <= 0 || parseFloat(weightStr) <= 0) {
      tr.classList.add('row-warning');
      resReport.innerHTML = `<span class="status-tag error">參數不全</span>`;
      resUnit.textContent = 'mg/kg';
      return { ok: false, cleanId };
    }

    const V = parseFloat(volStr);
    const W = parseFloat(weightStr);

    // 固體換算公式：(C_norm * DF * V) / (W * 1000) (mg/kg)
    const reportVal = (normConc * df * V) / (W * 1000);
    tr.classList.remove('row-warning');
    resReport.textContent = LabUtils.formatNumber(reportVal, decimals, useScientific);
    resReport.style.color = 'var(--success)';
    resUnit.innerHTML = '<strong>mg/kg</strong>';
    return { ok: true, cleanId };
  }
}

/**
 * 全表格重新計算與統計更新
 */
function recalculateAll() {
  const rows = Array.from(dataTableBody.querySelectorAll('tr'));
  let total = rows.length;
  let successCount = 0;
  let warningCount = 0;

  rows.forEach(tr => {
    const res = recalculateRow(tr);
    if (res.ok) {
      successCount++;
    } else {
      warningCount++;
    }
  });

  statTotal.textContent = total;
  statSuccess.textContent = successCount;
  statWarning.textContent = warningCount;
}

/**
 * 複製計算結果至剪貼簿
 */
function copyResultsToClipboard() {
  const rows = Array.from(dataTableBody.querySelectorAll('tr'));
  if (rows.length === 0) {
    LabUtils.showToast('表格內無資料可複製', 'warning');
    return;
  }

  let text = `樣品編號\t樣品類型\t元素\t原始上機濃度\t原始單位\t稀釋倍數\t定容體積(mL)\t樣品重(g)\t標準化上機(µg/L)\t最終報告濃度\t報告單位\n`;

  rows.forEach(tr => {
    const id = tr.querySelector('.f-id').value.trim();
    const type = tr.querySelector('.f-type').value;
    const element = tr.querySelector('.f-element').value.trim();
    const rawConc = tr.querySelector('.f-rawConc').value.trim();
    const unit = tr.querySelector('.f-unit').value.trim();
    const df = tr.querySelector('.f-df').value.trim() || '1';
    const vol = tr.querySelector('.f-vol').value.trim();
    const weight = tr.querySelector('.f-weight').value.trim();
    const norm = tr.querySelector('.f-res-norm').innerText.trim();
    const report = tr.querySelector('.f-res-report').innerText.trim();
    const rUnit = tr.querySelector('.f-res-unit').innerText.trim();

    text += `${id}\t${type}\t${element}\t${rawConc}\t${unit}\t${df}\t${vol}\t${weight}\t${norm}\t${report}\t${rUnit}\n`;
  });

  LabUtils.copyToClipboard(text, '已複製 11 欄完整對照表至剪貼簿！');
}

/**
 * 匯出 CSV 或 Excel 檔案
 */
function exportDataFile(format = 'xlsx') {
  const rows = Array.from(dataTableBody.querySelectorAll('tr'));
  if (rows.length === 0) {
    LabUtils.showToast('表格內無資料可匯出', 'warning');
    return;
  }

  const exportData = [
    ['樣品編號', '樣品類型', '元素', '原始上機濃度', '原始單位', '稀釋倍數', '定容體積 (mL)', '樣品重 (g)', '標準化上機 (µg/L)', '最終報告濃度', '報告單位']
  ];

  rows.forEach(tr => {
    exportData.push([
      tr.querySelector('.f-id').value.trim(),
      tr.querySelector('.f-type').value,
      tr.querySelector('.f-element').value.trim(),
      tr.querySelector('.f-rawConc').value.trim(),
      tr.querySelector('.f-unit').value.trim(),
      tr.querySelector('.f-df').value.trim() || '1',
      tr.querySelector('.f-vol').value.trim(),
      tr.querySelector('.f-weight').value.trim(),
      tr.querySelector('.f-res-norm').innerText.trim(),
      tr.querySelector('.f-res-report').innerText.trim(),
      tr.querySelector('.f-res-unit').innerText.trim()
    ]);
  });

  const timestamp = ExcelHelper.getTimestamp();
  if (format === 'xlsx') {
    const filename = `稀釋單位換算_${timestamp}.xlsx`;
    ExcelHelper.exportExcel(exportData, filename, '換算報告');
    LabUtils.showToast(`已匯出 Excel：${filename}`, 'success');
  } else {
    const filename = `稀釋單位換算_${timestamp}.csv`;
    ExcelHelper.exportCsv(exportData, filename);
    LabUtils.showToast(`已匯出 CSV：${filename}`, 'success');
  }
}

/**
 * 檔案選取與匯入處理
 */
function handleFileSelect(e) {
  if (e.target.files && e.target.files[0]) {
    processImportFile(e.target.files[0]);
  }
}

async function processImportFile(file) {
  try {
    const rawRows = await ExcelHelper.parseFile(file);
    if (!rawRows || rawRows.length < 2) {
      LabUtils.showToast('上傳檔案內無足夠資料列', 'warning');
      return;
    }

    // 欄位對應（標頭列偵測）
    const header = rawRows[0].map(h => String(h).trim().toLowerCase());
    
    // 找出各欄位索引
    const findIdx = (keywords) => header.findIndex(h => keywords.some(k => h.includes(k)));

    const idIdx = findIdx(['編號', '樣品編號', 'sample', 'id']);
    const typeIdx = findIdx(['類型', '樣品類型', 'matrix', 'type']);
    const elemIdx = findIdx(['元素', 'element']);
    const concIdx = findIdx(['上機濃度', '濃度', 'conc']);
    const unitIdx = findIdx(['單位', 'unit']);
    const dfIdx = findIdx(['稀釋', '倍數', 'df']);
    const volIdx = findIdx(['體積', '定容', 'volume', 'ml']);
    const weightIdx = findIdx(['重', '樣品重', 'weight', 'g']);

    const parsedData = [];
    for (let i = 1; i < rawRows.length; i++) {
      const row = rawRows[i];
      if (!row || row.length === 0 || row.every(c => c === '')) continue;

      parsedData.push({
        id: idIdx !== -1 ? String(row[idIdx] || '') : (row[0] || `S-${i}`),
        type: typeIdx !== -1 ? String(row[typeIdx] || '水樣') : (row[1] || '水樣'),
        element: elemIdx !== -1 ? String(row[elemIdx] || '') : (row[2] || ''),
        rawConc: concIdx !== -1 ? String(row[concIdx] ?? '') : (row[3] ?? ''),
        unit: unitIdx !== -1 ? String(row[unitIdx] || 'ug/L') : (row[4] || 'ug/L'),
        df: dfIdx !== -1 ? String(row[dfIdx] || '1') : (row[5] || '1'),
        volume: volIdx !== -1 ? String(row[volIdx] || '') : (row[6] || ''),
        weight: weightIdx !== -1 ? String(row[weightIdx] || '') : (row[7] || '')
      });
    }

    if (parsedData.length === 0) {
      LabUtils.showToast('無法解析有效數據列', 'warning');
      return;
    }

    loadDataRows(parsedData);
    LabUtils.showToast(`成功匯入並換算 ${parsedData.length} 筆樣品數據！`, 'success');
  } catch (err) {
    console.error(err);
    LabUtils.showToast(`匯入失敗: ${err.message}`, 'danger');
  }
}
