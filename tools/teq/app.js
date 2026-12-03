import { LabUtils } from '../../assets/js/utils.js';
import { ExcelHelper } from '../../assets/js/excel-helper.js';

/** 17 種標準 2,3,7,8-取代 PCDD/Fs 同源物順序 */
const CONGENER_LIST = [
  '2,3,7,8-TeCDD',
  '1,2,3,7,8-PeCDD',
  '1,2,3,4,7,8-HxCDD',
  '1,2,3,6,7,8-HxCDD',
  '1,2,3,7,8,9-HxCDD',
  '1,2,3,4,6,7,8-HpCDD',
  'OCDD',
  '2,3,7,8-TeCDF',
  '1,2,3,7,8-PeCDF',
  '2,3,4,7,8-PeCDF',
  '1,2,3,4,7,8-HxCDF',
  '1,2,3,6,7,8-HxCDF',
  '2,3,4,6,7,8-HxCDF',
  '1,2,3,7,8,9-HxCDF',
  '1,2,3,4,6,7,8-HpCDF',
  '1,2,3,4,7,8,9-HpCDF',
  'OCDF'
];

/** 內建 TEF 標準權重表 */
const TEF_PRESETS = {
  WHO2005: {
    '2,3,7,8-TeCDD': 1,
    '1,2,3,7,8-PeCDD': 1,
    '1,2,3,4,7,8-HxCDD': 0.1,
    '1,2,3,6,7,8-HxCDD': 0.1,
    '1,2,3,7,8,9-HxCDD': 0.1,
    '1,2,3,4,6,7,8-HpCDD': 0.01,
    'OCDD': 0.0003,
    '2,3,7,8-TeCDF': 0.1,
    '1,2,3,7,8-PeCDF': 0.03,
    '2,3,4,7,8-PeCDF': 0.3,
    '1,2,3,4,7,8-HxCDF': 0.1,
    '1,2,3,6,7,8-HxCDF': 0.1,
    '2,3,4,6,7,8-HxCDF': 0.1,
    '1,2,3,7,8,9-HxCDF': 0.1,
    '1,2,3,4,6,7,8-HpCDF': 0.01,
    '1,2,3,4,7,8,9-HpCDF': 0.01,
    'OCDF': 0.0003
  },
  WHO1998: {
    '2,3,7,8-TeCDD': 1,
    '1,2,3,7,8-PeCDD': 1,
    '1,2,3,4,7,8-HxCDD': 0.1,
    '1,2,3,6,7,8-HxCDD': 0.1,
    '1,2,3,7,8,9-HxCDD': 0.1,
    '1,2,3,4,6,7,8-HpCDD': 0.01,
    'OCDD': 0.0001,
    '2,3,7,8-TeCDF': 0.1,
    '1,2,3,7,8-PeCDF': 0.05,
    '2,3,4,7,8-PeCDF': 0.5,
    '1,2,3,4,7,8-HxCDF': 0.1,
    '1,2,3,6,7,8-HxCDF': 0.1,
    '2,3,4,6,7,8-HxCDF': 0.1,
    '1,2,3,7,8,9-HxCDF': 0.1,
    '1,2,3,4,6,7,8-HpCDF': 0.01,
    '1,2,3,4,7,8,9-HpCDF': 0.01,
    'OCDF': 0.0001
  },
  ITEF: {
    '2,3,7,8-TeCDD': 1,
    '1,2,3,7,8-PeCDD': 0.5,
    '1,2,3,4,7,8-HxCDD': 0.1,
    '1,2,3,6,7,8-HxCDD': 0.1,
    '1,2,3,7,8,9-HxCDD': 0.1,
    '1,2,3,4,6,7,8-HpCDD': 0.01,
    'OCDD': 0.001,
    '2,3,7,8-TeCDF': 0.1,
    '1,2,3,7,8-PeCDF': 0.05,
    '2,3,4,7,8-PeCDF': 0.5,
    '1,2,3,4,7,8-HxCDF': 0.1,
    '1,2,3,6,7,8-HxCDF': 0.1,
    '2,3,4,6,7,8-HxCDF': 0.1,
    '1,2,3,7,8,9-HxCDF': 0.1,
    '1,2,3,4,6,7,8-HpCDF': 0.01,
    '1,2,3,4,7,8,9-HpCDF': 0.01,
    'OCDF': 0.001
  }
};

