import { LabUtils } from '../../assets/js/utils.js';
import { ExcelHelper } from '../../assets/js/excel-helper.js';

/** 應用程式狀態 */
const state = {
  allRows: [], // [{ id, date, qcSample, element, valueRaw, excluded }]
  nextId: 1,
  selectedQcSample: '',
  selectedElement: '',
  limitMode: 'stat', // 'stat' | 'custom'
  ruleRun7: true,
  ruleTrend6: true,
  onlyAlerts: false,
  decimals: 2,
  customLimits: {
    cl: 100,
    wlLow: 90,
    wlHigh: 110,
    clLow: 80,
    clHigh: 120
  },
  computed: null,
  chart: null
};

/** DOM 參照 */
const el = {
  btnLoadSample: document.getElementById('btnLoadSample'),
  btnClearAll: document.getElementById('btnClearAll'),
  qcSampleFilter: document.getElementById('qcSampleFilter'),
  elementFilter: document.getElementById('elementFilter'),
  limitModeSelect: document.getElementById('limitModeSelect'),
  ruleRun7Check: document.getElementById('ruleRun7Check'),
  ruleTrend6Check: document.getElementById('ruleTrend6Check'),
  decimalSelect: document.getElementById('decimalSelect'),
  customLimitsBar: document.getElementById('customLimitsBar'),
  customClInput: document.getElementById('customClInput'),
  customWlLowInput: document.getElementById('customWlLowInput'),
  customWlHighInput: document.getElementById('customWlHighInput'),
  customClLowInput: document.getElementById('customClLowInput'),
  customClHighInput: document.getElementById('customClHighInput'),
  dataStatusHint: document.getElementById('dataStatusHint'),
  dropzone: document.getElementById('dropzone'),
  dataFileInput: document.getElementById('dataFileInput'),
  pasteTextarea: document.getElementById('pasteTextarea'),
  btnParsePaste: document.getElementById('btnParsePaste'),
  btnAddRow: document.getElementById('btnAddRow'),
  editorTableBody: document.getElementById('editorTableBody'),
  resultsSection: document.getElementById('resultsSection'),
  statN: document.getElementById('statN'),
  statMeanRsd: document.getElementById('statMeanRsd'),
  statSd: document.getElementById('statSd'),
  statWl: document.getElementById('statWl'),
  statCl: document.getElementById('statCl'),
  statAlerts: document.getElementById('statAlerts'),
  chartTitle: document.getElementById('chartTitle'),
  btnDownloadChart: document.getElementById('btnDownloadChart'),
  onlyAlertsCheck: document.getElementById('onlyAlertsCheck'),
  btnCopySummary: document.getElementById('btnCopySummary'),
  btnExportExcel: document.getElementById('btnExportExcel'),
  btnExportCsv: document.getElementById('btnExportCsv'),
  detailTableBody: document.getElementById('detailTableBody')
};

/** HTML 跳脫 */
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** 格式化數字 */
function fmt(val) {
  return LabUtils.formatNumber(val, state.decimals, false, false);
}

/** RFC-4180 相容之 CSV / TSV 解析 */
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
    } else if (ch === '"') {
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
  row.push(cell.trim());
  if (row.some(c => c !== '')) rows.push(row);
  return rows;
}

/** 讀取上傳檔案 */
async function readUploadedRows(file) {
  const name = file.name.toLowerCase();
  if (name.endsWith('.csv') || name.endsWith('.txt')) {
    return parseDelimitedText(await file.text());
  }
  if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    return ExcelHelper.parseFile(file);
  }
  throw new Error('不支援的檔案格式，請上傳 .csv、.xlsx 或 .xls');
}

