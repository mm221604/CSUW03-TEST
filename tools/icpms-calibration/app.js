/**
 * tools/icpms-calibration/app.js
 * ICP-MS 檢量線計算機核心邏輯
 */

import { LabUtils } from '../../assets/js/utils.js';
import { ExcelHelper } from '../../assets/js/excel-helper.js';

// DOM 元素快取
const stdTableBody = document.getElementById('stdTableBody');
const sampleTableBody = document.getElementById('sampleTableBody');
const resultTableBody = document.getElementById('resultTableBody');

const btnAddStd = document.getElementById('btnAddStd');
const btnAddSample = document.getElementById('btnAddSample');
const btnCalculate = document.getElementById('btnCalculate');
const btnLoadSample = document.getElementById('btnLoadSample');
const btnClearAll = document.getElementById('btnClearAll');
const btnCopyResults = document.getElementById('btnCopyResults');
const btnExportExcel = document.getElementById('btnExportExcel');
const btnDownloadChart = document.getElementById('btnDownloadChart');

const decimalSelect = document.getElementById('decimalSelect');
const sciNotationCheck = document.getElementById('sciNotationCheck');
const blankSubCheck = document.getElementById('blankSubCheck');

const statSlope = document.getElementById('statSlope');
const statIntercept = document.getElementById('statIntercept');
const statR2 = document.getElementById('statR2');
const statQuality = document.getElementById('statQuality');
const statEquation = document.getElementById('statEquation');

const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');

let chartInstance = null;
let lastRegressionResult = null;
let lastCalculatedSamples = [];

// 初始化
document.addEventListener('DOMContentLoaded', () => {
  initEmptyTables();
  setupEventListeners();
  initChart();
});

// 初始化空白表格
function initEmptyTables() {
  stdTableBody.innerHTML = '';
  sampleTableBody.innerHTML = '';
  resultTableBody.innerHTML = `
    <tr>
      <td colspan="5" style="text-align: center; color: var(--text-muted); padding: 1.5rem;">
        請在左側輸入標準品與樣品數據，點擊「立即計算」
      </td>
    </tr>
  `;

  // 預設給 4 列標準品
  for (let i = 1; i <= 4; i++) {
    addStdRow(`Std ${i}`, '', '');
  }
  // 預設給 2 列樣品
  for (let i = 1; i <= 2; i++) {
    addSampleRow(`Sample ${i}`, '', '1');
  }
}

// 新增標準品列
function addStdRow(name = '', conc = '', signal = '') {
  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td><input type="text" class="form-control form-control-sm std-name" value="${name}" placeholder="名稱"></td>
    <td><input type="number" step="any" class="form-control form-control-sm std-conc" value="${conc}" placeholder="濃度"></td>
    <td><input type="number" step="any" class="form-control form-control-sm std-signal" value="${signal}" placeholder="訊號值"></td>
    <td style="text-align: center;">
      <button class="btn btn-danger btn-sm btn-icon btn-del-row" title="刪除此列">✕</button>
    </td>
  `;
  tr.querySelector('.btn-del-row').addEventListener('click', () => tr.remove());
  stdTableBody.appendChild(tr);
}

// 新增樣品列
function addSampleRow(name = '', signal = '', df = '1') {
  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td><input type="text" class="form-control form-control-sm sample-name" value="${name}" placeholder="樣品編號"></td>
    <td><input type="number" step="any" class="form-control form-control-sm sample-signal" value="${signal}" placeholder="訊號值"></td>
    <td><input type="number" step="any" min="0" class="form-control form-control-sm sample-df" value="${df}" placeholder="稀釋倍數"></td>
    <td style="text-align: center;">
      <button class="btn btn-danger btn-sm btn-icon btn-del-row" title="刪除此列">✕</button>
    </td>
  `;
  tr.querySelector('.btn-del-row').addEventListener('click', () => tr.remove());
  sampleTableBody.appendChild(tr);
}