/** 應用程式狀態 */
const state = {
  rawRows: [], // [{ sample, congener, concRaw, dlRaw, recoveryRaw }]
  customTefMap: null,
  tefStandard: 'WHO2005',
  ndMode: 'middle', // 'lower' | 'middle' | 'upper'
  recMin: 50,
  recMax: 130,
  decimals: 4,
  useScientific: false,
  selectedSample: '',
  contribChartMode: 'single', // 'single' | 'stacked'
  computedSamples: [],
  charts: {
    sample: null,
    contrib: null
  }
};

/** DOM 參照 */
const el = {
  btnLoadSample: document.getElementById('btnLoadSample'),
  btnClearAll: document.getElementById('btnClearAll'),
  tefSelect: document.getElementById('tefSelect'),
  btnUploadTef: document.getElementById('btnUploadTef'),
  tefFileInput: document.getElementById('tefFileInput'),
  ndModeSelect: document.getElementById('ndModeSelect'),
  recMinInput: document.getElementById('recMinInput'),
  recMaxInput: document.getElementById('recMaxInput'),
  decimalSelect: document.getElementById('decimalSelect'),
  sciNotationCheck: document.getElementById('sciNotationCheck'),
  dataStatusHint: document.getElementById('dataStatusHint'),
  dropzone: document.getElementById('dropzone'),
  dataFileInput: document.getElementById('dataFileInput'),
  pasteTextarea: document.getElementById('pasteTextarea'),
  btnParsePaste: document.getElementById('btnParsePaste'),
  manualSampleName: document.getElementById('manualSampleName'),
  manualTableBody: document.getElementById('manualTableBody'),
  btnApplyManual: document.getElementById('btnApplyManual'),
  resultsSection: document.getElementById('resultsSection'),
  statSampleCount: document.getElementById('statSampleCount'),
  statAvgTeq: document.getElementById('statAvgTeq'),
  statNdCount: document.getElementById('statNdCount'),
  statQcWarnCount: document.getElementById('statQcWarnCount'),
  summaryTableBody: document.getElementById('summaryTableBody'),
  detailSampleSelect: document.getElementById('detailSampleSelect'),
  detailTableBody: document.getElementById('detailTableBody'),
  btnCopySummary: document.getElementById('btnCopySummary'),
  btnExportExcel: document.getElementById('btnExportExcel'),
  btnExportCsv: document.getElementById('btnExportCsv'),
  contribChartMode: document.getElementById('contribChartMode'),
  btnDownloadSampleChart: document.getElementById('btnDownloadSampleChart'),
  btnDownloadContribChart: document.getElementById('btnDownloadContribChart')
};

/** HTML 跳脫防呆 */
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * RFC-4180 相容之 CSV / TSV 解析器（可正確處理含逗號的引號欄位，如 "2,3,7,8-TeCDD"）
 */
function parseDelimitedText(text) {
  if (!text || typeof text !== 'string') return [];
  const cleanText = text.replace(/^\uFEFF/, '').trim();
  if (!cleanText) return [];

  const firstLine = cleanText.split(/\r\n|\n|\r/)[0] || '';
  const delimiter = firstLine.includes('\t') ? '\t' : ',';

  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(cell.trim());
        if (row.some(c => c !== '')) rows.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell.trim());
        if (row.some(c => c !== '')) rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }

  row.push(cell.trim());
  if (row.some(c => c !== '')) rows.push(row);
  return rows;
}

/** 讀取上傳檔案（支援含引號逗號的 CSV 與 Excel） */
async function readUploadedRows(file) {
  const name = file.name.toLowerCase();
  if (name.endsWith('.csv') || name.endsWith('.txt')) {
    const text = await file.text();
    return parseDelimitedText(text);
  }
  if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    return ExcelHelper.parseFile(file);
  }
  throw new Error('不支援的檔案格式，請上傳 .csv、.xlsx 或 .xls');
}

/** 取得目前啟用的 TEF 對照表 */
function getActiveTefMap() {
  if (state.tefStandard === 'CUSTOM' && state.customTefMap) {
    return state.customTefMap;
  }
  return TEF_PRESETS[state.tefStandard] || TEF_PRESETS.WHO2005;
}