/** 正規化匯入資料 */
function normalizeRows(rows) {
  if (!rows || rows.length < 2) {
    throw new Error('資料列數不足，請確認包含標題列與至少一筆數據');
  }
  const headers = rows[0].map(h => String(h ?? '').trim().toLowerCase());
  const findCol = (patterns) => headers.findIndex(h => patterns.some(p => h.includes(p)));

  const idxDate = findCol(['date', '日期']);
  const idxQc = findCol(['qc', 'sample', '品管']);
  const idxElem = findCol(['element', '元素', '項目', 'analyte']);
  const idxVal = findCol(['recovery', '回收率', 'value', 'conc', '數值']);

  if (idxVal === -1) {
    throw new Error('無法辨識數值欄位（Recovery / Value），請確認標題列名稱');
  }

  const normalized = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.every(c => String(c ?? '').trim() === '')) continue;

    normalized.push({
      id: state.nextId++,
      date: idxDate >= 0 ? String(r[idxDate] ?? '').trim() : `Day-${i}`,
      qcSample: idxQc >= 0 ? (String(r[idxQc] ?? '').trim() || 'LCS') : 'LCS',
      element: idxElem >= 0 ? (String(r[idxElem] ?? '').trim() || 'Pb') : 'Pb',
      valueRaw: String(r[idxVal] ?? '').trim(),
      excluded: false
    });
  }

  if (normalized.length === 0) {
    throw new Error('未解析到任何有效數據列');
  }

  // 若日期格式可解析則依時間排序
  normalized.sort((a, b) => {
    const ta = Date.parse(a.date);
    const tb = Date.parse(b.date);
    if (!isNaN(ta) && !isNaN(tb)) return ta - tb;
    return 0;
  });

  return normalized;
}

/** 更新群組下拉選單 */
function updateGroupFilters() {
  const qcSamples = [...new Set(state.allRows.map(r => r.qcSample))];
  if (!qcSamples.includes(state.selectedQcSample)) {
    state.selectedQcSample = qcSamples[0] || '';
  }

  el.qcSampleFilter.innerHTML = qcSamples.length
    ? qcSamples.map(q => `<option value="${escapeHtml(q)}" ${q === state.selectedQcSample ? 'selected' : ''}>${escapeHtml(q)}</option>`).join('')
    : '<option value="">-</option>';

  const elements = [...new Set(
    state.allRows.filter(r => r.qcSample === state.selectedQcSample).map(r => r.element)
  )];
  if (!elements.includes(state.selectedElement)) {
    state.selectedElement = elements[0] || '';
  }

  el.elementFilter.innerHTML = elements.length
    ? elements.map(elm => `<option value="${escapeHtml(elm)}" ${elm === state.selectedElement ? 'selected' : ''}>${escapeHtml(elm)}</option>`).join('')
    : '<option value="">-</option>';
}

/** 渲染線上編輯表格 */
function renderEditorTable() {
  const filtered = state.allRows.filter(
    r => r.qcSample === state.selectedQcSample && r.element === state.selectedElement
  );

  el.editorTableBody.innerHTML = filtered.map(r => `
    <tr data-id="${r.id}">
      <td><input type="text" class="form-control inline-input ed-date" value="${escapeHtml(r.date)}"></td>
      <td><input type="text" class="form-control inline-input ed-qc" value="${escapeHtml(r.qcSample)}"></td>
      <td><input type="text" class="form-control inline-input ed-elem" value="${escapeHtml(r.element)}"></td>
      <td><input type="text" class="form-control inline-input ed-val" value="${escapeHtml(r.valueRaw)}"></td>
      <td style="text-align: center;">
        <input type="checkbox" class="ed-excl" ${r.excluded ? 'checked' : ''} style="width: 16px; height: 16px; cursor: pointer;">
      </td>
      <td>
        <button class="btn btn-danger btn-sm ed-del" title="刪除此列">✕</button>
      </td>
    </tr>
  `).join('');

  el.editorTableBody.querySelectorAll('tr').forEach(tr => {
    const id = Number(tr.dataset.id);
    const row = state.allRows.find(item => item.id === id);
    if (!row) return;

    tr.querySelector('.ed-date').addEventListener('change', (e) => {
      row.date = e.target.value.trim();
      computeAndRender();
    });
    tr.querySelector('.ed-qc').addEventListener('change', (e) => {
      row.qcSample = e.target.value.trim() || 'LCS';
      updateGroupFilters();
      computeAndRender();
    });
    tr.querySelector('.ed-elem').addEventListener('change', (e) => {
      row.element = e.target.value.trim() || 'Pb';
      updateGroupFilters();
      computeAndRender();
    });
    tr.querySelector('.ed-val').addEventListener('change', (e) => {
      row.valueRaw = e.target.value.trim();
      computeAndRender();
    });
    tr.querySelector('.ed-excl').addEventListener('change', (e) => {
      row.excluded = e.target.checked;
      computeAndRender();
    });
    tr.querySelector('.ed-del').addEventListener('click', () => {
      state.allRows = state.allRows.filter(item => item.id !== id);
      updateGroupFilters();
      renderEditorTable();
      computeAndRender();
    });
  });
}