// 事件綁定
function setupEventListeners() {
  btnAddStd.addEventListener('click', () => addStdRow(`Std ${stdTableBody.children.length + 1}`, '', ''));
  btnAddSample.addEventListener('click', () => addSampleRow(`Sample ${sampleTableBody.children.length + 1}`, '', '1'));

  btnCalculate.addEventListener('click', executeCalculation);
  btnLoadSample.addEventListener('click', loadSampleData);
  btnClearAll.addEventListener('click', clearAll);

  decimalSelect.addEventListener('change', () => {
    if (lastRegressionResult) executeCalculation();
  });
  sciNotationCheck.addEventListener('change', () => {
    if (lastRegressionResult) executeCalculation();
  });
  blankSubCheck.addEventListener('change', () => {
    if (lastRegressionResult) executeCalculation();
  });

  btnCopyResults.addEventListener('click', copyResultsToClipboard);
  btnExportExcel.addEventListener('click', exportResultsExcel);
  btnDownloadChart.addEventListener('click', downloadChartPng);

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

// 載入示範資料
function loadSampleData() {
  stdTableBody.innerHTML = '';
  sampleTableBody.innerHTML = '';

  const demoStds = [
    { name: 'Blank (S0)', conc: 0, signal: 120 },
    { name: 'Std 1', conc: 1.0, signal: 1540 },
    { name: 'Std 2', conc: 5.0, signal: 7320 },
    { name: 'Std 3', conc: 10.0, signal: 14850 },
    { name: 'Std 4', conc: 20.0, signal: 29500 }
  ];

  const demoSamples = [
    { name: 'Water-A', signal: 4200, df: 1 },
    { name: 'Water-B', signal: 18200, df: 1 },
    { name: 'Soil-Extract-1', signal: 12400, df: 10 }
  ];

  demoStds.forEach(s => addStdRow(s.name, s.conc, s.signal));
  demoSamples.forEach(s => addSampleRow(s.name, s.signal, s.df));

  LabUtils.showToast('已載入標準 ICP-MS 示範數據！', 'info');
  executeCalculation();
}

// 清除全部資料
function clearAll() {
  if (confirm('確定要清空目前輸入的所有標準品與樣品資料嗎？')) {
    initEmptyTables();
    resetStats();
    if (chartInstance) {
      chartInstance.data.datasets[0].data = [];
      chartInstance.data.datasets[1].data = [];
      chartInstance.data.datasets[2].data = [];
      chartInstance.update();
    }
    LabUtils.showToast('已清空所有數據', 'info');
  }
}

function resetStats() {
  statSlope.textContent = '-';
  statIntercept.textContent = '-';
  statR2.textContent = '-';
  statQuality.textContent = '-';
  statQuality.style.color = 'inherit';
  statEquation.textContent = 'y = a · x + b';
  lastRegressionResult = null;
  lastCalculatedSamples = [];
}

// 執行核心運算
function executeCalculation() {
  const decimals = parseInt(decimalSelect.value, 10);
  const useScientific = sciNotationCheck.checked;
  const subtractBlank = blankSubCheck.checked;

  // 1. 抓取標準品數據
  const stdRows = Array.from(stdTableBody.querySelectorAll('tr'));
  const stdPoints = [];

  for (const tr of stdRows) {
    const name = tr.querySelector('.std-name').value.trim();
    const concVal = tr.querySelector('.std-conc').value.trim();
    const sigVal = tr.querySelector('.std-signal').value.trim();

    if (LabUtils.isValidNumber(concVal) && LabUtils.isValidNumber(sigVal)) {
      stdPoints.push({
        name: name || `Std ${stdPoints.length + 1}`,
        x: parseFloat(concVal),
        y: parseFloat(sigVal)
      });
    }
  }

  if (stdPoints.length < 2) {
    LabUtils.showToast('標準品至少需填寫 2 點（建議 3 點以上）方可計算檢量線！', 'warning');
    return;
  }

  // 扣除空白訊號處理
  let effectivePoints = stdPoints.map(p => ({ ...p }));
  let blankSignal = 0;

  if (subtractBlank) {
    // 尋找濃度為 0 的點做為空白
    const blankPoint = stdPoints.find(p => p.x === 0);
    if (blankPoint) {
      blankSignal = blankPoint.y;
      effectivePoints = effectivePoints.map(p => ({
        ...p,
        y: p.y - blankSignal
      }));
    } else {
      LabUtils.showToast('已勾選扣除空白，但未填寫濃度為 0 的空白點，將以訊號 0 扣除', 'info');
    }
  }

  // 2. 最小平方法擬合
  const regression = LabUtils.linearRegression(effectivePoints);
  if (regression.slope === null) {
    LabUtils.showToast('回歸計算失敗，請檢查標準品數值是否正確', 'danger');
    return;
  }

  lastRegressionResult = { ...regression, blankSignal, subtractBlank };

  // 3. 更新擬合指標 UI
  statSlope.textContent = LabUtils.formatNumber(regression.slope, decimals, useScientific);
  statIntercept.textContent = LabUtils.formatNumber(regression.intercept, decimals, useScientific);
  statR2.textContent = LabUtils.formatNumber(regression.r2, 4, false); // R2 一般以 4 位小數顯示

  // 評價
  if (regression.r2 >= 0.999) {
    statQuality.textContent = '🌟 優良 (R² ≥ 0.999)';
    statQuality.style.color = 'var(--success)';
  } else if (regression.r2 >= 0.995) {
    statQuality.textContent = '✅ 合格 (R² ≥ 0.995)';
    statQuality.style.color = 'var(--primary)';
  } else {
    statQuality.textContent = '⚠️ 偏低 (R² < 0.995)';
    statQuality.style.color = 'var(--warning)';
  }

  const sign = regression.intercept >= 0 ? '+' : '-';
  const absIntercept = Math.abs(regression.intercept);
  statEquation.textContent = `y = ${LabUtils.formatNumber(regression.slope, decimals, useScientific)} · x ${sign} ${LabUtils.formatNumber(absIntercept, decimals, useScientific)}`;

  // 4. 換算樣品濃度
  const sampleRows = Array.from(sampleTableBody.querySelectorAll('tr'));
  const calculatedSamples = [];

  for (const tr of sampleRows) {
    const name = tr.querySelector('.sample-name').value.trim();
    const sigVal = tr.querySelector('.sample-signal').value.trim();
    const dfVal = tr.querySelector('.sample-df').value.trim();

    if (LabUtils.isValidNumber(sigVal)) {
      const signal = parseFloat(sigVal);
      const df = LabUtils.isValidNumber(dfVal) && parseFloat(dfVal) > 0 ? parseFloat(dfVal) : 1;
      
      const effectiveSignal = subtractBlank ? (signal - blankSignal) : signal;
      // x = (y - b) / a
      const measuredConc = (effectiveSignal - regression.intercept) / regression.slope;
      const originalConc = measuredConc * df;

      calculatedSamples.push({
        name: name || `樣品 ${calculatedSamples.length + 1}`,
        rawSignal: signal,
        df: df,
        measuredConc: measuredConc,
        originalConc: originalConc
      });
    }
  }

  lastCalculatedSamples = calculatedSamples;
  renderSampleResults(calculatedSamples, decimals, useScientific);

  // 5. 更新圖表
  updateChart(effectivePoints, regression, calculatedSamples);
  LabUtils.showToast('計算完成！', 'success');
}

// 渲染樣品明細結果
function renderSampleResults(samples, decimals, useScientific) {
  if (samples.length === 0) {
    resultTableBody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align: center; color: var(--text-muted); padding: 1rem;">
          已計算檢量線，但尚未填寫待測樣品訊號
        </td>
      </tr>
    `;
    return;
  }

  resultTableBody.innerHTML = samples.map(s => `
    <tr>
      <td style="font-weight: 500;">${s.name}</td>
      <td class="mono">${LabUtils.formatNumber(s.rawSignal, 2, useScientific)}</td>
      <td class="mono">${s.df}</td>
      <td class="mono" style="font-weight: 600; color: var(--primary);">
        ${LabUtils.formatNumber(s.measuredConc, decimals, useScientific)}
      </td>
      <td class="mono" style="font-weight: 700; color: var(--success);">
        ${LabUtils.formatNumber(s.originalConc, decimals, useScientific)}
      </td>
    </tr>
  `).join('');
}

// 初始化圖表
function initChart() {
  const ctx = document.getElementById('calibrationChart').getContext('2d');
  chartInstance = new Chart(ctx, {
    type: 'scatter',
    data: {
      datasets: [
        {
          label: '標準品實測點',
          data: [],
          backgroundColor: '#1976d2',
          borderColor: '#1976d2',
          pointRadius: 6,
          pointHoverRadius: 8
        },
        {
          label: '回歸擬合趨勢線',
          data: [],
          type: 'line',
          borderColor: '#d32f2f',
          borderWidth: 2,
          borderDash: [4, 4],
          fill: false,
          pointRadius: 0
        },
        {
          label: '樣品回測點',
          data: [],
          backgroundColor: '#2e7d32',
          borderColor: '#2e7d32',
          pointStyle: 'triangle',
          pointRadius: 6,
          pointHoverRadius: 8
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
            label: (ctx) => `${ctx.dataset.label}: 濃度=${ctx.raw.x}, 訊號=${ctx.raw.y}`
          }
        }
      },
      scales: {
        x: {
          title: { display: true, text: '濃度 (Concentration)' },
          grid: { color: '#f1f5f9' }
        },
        y: {
          title: { display: true, text: '訊號響應 (Response / CPS)' },
          grid: { color: '#f1f5f9' }
        }
      }
    }
  });
}

// 更新圖表數據
function updateChart(stdPoints, regression, samples) {
  if (!chartInstance) return;

  // 標準品散佈點
  const stdData = stdPoints.map(p => ({ x: p.x, y: p.y }));
  chartInstance.data.datasets[0].data = stdData;

  // 擬合趨勢線（取最小 x 與最大 x 畫線）
  if (stdPoints.length > 0) {
    const minX = Math.min(0, ...stdPoints.map(p => p.x));
    const maxX = Math.max(...stdPoints.map(p => p.x)) * 1.1;
    chartInstance.data.datasets[1].data = [
      { x: minX, y: regression.slope * minX + regression.intercept },
      { x: maxX, y: regression.slope * maxX + regression.intercept }
    ];
  }

  // 樣品落點
  const sampleData = samples.map(s => ({
    x: s.measuredConc,
    y: s.rawSignal
  }));
  chartInstance.data.datasets[2].data = sampleData;

  chartInstance.update();
}

// 下載圖表 PNG
function downloadChartPng() {
  if (!chartInstance) return;
  const link = document.createElement('a');
  link.download = `ICPMS_檢量線圖表_${ExcelHelper.getTimestamp()}.png`;
  link.href = chartInstance.toBase64Image();
  link.click();
  LabUtils.showToast('已下載檢量線圖表 PNG！', 'success');
}

// 一鍵複製結果文字
function copyResultsToClipboard() {
  if (!lastRegressionResult || lastCalculatedSamples.length === 0) {
    LabUtils.showToast('請先進行計算後再複製結果', 'warning');
    return;
  }
  const decimals = parseInt(decimalSelect.value, 10);
  const useScientific = sciNotationCheck.checked;

  let text = `【ICP-MS 檢量線計算結果】\n`;
  text += `方程式：${statEquation.textContent}\n`;
  text += `決定係數 R²：${statR2.textContent}\n`;
  text += `----------------------------------------\n`;
  text += `樣品編號\t測得訊號\t稀釋倍數\t實測濃度\t原液濃度\n`;

  lastCalculatedSamples.forEach(s => {
    text += `${s.name}\t${s.rawSignal}\t${s.df}\t${LabUtils.formatNumber(s.measuredConc, decimals, useScientific)}\t${LabUtils.formatNumber(s.originalConc, decimals, useScientific)}\n`;
  });

  LabUtils.copyToClipboard(text, '已複製檢量線與樣品結果文字！');
}

// 匯出 Excel 報表
function exportResultsExcel() {
  if (!lastRegressionResult) {
    LabUtils.showToast('請先完成計算後再匯出報表', 'warning');
    return;
  }

  const decimals = parseInt(decimalSelect.value, 10);
  const useScientific = sciNotationCheck.checked;

  const rows = [
    ['【ICP-MS 檢量線分析報表】'],
    ['匯出時間', new Date().toLocaleString()],
    ['回歸方程式', statEquation.textContent],
    ['斜率 (Slope)', lastRegressionResult.slope],
    ['截距 (Intercept)', lastRegressionResult.intercept],
    ['決定係數 (R²)', lastRegressionResult.r2],
    [],
    ['[樣品濃度分析明細]'],
    ['樣品編號', '測得訊號 (CPS)', '稀釋倍數 (DF)', '實測濃度', '回推原液濃度']
  ];

  lastCalculatedSamples.forEach(s => {
    rows.push([
      s.name,
      s.rawSignal,
      s.df,
      Number(s.measuredConc.toFixed(decimals)),
      Number(s.originalConc.toFixed(decimals))
    ]);
  });

  const filename = `ICPMS_檢量線計算_${ExcelHelper.getTimestamp()}.xlsx`;
  ExcelHelper.exportExcel(rows, filename, 'ICP-MS計算結果');
  LabUtils.showToast(`已匯出報表：${filename}`, 'success');
}

// 檔案匯入處理
function handleFileSelect(e) {
  if (e.target.files && e.target.files[0]) {
    processImportFile(e.target.files[0]);
  }
}

async function processImportFile(file) {
  try {
    const rows = await ExcelHelper.parseFile(file);
    if (!rows || rows.length < 2) {
      LabUtils.showToast('檔案資料列數不足', 'warning');
      return;
    }

    // 辨識資料：若第一列是標題則跳過
    let startIdx = 0;
    if (isNaN(Number(rows[0][0])) && isNaN(Number(rows[0][1]))) {
      startIdx = 1;
    }

    stdTableBody.innerHTML = '';
    let count = 0;
    for (let i = startIdx; i < rows.length; i++) {
      const r = rows[i];
      if (!r || r.length < 2) continue;

      let name = `Std ${count + 1}`;
      let conc = r[0];
      let sig = r[1];

      // 若有三欄（名稱, 濃度, 訊號）
      if (r.length >= 3 && isNaN(Number(r[0]))) {
        name = r[0];
        conc = r[1];
        sig = r[2];
      }

      if (LabUtils.isValidNumber(conc) && LabUtils.isValidNumber(sig)) {
        addStdRow(name, conc, sig);
        count++;
      }
    }

    LabUtils.showToast(`成功匯入 ${count} 筆標準品數據！`, 'success');
    executeCalculation();
  } catch (err) {
    console.error(err);
    LabUtils.showToast(`檔案匯入失敗: ${err.message}`, 'danger');
  }
}