/** 數值格式化輔助 */
function fmt(val, isHtml = false) {
  return LabUtils.formatNumber(val, state.decimals, state.useScientific, isHtml);
}

/** 初始化單一樣品手動輸入表 */
function renderManualTable() {
  const tefMap = getActiveTefMap();
  el.manualTableBody.innerHTML = CONGENER_LIST.map((cong, idx) => {
    const tef = tefMap[cong] ?? '-';
    return `
      <tr data-congener="${escapeHtml(cong)}">
        <td><strong>${escapeHtml(cong)}</strong></td>
        <td class="num-cell">${tef}</td>
        <td><input type="text" class="form-control manual-conc" placeholder="數值或 ND" data-idx="${idx}"></td>
        <td><input type="number" step="any" class="form-control manual-dl" placeholder="例如 0.1" data-idx="${idx}"></td>
        <td><input type="number" step="any" class="form-control manual-rec" placeholder="例如 85.0" data-idx="${idx}"></td>
      </tr>
    `;
  }).join('');
}

/** 將二維陣列解析為標準 rawRows */
function normalizeSampleRows(rows) {
  if (!rows || rows.length < 2) {
    throw new Error('資料列數不足，請確認包含標題列與至少一筆數據');
  }

  const headers = rows[0].map(h => String(h ?? '').trim().toLowerCase());
  const findCol = (patterns) => headers.findIndex(h => patterns.some(p => h.includes(p)));

  const idxSample = findCol(['sample', '樣品']);
  const idxCong = findCol(['congener', '同源物', '化合物']);
  const idxConc = findCol(['conc', '濃度']);
  const idxDl = findCol(['dl', '偵測極限', 'lod']);
  const idxRec = findCol(['recovery', '13c', '回收率']);

  if (idxCong === -1 || idxConc === -1) {
    throw new Error('無法辨識必要欄位（Congener / Conc），請確認標題列名稱');
  }

  const parsed = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.every(c => String(c ?? '').trim() === '')) continue;

    const sample = idxSample >= 0 ? String(r[idxSample] ?? '').trim() : 'Sample-01';
    const congener = String(r[idxCong] ?? '').trim().replace(/^["']|["']$/g, '');
    if (!congener) continue;

    parsed.push({
      sample: sample || 'Sample-01',
      congener,
      concRaw: String(r[idxConc] ?? '').trim(),
      dlRaw: idxDl >= 0 ? String(r[idxDl] ?? '').trim() : '',
      recoveryRaw: idxRec >= 0 ? String(r[idxRec] ?? '').trim() : ''
    });
  }

  if (parsed.length === 0) {
    throw new Error('未解析到任何有效數據列');
  }
  return parsed;
}

/** 判斷是否為 ND 未檢出 */
function isNdValue(raw) {
  const s = String(raw ?? '').trim().toUpperCase();
  return s === '' || s === 'ND' || s === '<DL' || s === '<LOD' || s.startsWith('<');
}