/** 執行統計計算與規則判讀 */
function computeAndRender() {
  if (state.allRows.length === 0) {
    state.computed = null;
    el.resultsSection.style.display = 'none';
    el.dataStatusHint.textContent = '尚未載入品管數據';
    return;
  }

  const groupRows = state.allRows.filter(
    r => r.qcSample === state.selectedQcSample && r.element === state.selectedElement
  );
  if (groupRows.length === 0) {
    el.resultsSection.style.display = 'none';
    return;
  }

  el.dataStatusHint.textContent = `目前顯示：${state.selectedQcSample} / ${state.selectedElement}（共 ${groupRows.length} 筆，總資料 ${state.allRows.length} 筆）`;

  // 取得納入統計的有效點位
  const activeNums = groupRows
    .filter(r => !r.excluded && LabUtils.isValidNumber(r.valueRaw))
    .map(r => Number(r.valueRaw));

  const n = activeNums.length;
  const mean = n > 0 ? activeNums.reduce((a, b) => a + b, 0) / n : 0;
  let sd = 0;
  if (n >= 2) {
    const variance = activeNums.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / (n - 1);
    sd = Math.sqrt(variance);
  }
  const rsd = mean !== 0 ? (sd / mean) * 100 : 0;

  let limits;
  if (state.limitMode === 'stat') {
    limits = {
      cl: mean,
      wlLow: mean - 2 * sd,
      wlHigh: mean + 2 * sd,
      clLow: mean - 3 * sd,
      clHigh: mean + 3 * sd
    };
  } else {
    limits = { ...state.customLimits };
  }

  // 逐筆判定基本界線
  const evaluated = groupRows.map(r => {
    const isNum = LabUtils.isValidNumber(r.valueRaw);
    const val = isNum ? Number(r.valueRaw) : null;
    const zScore = (isNum && sd > 0) ? (val - limits.cl) / sd : null;

    const reasons = [];
    let level = 'ok'; // 'ok' | 'warn' | 'ooc' | 'excluded' | 'invalid'

    if (r.excluded) {
      level = 'excluded';
      reasons.push('已手動排除統計');
    } else if (!isNum) {
      level = 'invalid';
      reasons.push('無效數值');
    } else if (n >= 2 || state.limitMode === 'custom') {
      if (val < limits.clLow || val > limits.clHigh) {
        level = 'ooc';
        reasons.push('超出管制線 (±3SD / CL)');
      } else if (val < limits.wlLow || val > limits.wlHigh) {
        level = 'warn';
        reasons.push('超出警戒線 (±2SD / WL)');
      }
    }

    return {
      ...r,
      isNum,
      val,
      zScore,
      level,
      reasons,
      trendFlag: false
    };
  });

  // 趨勢規則檢查（僅針對未排除且有效的數值序列）
  const activeIndices = evaluated
    .map((item, idx) => (!item.excluded && item.isNum ? idx : -1))
    .filter(idx => idx !== -1);

  if (state.ruleRun7 && activeIndices.length >= 7) {
    let side = 0;
    let runStart = 0;
    for (let k = 0; k < activeIndices.length; k++) {
      const val = evaluated[activeIndices[k]].val;
      const curSide = val > limits.cl ? 1 : (val < limits.cl ? -1 : 0);
      if (curSide !== 0 && curSide === side) {
        if (k - runStart + 1 >= 7) {
          const item = evaluated[activeIndices[k]];
          item.trendFlag = true;
          item.reasons.push('連續 7 點同側');
          if (item.level === 'ok' || item.level === 'warn') item.level = 'ooc';
        }
      } else {
        side = curSide;
        runStart = k;
      }
    }
  }

  if (state.ruleTrend6 && activeIndices.length >= 6) {
    let dir = 0;
    let streak = 1;
    for (let k = 1; k < activeIndices.length; k++) {
      const prevVal = evaluated[activeIndices[k - 1]].val;
      const curVal = evaluated[activeIndices[k]].val;
      const curDir = curVal > prevVal ? 1 : (curVal < prevVal ? -1 : 0);
      if (curDir !== 0 && curDir === dir) {
        streak++;
      } else {
        dir = curDir;
        streak = curDir === 0 ? 1 : 2;
      }
      if (streak >= 6) {
        const item = evaluated[activeIndices[k]];
        item.trendFlag = true;
        item.reasons.push(dir > 0 ? '連續 6 點上升' : '連續 6 點下降');
        if (item.level === 'ok' || item.level === 'warn') item.level = 'ooc';
      }
    }
  }

  state.computed = { n, mean, sd, rsd, limits, evaluated };
  el.resultsSection.style.display = 'block';
  renderSummaryAndTable();
  renderChart();
}