/** 執行所有樣品的 TEQ 計算與品管統計 */
function computeAll() {
  if (state.rawRows.length === 0) {
    state.computedSamples = [];
    el.resultsSection.style.display = 'none';
    el.dataStatusHint.textContent = '尚未載入樣品資料';
    return;
  }

  const tefMap = getActiveTefMap();
  const sampleMap = new Map();

  for (const row of state.rawRows) {
    if (!sampleMap.has(row.sample)) {
      sampleMap.set(row.sample, []);
    }

    const tef = tefMap[row.congener];
    const hasTef = LabUtils.isValidNumber(tef);
    const tefVal = hasTef ? Number(tef) : 0;

    const isNd = isNdValue(row.concRaw);
    const isConcNum = !isNd && LabUtils.isValidNumber(row.concRaw);
    const concNum = isConcNum ? Number(row.concRaw) : 0;
    const dlNum = LabUtils.isValidNumber(row.dlRaw) ? Number(row.dlRaw) : 0;

    const effLower = isConcNum ? concNum : 0;
    const effMiddle = isConcNum ? concNum : (isNd ? 0.5 * dlNum : 0);
    const effUpper = isConcNum ? concNum : (isNd ? dlNum : 0);

    const teqLower = effLower * tefVal;
    const teqMiddle = effMiddle * tefVal;
    const teqUpper = effUpper * tefVal;

    const hasRec = LabUtils.isValidNumber(row.recoveryRaw);
    const recNum = hasRec ? Number(row.recoveryRaw) : null;
    let qcStatus = 'missing';
    if (hasRec) {
      qcStatus = (recNum >= state.recMin && recNum <= state.recMax) ? 'ok' : 'warn';
    }

    sampleMap.get(row.sample).push({
      ...row,
      tef: hasTef ? tefVal : null,
      isNd,
      isInvalidConc: !isNd && !isConcNum,
      concNum: isConcNum ? concNum : null,
      dlNum: LabUtils.isValidNumber(row.dlRaw) ? dlNum : null,
      eff: { lower: effLower, middle: effMiddle, upper: effUpper },
      teq: { lower: teqLower, middle: teqMiddle, upper: teqUpper },
      recNum,
      qcStatus
    });
  }

  const samples = [];
  for (const [sampleName, items] of sampleMap.entries()) {
    const totals = { lower: 0, middle: 0, upper: 0 };
    let ndCount = 0;
    let qcWarnCount = 0;

    for (const item of items) {
      totals.lower += item.teq.lower;
      totals.middle += item.teq.middle;
      totals.upper += item.teq.upper;
      if (item.isNd) ndCount++;
      if (item.qcStatus === 'warn') qcWarnCount++;
    }

    // 計算目前選定模式的貢獻百分比
    const activeTotal = totals[state.ndMode];
    for (const item of items) {
      item.contribPct = activeTotal > 0 ? (item.teq[state.ndMode] / activeTotal) * 100 : 0;
    }

    samples.push({
      sampleName,
      items,
      totals,
      ndCount,
      qcWarnCount
    });
  }

  state.computedSamples = samples;
  if (!samples.some(s => s.sampleName === state.selectedSample)) {
    state.selectedSample = samples[0]?.sampleName || '';
  }

  el.dataStatusHint.textContent = `已載入 ${samples.length} 個樣品（共 ${state.rawRows.length} 筆同源物數據）`;
  el.resultsSection.style.display = 'block';
  renderResults();
}

/** 渲染摘要卡片、樣品總表、明細表與圖表 */
function renderResults() {
  const samples = state.computedSamples;
  if (samples.length === 0) return;

  // 1. 摘要統計卡片
  const totalTeqSum = samples.reduce((acc, s) => acc + s.totals[state.ndMode], 0);
  const avgTeq = totalTeqSum / samples.length;
  const totalNd = samples.reduce((acc, s) => acc + s.ndCount, 0);
  const totalQcWarn = samples.reduce((acc, s) => acc + s.qcWarnCount, 0);

  el.statSampleCount.textContent = samples.length;
  el.statAvgTeq.innerHTML = fmt(avgTeq, true);
  el.statNdCount.textContent = totalNd;
  el.statQcWarnCount.textContent = totalQcWarn;

  // 2. 樣品總表
  el.summaryTableBody.innerHTML = samples.map(s => {
    const qcBadge = s.qcWarnCount > 0
      ? `<span class="qc-badge qc-warn">${s.qcWarnCount} 項異常</span>`
      : `<span class="qc-badge qc-ok">全部合格</span>`;

    return `
      <tr>
        <td><strong>${escapeHtml(s.sampleName)}</strong></td>
        <td class="num-cell">${fmt(s.totals.lower, true)}</td>
        <td class="num-cell">${fmt(s.totals.middle, true)}</td>
        <td class="num-cell">${fmt(s.totals.upper, true)}</td>
        <td class="num-cell">${s.ndCount}</td>
        <td>${qcBadge}</td>
        <td>
          <button class="btn btn-outline btn-sm btn-view-detail" data-sample="${escapeHtml(s.sampleName)}">檢視明細</button>
        </td>
      </tr>
    `;
  }).join('');

  // 綁定檢視明細按鈕
  el.summaryTableBody.querySelectorAll('.btn-view-detail').forEach(btn => {
    btn.addEventListener('click', () => {
      state.selectedSample = btn.dataset.sample;
      el.detailSampleSelect.value = state.selectedSample;
      renderDetailTable();
      renderContribChart();
      el.detailSampleSelect.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });

  // 3. 明細樣品下拉選單
  el.detailSampleSelect.innerHTML = samples.map(s =>
    `<option value="${escapeHtml(s.sampleName)}" ${s.sampleName === state.selectedSample ? 'selected' : ''}>${escapeHtml(s.sampleName)}</option>`
  ).join('');

  renderDetailTable();
  renderSampleChart();
  renderContribChart();
}

/** 渲染單一樣品同源物明細表 */
function renderDetailTable() {
  const sampleObj = state.computedSamples.find(s => s.sampleName === state.selectedSample);
  if (!sampleObj) {
    el.detailTableBody.innerHTML = '';
    return;
  }

  el.detailTableBody.innerHTML = sampleObj.items.map(item => {
    const rowClass = item.qcStatus === 'warn' ? 'row-qc-warn' : '';
    const concDisplay = item.isNd
      ? `<span class="qc-badge qc-nd">ND</span>`
      : (item.isInvalidConc ? `<span class="qc-badge qc-warn">${escapeHtml(item.concRaw)}</span>` : fmt(item.concNum, true));

    const dlDisplay = item.dlNum !== null ? fmt(item.dlNum, true) : '-';
    const effDisplay = fmt(item.eff[state.ndMode], true);
    const tefDisplay = item.tef !== null ? item.tef : '<span class="qc-badge qc-warn">無 TEF</span>';
    const teqDisplay = fmt(item.teq[state.ndMode], true);
    const contribDisplay = `${item.contribPct.toFixed(2)}%`;
    const recDisplay = item.recNum !== null ? `${item.recNum.toFixed(1)}%` : '-';

    let qcBadge = `<span class="qc-badge qc-ok">合格</span>`;
    if (item.qcStatus === 'warn') {
      qcBadge = `<span class="qc-badge qc-warn">超出區間</span>`;
    } else if (item.qcStatus === 'missing') {
      qcBadge = `<span style="color: var(--text-secondary); font-size: 0.82rem;">未填寫</span>`;
    }

    return `
      <tr class="${rowClass}">
        <td><strong>${escapeHtml(item.congener)}</strong></td>
        <td class="num-cell">${concDisplay}</td>
        <td class="num-cell">${dlDisplay}</td>
        <td class="num-cell">${effDisplay}</td>
        <td class="num-cell">${tefDisplay}</td>
        <td class="num-cell"><strong>${teqDisplay}</strong></td>
        <td class="num-cell">${contribDisplay}</td>
        <td class="num-cell qc-cell">${recDisplay}</td>
        <td>${qcBadge}</td>
      </tr>
    `;
  }).join('');
}

/** 繪製圖表 1：各樣品總 TEQ 比較長條圖 */
function renderSampleChart() {
  const ctx = document.getElementById('sampleTeqChart').getContext('2d');
  if (state.charts.sample) state.charts.sample.destroy();

  const labels = state.computedSamples.map(s => s.sampleName);
  state.charts.sample = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Lower Bound (ND = 0)',
          data: state.computedSamples.map(s => s.totals.lower),
          backgroundColor: 'rgba(59, 130, 246, 0.75)'
        },
        {
          label: 'Middle Bound (ND = 1/2 DL)',
          data: state.computedSamples.map(s => s.totals.middle),
          backgroundColor: 'rgba(16, 185, 129, 0.75)'
        },
        {
          label: 'Upper Bound (ND = DL)',
          data: state.computedSamples.map(s => s.totals.upper),
          backgroundColor: 'rgba(245, 158, 11, 0.75)'
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'top' },
        tooltip: {
          callbacks: {
            label: (c) => `${c.dataset.label}: ${Number(c.raw).toFixed(state.decimals)} pg WHO-TEQ/g`
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          title: { display: true, text: 'pg WHO-TEQ/g' }
        }
      }
    }
  });
}