/** 渲染摘要卡片與明細表 */
function renderSummaryAndTable() {
  const { n, mean, sd, rsd, limits, evaluated } = state.computed;
  const warnCount = evaluated.filter(i => i.level === 'warn').length;
  const oocCount = evaluated.filter(i => i.level === 'ooc').length;

  el.statN.textContent = n;
  el.statMeanRsd.textContent = n > 0 ? `${fmt(mean)}% (${rsd.toFixed(2)}%)` : '-';
  el.statSd.textContent = n >= 2 ? `${fmt(sd)}%` : '-';
  el.statWl.textContent = `${fmt(limits.wlLow)}% ~ ${fmt(limits.wlHigh)}%`;
  el.statCl.textContent = `${fmt(limits.clLow)}% ~ ${fmt(limits.clHigh)}%`;
  el.statAlerts.textContent = `${warnCount} / ${oocCount}`;
  el.chartTitle.textContent = `📈 QC 管制圖 — ${state.selectedQcSample} (${state.selectedElement})`;

  const rowsToShow = state.onlyAlerts
    ? evaluated.filter(i => i.level === 'warn' || i.level === 'ooc' || i.level === 'invalid')
    : evaluated;

  const badgeMap = {
    ok: '<span class="qc-badge qc-ok">正常</span>',
    warn: '<span class="qc-badge qc-warn">警告</span>',
    ooc: '<span class="qc-badge qc-ooc">失控 / 趨勢異常</span>',
    excluded: '<span class="qc-badge qc-excluded">已排除</span>',
    invalid: '<span class="qc-badge qc-ooc">無效數值</span>'
  };

  el.detailTableBody.innerHTML = rowsToShow.map(item => {
    const rowClass = item.level === 'ooc' ? 'row-ooc'
      : (item.level === 'warn' ? 'row-warn' : (item.level === 'excluded' ? 'row-excluded' : ''));
    const valStr = item.isNum ? `${fmt(item.val)}%` : escapeHtml(item.valueRaw);
    const zStr = item.zScore !== null ? item.zScore.toFixed(2) : '-';
    const reasonStr = item.reasons.length ? item.reasons.join('、') : '位於管制界線內';

    return `
      <tr class="${rowClass}">
        <td>${escapeHtml(item.date)}</td>
        <td>${escapeHtml(item.qcSample)}</td>
        <td>${escapeHtml(item.element)}</td>
        <td class="num-cell"><strong>${valStr}</strong></td>
        <td class="num-cell">${zStr}</td>
        <td>${badgeMap[item.level]}</td>
        <td>${escapeHtml(reasonStr)}</td>
      </tr>
    `;
  }).join('');
}

/** 繪製 QC 管制圖 */
function renderChart() {
  const ctx = document.getElementById('qcChartCanvas').getContext('2d');
  if (state.chart) state.chart.destroy();

  const { limits, evaluated } = state.computed;
  const labels = evaluated.map(i => i.date);
  const dataPoints = evaluated.map(i => (i.isNum ? i.val : null));

  const pointColors = evaluated.map(i => {
    if (i.excluded) return '#94a3b8';
    if (i.level === 'ooc') return '#dc2626';
    if (i.level === 'warn') return '#f59e0b';
    return '#2563eb';
  });

  const pointRadii = evaluated.map(i => (i.level === 'ooc' || i.level === 'warn' ? 6 : 4));

  const constLine = (val) => labels.map(() => val);

  state.chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: `${state.selectedElement} 回收率 (%)`,
          data: dataPoints,
          borderColor: '#2563eb',
          borderWidth: 2,
          tension: 0.1,
          pointBackgroundColor: pointColors,
          pointBorderColor: pointColors,
          pointRadius: pointRadii,
          pointHoverRadius: 7
        },
        {
          label: `中心線 CL (${fmt(limits.cl)}%)`,
          data: constLine(limits.cl),
          borderColor: '#16a34a',
          borderWidth: 1.5,
          borderDash: [6, 4],
          pointRadius: 0
        },
        {
          label: `警戒上限 UWL (${fmt(limits.wlHigh)}%)`,
          data: constLine(limits.wlHigh),
          borderColor: '#f59e0b',
          borderWidth: 1.5,
          borderDash: [4, 4],
          pointRadius: 0
        },
        {
          label: `警戒下限 LWL (${fmt(limits.wlLow)}%)`,
          data: constLine(limits.wlLow),
          borderColor: '#f59e0b',
          borderWidth: 1.5,
          borderDash: [4, 4],
          pointRadius: 0
        },
        {
          label: `管制上限 UCL (${fmt(limits.clHigh)}%)`,
          data: constLine(limits.clHigh),
          borderColor: '#dc2626',
          borderWidth: 1.5,
          pointRadius: 0
        },
        {
          label: `管制下限 LCL (${fmt(limits.clLow)}%)`,
          data: constLine(limits.clLow),
          borderColor: '#dc2626',
          borderWidth: 1.5,
          pointRadius: 0
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { position: 'bottom', labels: { boxWidth: 14, font: { size: 11 } } },
        tooltip: {
          callbacks: {
            afterBody: (items) => {
              const idx = items[0]?.dataIndex;
              if (idx === undefined) return '';
              const row = evaluated[idx];
              if (!row || row.reasons.length === 0) return '';
              return `狀態：${row.reasons.join('、')}`;
            }
          }
        }
      },
      scales: {
        y: {
          title: { display: true, text: 'Recovery (%)' }
        }
      }
    }
  });
}