/** 繪製圖表 2：同源物 TEQ 貢獻分佈圖 */
function renderContribChart() {
  const ctx = document.getElementById('congenerContribChart').getContext('2d');
  if (state.charts.contrib) state.charts.contrib.destroy();

  const palette = [
    '#2563eb', '#059669', '#d97706', '#dc2626', '#7c3aed',
    '#0891b2', '#db2777', '#65a30d', '#ea580c', '#4f46e5',
    '#0d9488', '#b91c1c', '#9333ea', '#0284c7', '#ca8a04',
    '#16a34a', '#64748b'
  ];

  if (state.contribChartMode === 'single') {
    const sampleObj = state.computedSamples.find(s => s.sampleName === state.selectedSample);
    if (!sampleObj) return;

    const sorted = [...sampleObj.items].sort((a, b) => b.contribPct - a.contribPct);
    state.charts.contrib = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: sorted.map(i => i.congener),
        datasets: [{
          label: `${sampleObj.sampleName} 毒性貢獻 (%)`,
          data: sorted.map(i => i.contribPct),
          backgroundColor: 'rgba(37, 99, 235, 0.8)'
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (c) => `${Number(c.raw).toFixed(2)}%`
            }
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            title: { display: true, text: 'TEQ 貢獻佔比 (%)' }
          }
        }
      }
    });
  } else {
    // 多樣品堆疊比較：取所有同源物並依總貢獻排序，前 8 大獨立顯示，其餘合併為「其他同源物」
    const congenerTotal = new Map();
    for (const s of state.computedSamples) {
      for (const item of s.items) {
        congenerTotal.set(item.congener, (congenerTotal.get(item.congener) || 0) + item.teq[state.ndMode]);
      }
    }
    const ranked = [...congenerTotal.entries()].sort((a, b) => b[1] - a[1]).map(e => e[0]);
    const topCongeners = ranked.slice(0, 8);
    const hasOthers = ranked.length > 8;

    const datasets = topCongeners.map((cong, idx) => ({
      label: cong,
      data: state.computedSamples.map(s => {
        const found = s.items.find(i => i.congener === cong);
        return found ? found.teq[state.ndMode] : 0;
      }),
      backgroundColor: palette[idx % palette.length]
    }));

    if (hasOthers) {
      datasets.push({
        label: '其他同源物',
        data: state.computedSamples.map(s =>
          s.items
            .filter(i => !topCongeners.includes(i.congener))
            .reduce((acc, i) => acc + i.teq[state.ndMode], 0)
        ),
        backgroundColor: '#94a3b8'
      });
    }

    state.charts.contrib = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: state.computedSamples.map(s => s.sampleName),
        datasets
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } }
        },
        scales: {
          x: { stacked: true },
          y: {
            stacked: true,
            beginAtZero: true,
            title: { display: true, text: 'pg WHO-TEQ/g' }
          }
        }
      }
    });
  }
}

/** 下載白底高解析度圖表 PNG */
function downloadChartPng(canvasId, filename) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const exportCanvas = document.createElement('canvas');
  exportCanvas.width = canvas.width;
  exportCanvas.height = canvas.height;
  const ctx = exportCanvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
  ctx.drawImage(canvas, 0, 0);

  const link = document.createElement('a');
  link.download = filename;
  link.href = exportCanvas.toDataURL('image/png');
  link.click();
}

/** 載入範例資料 */
async function loadSampleData() {
  try {
    const res = await fetch('../../sample-data/teq/dioxin_congeners%20(1).csv');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    const rows = parseDelimitedText(text);
    state.rawRows = normalizeSampleRows(rows);
    computeAll();
    LabUtils.showToast('已載入範例資料（S01～S05，共 85 筆）', 'success');
  } catch (err) {
    console.error(err);
    LabUtils.showToast(`載入範例資料失敗：${err.message}`, 'danger');
  }
}

/** 匯出報表資料準備 */
function buildExportSheets() {
  const summaryRows = [
    ['樣品編號', 'Lower Bound TEQ (pg/g)', 'Middle Bound TEQ (pg/g)', 'Upper Bound TEQ (pg/g)', 'ND 項數', '13C 回收率異常項數']
  ];
  for (const s of state.computedSamples) {
    summaryRows.push([
      s.sampleName,
      Number(s.totals.lower.toFixed(state.decimals)),
      Number(s.totals.middle.toFixed(state.decimals)),
      Number(s.totals.upper.toFixed(state.decimals)),
      s.ndCount,
      s.qcWarnCount
    ]);
  }

  const detailRows = [
    ['樣品編號', '同源物', '實測濃度 (pg/g)', 'DL (pg/g)', `採用濃度 (${state.ndMode})`, 'TEF', 'TEQ (pg/g)', '毒性貢獻 (%)', '13C 回收率 (%)', '品管狀態']
  ];
  for (const s of state.computedSamples) {
    for (const item of s.items) {
      const qcText = item.qcStatus === 'warn' ? '超出區間' : (item.qcStatus === 'ok' ? '合格' : '未填寫');
      detailRows.push([
        s.sampleName,
        item.congener,
        item.isNd ? 'ND' : (item.concNum ?? item.concRaw),
        item.dlNum ?? '',
        Number(item.eff[state.ndMode].toFixed(state.decimals)),
        item.tef ?? '',
        Number(item.teq[state.ndMode].toFixed(state.decimals)),
        Number(item.contribPct.toFixed(2)),
        item.recNum ?? '',
        qcText
      ]);
    }
  }
  return { summaryRows, detailRows };
}

/** CSV 安全欄位引用 */
function csvCell(val) {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/** 綁定所有事件 */
function bindEvents() {
  // 分頁切換
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
    });
  });

  // 載入範例與清除
  el.btnLoadSample.addEventListener('click', loadSampleData);
  el.btnClearAll.addEventListener('click', () => {
    state.rawRows = [];
    state.selectedSample = '';
    el.pasteTextarea.value = '';
    renderManualTable();
    computeAll();
    LabUtils.showToast('已清除全部資料', 'info');
  });

  // 設定變更
  el.tefSelect.addEventListener('change', (e) => {
    state.tefStandard = e.target.value;
    renderManualTable();
    computeAll();
  });

  el.btnUploadTef.addEventListener('click', () => el.tefFileInput.click());
  el.tefFileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const rows = await readUploadedRows(file);
      if (rows.length < 2) throw new Error('TEF 檔案資料不足');
      const headers = rows[0].map(h => String(h ?? '').trim().toLowerCase());
      const idxCong = headers.findIndex(h => h.includes('congener') || h.includes('同源物'));
      const idxTef = headers.findIndex(h => h.includes('tef') || h.includes('因子'));
      if (idxCong === -1 || idxTef === -1) {
        throw new Error('TEF 檔案需包含 Congener 與 TEF 欄位');
      }

      const customMap = {};
      for (let i = 1; i < rows.length; i++) {
        const cong = String(rows[i][idxCong] ?? '').trim().replace(/^["']|["']$/g, '');
        const tefVal = Number(rows[i][idxTef]);
        if (cong && LabUtils.isValidNumber(tefVal)) {
          customMap[cong] = tefVal;
        }
      }
      if (Object.keys(customMap).length === 0) {
        throw new Error('未讀取到有效的 TEF 數值');
      }

      state.customTefMap = customMap;
      const customOpt = el.tefSelect.querySelector('option[value="CUSTOM"]');
      customOpt.disabled = false;
      customOpt.textContent = `自訂 (${file.name})`;
      el.tefSelect.value = 'CUSTOM';
      state.tefStandard = 'CUSTOM';
      renderManualTable();
      computeAll();
      LabUtils.showToast(`已載入自訂 TEF 表（${Object.keys(customMap).length} 項）`, 'success');
    } catch (err) {
      LabUtils.showToast(err.message, 'danger');
    } finally {
      e.target.value = '';
    }
  });

  el.ndModeSelect.addEventListener('change', (e) => {
    state.ndMode = e.target.value;
    computeAll();
  });

  const handleRecChange = () => {
    const min = Number(el.recMinInput.value);
    const max = Number(el.recMaxInput.value);
    state.recMin = isNaN(min) ? 0 : min;
    state.recMax = isNaN(max) ? 200 : max;
    computeAll();
  };
  el.recMinInput.addEventListener('change', handleRecChange);
  el.recMaxInput.addEventListener('change', handleRecChange);

  el.decimalSelect.addEventListener('change', (e) => {
    state.decimals = Number(e.target.value);
    renderResults();
  });

  el.sciNotationCheck.addEventListener('change', (e) => {
    state.useScientific = e.target.checked;
    renderResults();
  });

  // 檔案拖曳與上傳
  el.dropzone.addEventListener('click', () => el.dataFileInput.click());
  el.dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    el.dropzone.classList.add('dragover');
  });
  el.dropzone.addEventListener('dragleave', () => el.dropzone.classList.remove('dragover'));
  el.dropzone.addEventListener('drop', async (e) => {
    e.preventDefault();
    el.dropzone.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file) await handleDataFile(file);
  });
  el.dataFileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (file) await handleDataFile(file);
    e.target.value = '';
  });

  async function handleDataFile(file) {
    try {
      const rows = await readUploadedRows(file);
      state.rawRows = normalizeSampleRows(rows);
      computeAll();
      LabUtils.showToast(`已成功匯入 ${file.name}`, 'success');
    } catch (err) {
      LabUtils.showToast(err.message, 'danger');
    }
  }

  // 剪貼簿貼上解析
  el.btnParsePaste.addEventListener('click', () => {
    try {
      const rows = parseDelimitedText(el.pasteTextarea.value);
      state.rawRows = normalizeSampleRows(rows);
      computeAll();
      LabUtils.showToast(`已解析貼上資料（共 ${state.rawRows.length} 筆）`, 'success');
    } catch (err) {
      LabUtils.showToast(err.message, 'danger');
    }
  });

  // 單一樣品手動輸入套用
  el.btnApplyManual.addEventListener('click', () => {
    const sampleName = el.manualSampleName.value.trim() || 'Manual-01';
    const trs = el.manualTableBody.querySelectorAll('tr');
    const rows = [];
    trs.forEach(tr => {
      const congener = tr.dataset.congener;
      const concRaw = tr.querySelector('.manual-conc').value.trim();
      const dlRaw = tr.querySelector('.manual-dl').value.trim();
      const recoveryRaw = tr.querySelector('.manual-rec').value.trim();
      if (concRaw !== '' || dlRaw !== '' || recoveryRaw !== '') {
        rows.push({
          sample: sampleName,
          congener,
          concRaw: concRaw === '' ? 'ND' : concRaw,
          dlRaw,
          recoveryRaw
        });
      }
    });
    if (rows.length === 0) {
      LabUtils.showToast('請至少輸入一項同源物數值', 'warning');
      return;
    }
    state.rawRows = rows;
    computeAll();
    LabUtils.showToast(`已計算手動樣品 ${sampleName}`, 'success');
  });

  // 明細切換與圖表切換
  el.detailSampleSelect.addEventListener('change', (e) => {
    state.selectedSample = e.target.value;
    renderDetailTable();
    renderContribChart();
  });

  el.contribChartMode.addEventListener('change', (e) => {
    state.contribChartMode = e.target.value;
    renderContribChart();
  });

  // 匯出與複製
  el.btnCopySummary.addEventListener('click', () => {
    const { summaryRows } = buildExportSheets();
    const text = summaryRows.map(r => r.join('\t')).join('\n');
    LabUtils.copyToClipboard(text, '已複製樣品 TEQ 摘要表（可直接貼入 Excel）');
  });

  el.btnExportExcel.addEventListener('click', () => {
    const { summaryRows, detailRows } = buildExportSheets();
    const filename = `戴奧辛TEQ計算_${ExcelHelper.getTimestamp()}.xlsx`;
    if (typeof XLSX === 'undefined') {
      ExcelHelper.exportCsv(detailRows.map(r => r.map(csvCell)), filename.replace('.xlsx', '.csv'));
      return;
    }
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryRows), '樣品總表');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(detailRows), '同源物明細');
    XLSX.writeFile(wb, filename);
    LabUtils.showToast('已匯出 Excel 報表', 'success');
  });

  el.btnExportCsv.addEventListener('click', () => {
    const { detailRows } = buildExportSheets();
    const csvContent = '\uFEFF' + detailRows.map(r => r.map(csvCell).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    ExcelHelper.downloadBlob(blob, `戴奧辛TEQ明細_${ExcelHelper.getTimestamp()}.csv`);
    LabUtils.showToast('已匯出 CSV 明細', 'success');
  });

  el.btnDownloadSampleChart.addEventListener('click', () => {
    downloadChartPng('sampleTeqChart', `各樣品TEQ比較_${ExcelHelper.getTimestamp()}.png`);
  });

  el.btnDownloadContribChart.addEventListener('click', () => {
    downloadChartPng('congenerContribChart', `同源物TEQ貢獻_${ExcelHelper.getTimestamp()}.png`);
  });
}

// 啟動初始化
renderManualTable();
bindEvents();