/** 載入範例資料 */
async function loadSampleData() {
  try {
    const res = await fetch('../../sample-data/qc/lcs_pb_recovery%20(2).csv');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = parseDelimitedText(await res.text());
    state.allRows = normalizeRows(rows);
    updateGroupFilters();
    renderEditorTable();
    computeAndRender();
    LabUtils.showToast(`已載入範例資料（共 ${state.allRows.length} 筆）`, 'success');
  } catch (err) {
    LabUtils.showToast(`載入範例失敗：${err.message}`, 'danger');
  }
}

/** 準備匯出報表 */
function buildExportSheets() {
  const { n, mean, sd, rsd, limits, evaluated } = state.computed;
  const summaryRows = [
    ['項目', '數值'],
    ['品管類型', state.selectedQcSample],
    ['元素', state.selectedElement],
    ['界線模式', state.limitMode === 'stat' ? '統計計算 (Mean ± 2SD/3SD)' : '自訂方法界線'],
    ['有效樣本數 (N)', n],
    ['中心線 Mean (%)', Number(mean.toFixed(state.decimals))],
    ['標準差 SD (%)', Number(sd.toFixed(state.decimals))],
    ['%RSD (%)', Number(rsd.toFixed(2))],
    ['警戒下限 LWL (%)', Number(limits.wlLow.toFixed(state.decimals))],
    ['警戒上限 UWL (%)', Number(limits.wlHigh.toFixed(state.decimals))],
    ['管制下限 LCL (%)', Number(limits.clLow.toFixed(state.decimals))],
    ['管制上限 UCL (%)', Number(limits.clHigh.toFixed(state.decimals))]
  ];

  const statusText = {
    ok: '正常',
    warn: '警告',
    ooc: '失控/趨勢異常',
    excluded: '已排除',
    invalid: '無效數值'
  };

  const detailRows = [
    ['日期', '品管類型', '元素', '數值 (%)', 'Z-Score', '判讀狀態', '說明']
  ];
  for (const item of evaluated) {
    detailRows.push([
      item.date,
      item.qcSample,
      item.element,
      item.isNum ? Number(item.val.toFixed(state.decimals)) : item.valueRaw,
      item.zScore !== null ? Number(item.zScore.toFixed(2)) : '',
      statusText[item.level],
      item.reasons.length ? item.reasons.join('、') : '正常'
    ]);
  }
  return { summaryRows, detailRows };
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

  el.btnLoadSample.addEventListener('click', loadSampleData);
  el.btnClearAll.addEventListener('click', () => {
    state.allRows = [];
    el.pasteTextarea.value = '';
    updateGroupFilters();
    renderEditorTable();
    computeAndRender();
    LabUtils.showToast('已清除全部資料', 'info');
  });

  el.qcSampleFilter.addEventListener('change', (e) => {
    state.selectedQcSample = e.target.value;
    updateGroupFilters();
    renderEditorTable();
    computeAndRender();
  });

  el.elementFilter.addEventListener('change', (e) => {
    state.selectedElement = e.target.value;
    renderEditorTable();
    computeAndRender();
  });

  el.limitModeSelect.addEventListener('change', (e) => {
    state.limitMode = e.target.value;
    el.customLimitsBar.classList.toggle('visible', state.limitMode === 'custom');
    computeAndRender();
  });

  const syncCustomLimits = () => {
    state.customLimits = {
      cl: Number(el.customClInput.value) || 0,
      wlLow: Number(el.customWlLowInput.value) || 0,
      wlHigh: Number(el.customWlHighInput.value) || 0,
      clLow: Number(el.customClLowInput.value) || 0,
      clHigh: Number(el.customClHighInput.value) || 0
    };
    computeAndRender();
  };
  [el.customClInput, el.customWlLowInput, el.customWlHighInput, el.customClLowInput, el.customClHighInput]
    .forEach(input => input.addEventListener('change', syncCustomLimits));

  el.ruleRun7Check.addEventListener('change', (e) => {
    state.ruleRun7 = e.target.checked;
    computeAndRender();
  });
  el.ruleTrend6Check.addEventListener('change', (e) => {
    state.ruleTrend6 = e.target.checked;
    computeAndRender();
  });
  el.decimalSelect.addEventListener('change', (e) => {
    state.decimals = Number(e.target.value);
    if (state.computed) {
      renderSummaryAndTable();
      renderChart();
    }
  });
  el.onlyAlertsCheck.addEventListener('change', (e) => {
    state.onlyAlerts = e.target.checked;
    if (state.computed) renderSummaryAndTable();
  });

  // 上傳檔案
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
    if (file) await handleFile(file);
  });
  el.dataFileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (file) await handleFile(file);
    e.target.value = '';
  });

  async function handleFile(file) {
    try {
      const rows = await readUploadedRows(file);
      state.allRows = normalizeRows(rows);
      updateGroupFilters();
      renderEditorTable();
      computeAndRender();
      LabUtils.showToast(`已成功匯入 ${file.name}`, 'success');
    } catch (err) {
      LabUtils.showToast(err.message, 'danger');
    }
  }

  // 貼上解析
  el.btnParsePaste.addEventListener('click', () => {
    try {
      const rows = parseDelimitedText(el.pasteTextarea.value);
      state.allRows = normalizeRows(rows);
      updateGroupFilters();
      renderEditorTable();
      computeAndRender();
      LabUtils.showToast(`已解析貼上資料（共 ${state.allRows.length} 筆）`, 'success');
    } catch (err) {
      LabUtils.showToast(err.message, 'danger');
    }
  });

  // 新增一列
  el.btnAddRow.addEventListener('click', () => {
    const today = new Date().toISOString().slice(0, 10);
    state.allRows.push({
      id: state.nextId++,
      date: today,
      qcSample: state.selectedQcSample || 'LCS',
      element: state.selectedElement || 'Pb',
      valueRaw: '100',
      excluded: false
    });
    updateGroupFilters();
    renderEditorTable();
    computeAndRender();
  });

  // 下載圖表 PNG
  el.btnDownloadChart.addEventListener('click', () => {
    const canvas = document.getElementById('qcChartCanvas');
    if (!canvas) return;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const ctx = exportCanvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    ctx.drawImage(canvas, 0, 0);

    const link = document.createElement('a');
    link.download = `QC管制圖_${state.selectedQcSample}_${state.selectedElement}_${ExcelHelper.getTimestamp()}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
  });

  // 匯出與複製
  el.btnCopySummary.addEventListener('click', () => {
    if (!state.computed) return;
    const { summaryRows } = buildExportSheets();
    LabUtils.copyToClipboard(summaryRows.map(r => r.join('\t')).join('\n'), '已複製 QC 統計摘要');
  });

  el.btnExportExcel.addEventListener('click', () => {
    if (!state.computed) return;
    const { summaryRows, detailRows } = buildExportSheets();
    const filename = `QC管制圖_${ExcelHelper.getTimestamp()}.xlsx`;
    if (typeof XLSX === 'undefined') {
      ExcelHelper.exportCsv(detailRows, filename.replace('.xlsx', '.csv'));
      return;
    }
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryRows), '統計摘要');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(detailRows), '判讀明細');
    XLSX.writeFile(wb, filename);
    LabUtils.showToast('已匯出 Excel 報表', 'success');
  });

  el.btnExportCsv.addEventListener('click', () => {
    if (!state.computed) return;
    const { detailRows } = buildExportSheets();
    ExcelHelper.exportCsv(detailRows, `QC管制圖明細_${ExcelHelper.getTimestamp()}.csv`);
    LabUtils.showToast('已匯出 CSV 明細', 'success');
  });
}

bindEvents();
