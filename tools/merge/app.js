/**
 * tools/merge/app.js
 * 多批次結果彙整核心邏輯
 */

import { LabUtils } from '../../assets/js/utils.js';
import { ExcelHelper } from '../../assets/js/excel-helper.js';

// 預設法規標準表
let pesticideLimits = {
  'Carbofuran': { limit: 0.02, loq: 0.01, zh: '加保扶' },
  'Imidacloprid': { limit: 0.5, loq: 0.01, zh: '益達胺' },
  'Acetamiprid': { limit: 0.2, loq: 0.01, zh: '亞滅培' },
  'Chlorpyrifos': { limit: 0.05, loq: 0.01, zh: '陶斯松' },
  'Fipronil': { limit: 0.005, loq: 0.01, zh: '芬普尼' }
};

// 儲存已載入的批次資料：{ batchName, records: [...] }
let loadedBatches = [];

// DOM 快取
const btnLoadSample = document.getElementById('btnLoadSample');
const btnClearAll = document.getElementById('btnClearAll');
const btnOpenLimitsModal = document.getElementById('btnOpenLimitsModal');
const btnCloseModal = document.getElementById('btnCloseModal');
const btnSaveLimits = document.getElementById('btnSaveLimits');
const btnUploadLimits = document.getElementById('btnUploadLimits');
const limitsModal = document.getElementById('limitsModal');
const limitsFileInput = document.getElementById('limitsFileInput');
const limitsTableBody = document.getElementById('limitsTableBody');

const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const loadedBatchesBar = document.getElementById('loadedBatchesBar');

const statBatchCount = document.getElementById('statBatchCount');
const statTotalTests = document.getElementById('statTotalTests');
const statExceedCount = document.getElementById('statExceedCount');
const badgeExceedCount = document.getElementById('badgeExceedCount');

const exceedTableBody = document.getElementById('exceedTableBody');
const pivotTableBody = document.getElementById('pivotTableBody');
const flatTableBody = document.getElementById('flatTableBody');

const tabPivotBtn = document.getElementById('tabPivotBtn');
const tabFlatBtn = document.getElementById('tabFlatBtn');
const pivotViewContainer = document.getElementById('pivotViewContainer');
const flatViewContainer = document.getElementById('flatViewContainer');

const btnCopyExceed = document.getElementById('btnCopyExceed');
const btnExportExceedCsv = document.getElementById('btnExportExceedCsv');
const btnCopyCurrentTable = document.getElementById('btnCopyCurrentTable');
const btnExportFullExcel = document.getElementById('btnExportFullExcel');

let activeTab = 'pivot'; // 'pivot' | 'flat'

// 初始化
document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  renderLimitsModalTable();
  // 預設直接載入三週示範數據，體驗最佳！
  loadThreeWeeksDemoData();
});

function setupEventListeners() {
  btnLoadSample.addEventListener('click', () => {
    loadThreeWeeksDemoData();
    LabUtils.showToast('已載入三週示範批次數據 (90筆)！', 'info');
  });

  btnClearAll.addEventListener('click', () => {
    if (confirm('確定要清除所有已載入的批次數據嗎？')) {
      loadedBatches = [];
      updateAllViews();
      LabUtils.showToast('已清空數據', 'info');
    }
  });

  // 分頁切換
  tabPivotBtn.addEventListener('click', () => switchTab('pivot'));
  tabFlatBtn.addEventListener('click', () => switchTab('flat'));

  // 法規標準 Modal
  btnOpenLimitsModal.addEventListener('click', () => {
    renderLimitsModalTable();
    limitsModal.style.display = 'flex';
  });
  btnCloseModal.addEventListener('click', () => limitsModal.style.display = 'none');
  btnSaveLimits.addEventListener('click', saveLimitsFromModal);
  btnUploadLimits.addEventListener('click', () => limitsFileInput.click());
  limitsFileInput.addEventListener('change', handleLimitsFileUpload);

  // 匯出與複製
  btnCopyExceed.addEventListener('click', copyExceedanceToClipboard);
  btnExportExceedCsv.addEventListener('click', exportExceedanceCsv);
  btnCopyCurrentTable.addEventListener('click', copyCurrentActiveTable);
  btnExportFullExcel.addEventListener('click', exportFullMultiSheetExcel);

  // 檔案拖曳與上傳
  dropZone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', handleBatchFilesSelect);

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processMultipleFiles(Array.from(e.dataTransfer.files));
    }
  });
}

function switchTab(tab) {
  activeTab = tab;
  if (tab === 'pivot') {
    tabPivotBtn.classList.add('active');
    tabFlatBtn.classList.remove('active');
    pivotViewContainer.style.display = 'block';
    flatViewContainer.style.display = 'none';
  } else {
    tabFlatBtn.classList.add('active');
    tabPivotBtn.classList.remove('active');
    flatViewContainer.style.display = 'block';
    pivotViewContainer.style.display = 'none';
  }
}

/**
 * 農藥名稱正規化映射（不分大小寫）
 */
function normalizeAnalyteName(rawName) {
  if (!rawName) return '';
  const lower = rawName.trim().toLowerCase();
  if (lower.includes('carbofuran')) return 'Carbofuran';
  if (lower.includes('imidacloprid')) return 'Imidacloprid';
  if (lower.includes('acetamiprid')) return 'Acetamiprid';
  if (lower.includes('chlorpyrifos')) return 'Chlorpyrifos';
  if (lower.includes('fipronil')) return 'Fipronil';
  return rawName.trim();
}

/**
 * 解析單一資料列並做超標判定
 */
function evaluateRecord(batchName, sampleId, matrix, analyteRaw, area, isArea, concRaw) {
  const analyte = normalizeAnalyteName(analyteRaw);
  const cleanId = String(sampleId || '').trim();
  const cleanMatrix = String(matrix || '').trim();
  const concStr = String(concRaw || '').trim();

  const stdInfo = pesticideLimits[analyte] || { limit: 0, loq: 0.01, zh: '' };
  const limit = stdInfo.limit;

  let isExceeded = false;
  let status = '合格';
  let numericConc = null;
  let exceedMultiplier = null;

  if (concStr.toLowerCase().includes('<loq') || concStr.toLowerCase().includes('nd') || concStr === '') {
    status = '未檢出 (<LOQ)';
  } else {
    const val = parseFloat(concStr);
    if (!isNaN(val)) {
      numericConc = val;
      if (val > limit) {
        isExceeded = true;
        status = '超標';
        exceedMultiplier = limit > 0 ? (val / limit).toFixed(2) : '∞';
      } else {
        status = '合格';
      }
    } else {
      status = '數值異常';
    }
  }

  return {
    batch: batchName,
    sampleId: cleanId,
    matrix: cleanMatrix,
    analyte: analyte,
    analyteZh: stdInfo.zh,
    area: area || '-',
    isArea: isArea || '-',
    rawConc: concStr,
    numericConc: numericConc,
    limit: limit,
    isExceeded: isExceeded,
    exceedMultiplier: exceedMultiplier,
    status: status
  };
}

/**
 * 載入三週示範批次資料 (共 90 筆)
 */
function loadThreeWeeksDemoData() {
  const demoWeek1 = [
    ["V101","小白菜","Carbofuran","441","159028","<LOQ"],
    ["V101","小白菜","Imidacloprid","409","154942","<LOQ"],
    ["V101","小白菜","Acetamiprid","426","163629","<LOQ"],
    ["V101","小白菜","Chlorpyrifos","425","140040","<LOQ"],
    ["V101","小白菜","Fipronil","14230","144918","<LOQ"],
    ["V102","番茄","Carbofuran","31973","153502","<LOQ"],
    ["V102","番茄","Imidacloprid","344","144801","<LOQ"],
    ["V102","番茄","Acetamiprid","698791","149133","0.1663"],
    ["V102","番茄","Chlorpyrifos","373","147156","<LOQ"],
    ["V102","番茄","Fipronil","3710","148269","<LOQ"],
    ["V103","高麗菜","Carbofuran","409","148430","<LOQ"],
    ["V103","高麗菜","Imidacloprid","428032","155869","0.1018"],
    ["V103","高麗菜","Acetamiprid","387","169269","<LOQ"],
    ["V103","高麗菜","Chlorpyrifos","381","151032","<LOQ"],
    ["V103","高麗菜","Fipronil","382","159366","<LOQ"],
    ["V104","小白菜","Carbofuran","34014","149728","<LOQ"],
    ["V104","小白菜","Imidacloprid","425","150625","<LOQ"],
    ["V104","小白菜","Acetamiprid","329","149526","<LOQ"],
    ["V104","小白菜","Chlorpyrifos","482","134481","<LOQ"],
    ["V104","小白菜","Fipronil","479","165114","<LOQ"],
    ["V105","番茄","Carbofuran","384","153858","<LOQ"],
    ["V105","番茄","Imidacloprid","486","157317","<LOQ"],
    ["V105","番茄","Acetamiprid","415","147737","<LOQ"],
    ["V105","番茄","Chlorpyrifos","353","152628","<LOQ"],
    ["V105","番茄","Fipronil","401","147079","<LOQ"],
    ["V106","高麗菜","Carbofuran","470","142860","<LOQ"],
    ["V106","高麗菜","Imidacloprid","2555595","159313","0.6084"],
    ["V106","高麗菜","Acetamiprid","365","164897","<LOQ"],
    ["V106","高麗菜","Chlorpyrifos","171293","150951","0.0407"],
    ["V106","高麗菜","Fipronil","458","162958","<LOQ"]
  ];

  const demoWeek2 = [
    ["V201","小白菜","CARBOFURAN","59268","171692","0.014"],
    ["V201","小白菜","IMIDACLOPRID","945496","137485","0.225"],
    ["V201","小白菜","ACETAMIPRID","527926","153393","0.1256"],
    ["V201","小白菜","CHLORPYRIFOS","355","146136","<LOQ"],
    ["V201","小白菜","FIPRONIL","8363","153484","<LOQ"],
    ["V202","番茄","CARBOFURAN","378","157429","<LOQ"],
    ["V202","番茄","IMIDACLOPRID","1439832","149913","0.3427"],
    ["V202","番茄","ACETAMIPRID","395105","152016","0.094"],
    ["V202","番茄","CHLORPYRIFOS","447","149762","<LOQ"],
    ["V202","番茄","FIPRONIL","11646","144411","<LOQ"],
    ["V203","高麗菜","CARBOFURAN","484","151247","<LOQ"],
    ["V203","高麗菜","IMIDACLOPRID","447","163020","<LOQ"],
    ["V203","高麗菜","ACETAMIPRID","460","155117","<LOQ"],
    ["V203","高麗菜","CHLORPYRIFOS","376","149957","<LOQ"],
    ["V203","高麗菜","FIPRONIL","51992","152393","0.0123"],
    ["V204","小白菜","CARBOFURAN","470","166882","<LOQ"],
    ["V204","小白菜","IMIDACLOPRID","572788","149972","0.1363"],
    ["V204","小白菜","ACETAMIPRID","316","145088","<LOQ"],
    ["V204","小白菜","CHLORPYRIFOS","395","150553","<LOQ"],
    ["V204","小白菜","FIPRONIL","464","145990","<LOQ"],
    ["V205","番茄","CARBOFURAN","97461","152315","0.0231"],
    ["V205","番茄","IMIDACLOPRID","1759390","152213","0.4188"],
    ["V205","番茄","ACETAMIPRID","463","158369","<LOQ"],
    ["V205","番茄","CHLORPYRIFOS","446","149325","<LOQ"],
    ["V205","番茄","FIPRONIL","401","150998","<LOQ"],
    ["V206","高麗菜","CARBOFURAN","414","155088","<LOQ"],
    ["V206","高麗菜","IMIDACLOPRID","463","150149","<LOQ"],
    ["V206","高麗菜","ACETAMIPRID","460","144806","<LOQ"],
    ["V206","高麗菜","CHLORPYRIFOS","405","142815","<LOQ"],
    ["V206","高麗菜","FIPRONIL","1209","152005","<LOQ"]
  ];

  const demoWeek3 = [
    ["V301","小白菜","Carbofuran","312","147274","<LOQ"],
    ["V301","小白菜","Imidacloprid","1329362","145975","0.3164"],
    ["V301","小白菜","Acetamiprid","198588","148610","0.0472"],
    ["V301","小白菜","Chlorpyrifos","162080","145810","0.0385"],
    ["V301","小白菜","Fipronil","487","141556","<LOQ"],
    ["V302","番茄","Carbofuran","47950","152400","0.0113"],
    ["V302","番茄","Imidacloprid","3422649","149266","0.8148"],
    ["V302","番茄","Acetamiprid","701032","147247","0.1668"],
    ["V302","番茄","Chlorpyrifos","403","155786","<LOQ"],
    ["V302","番茄","Fipronil","22593","153956","<LOQ"],
    ["V303","高麗菜","Carbofuran","388","161180","<LOQ"],
    ["V303","高麗菜","Imidacloprid","366","148498","<LOQ"],
    ["V303","高麗菜","Acetamiprid","341","160558","<LOQ"],
    ["V303","高麗菜","Chlorpyrifos","328","165536","<LOQ"],
    ["V303","高麗菜","Fipronil","409","155030","<LOQ"],
    ["V304","小白菜","Carbofuran","20187","149684","<LOQ"],
    ["V304","小白菜","Imidacloprid","486","150775","<LOQ"],
    ["V304","小白菜","Acetamiprid","11831","146353","<LOQ"],
    ["V304","小白菜","Chlorpyrifos","149153","152642","0.0354"],
    ["V304","小白菜","Fipronil","3770","163393","<LOQ"],
    ["V305","番茄","Carbofuran","58817","150526","0.0139"],
    ["V305","番茄","Imidacloprid","4348675","142451","1.0353"],
    ["V305","番茄","Acetamiprid","1055488","148851","0.2512"],
    ["V305","番茄","Chlorpyrifos","365729","138446","0.087"],
    ["V305","番茄","Fipronil","392","150440","<LOQ"],
    ["V306","高麗菜","Carbofuran","116240","155488","0.0276"],
    ["V306","高麗菜","Imidacloprid","966722","145894","0.2301"],
    ["V306","高麗菜","Acetamiprid","489","146131","<LOQ"],
    ["V306","高麗菜","Chlorpyrifos","102901","148385","0.0244"],
    ["V306","高麗菜","Fipronil","12900","145683","<LOQ"]
  ];

  loadedBatches = [
    {
      batchName: '2026-09-20',
      records: demoWeek1.map(r => evaluateRecord('2026-09-20', r[0], r[1], r[2], r[3], r[4], r[5]))
    },
    {
      batchName: '2026-09-27',
      records: demoWeek2.map(r => evaluateRecord('2026-09-27', r[0], r[1], r[2], r[3], r[4], r[5]))
    },
    {
      batchName: '2026-10-04',
      records: demoWeek3.map(r => evaluateRecord('2026-10-04', r[0], r[1], r[2], r[3], r[4], r[5]))
    }
  ];

  updateAllViews();
}

/**
 * 重新計算並更新所有介面視圖
 */
function updateAllViews() {
  renderBatchBadges();

  // 匯總所有批次紀錄
  const allRecords = [];
  loadedBatches.forEach(b => {
    // 重新用最新 limits 評價
    b.records = b.records.map(r => evaluateRecord(b.batchName, r.sampleId, r.matrix, r.analyte, r.area, r.isArea, r.rawConc));
    allRecords.push(...b.records);
  });

  const exceedRecords = allRecords.filter(r => r.isExceeded);

  // 1. 更新統計卡片
  statBatchCount.textContent = loadedBatches.length;
  statTotalTests.textContent = allRecords.length;
  statExceedCount.textContent = exceedRecords.length;
  badgeExceedCount.textContent = `${exceedRecords.length} 筆超標`;

  // 2. 渲染超標清單
  renderExceedTable(exceedRecords);

  // 3. 渲染矩陣總表
  renderPivotTable(allRecords);

  // 4. 渲染全批次明細
  renderFlatTable(allRecords);
}

/**
 * 渲染批次清單徽章
 */
function renderBatchBadges() {
  if (loadedBatches.length === 0) {
    loadedBatchesBar.innerHTML = `<span style="font-size: 0.85rem; color: var(--text-muted);">尚未匯入任何批次檔案</span>`;
    return;
  }

  loadedBatchesBar.innerHTML = `
    <span style="font-size: 0.85rem; font-weight: 600; color: var(--text-secondary);">已載入批次：</span>
  ` + loadedBatches.map((b, idx) => `
    <span class="batch-badge">
      📅 ${b.batchName} (${b.records.length}筆)
      <span style="cursor: pointer; margin-left: 4px; font-weight: bold; color: var(--danger);" data-del-idx="${idx}" title="移除此批次">✕</span>
    </span>
  `).join('');

  loadedBatchesBar.querySelectorAll('[data-del-idx]').forEach(el => {
    el.addEventListener('click', () => {
      const idx = parseInt(el.dataset.delIdx, 10);
      loadedBatches.splice(idx, 1);
      updateAllViews();
    });
  });
}

/**
 * 渲染超標品項表格
 */
function renderExceedTable(exceedRecords) {
  if (exceedRecords.length === 0) {
    exceedTableBody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align: center; color: var(--success); padding: 1.5rem; font-weight: 500;">
          🎉 恭喜！目前所有已匯入批次之檢測樣品全數合格，無任何農藥殘留超標。
        </td>
      </tr>
    `;
    return;
  }

  exceedTableBody.innerHTML = exceedRecords.map(r => `
    <tr class="cell-exceeded">
      <td><span class="batch-badge" style="background:#fff;">${r.batch}</span></td>
      <td style="font-weight: 700;">${r.sampleId}</td>
      <td>${r.matrix}</td>
      <td><strong>${r.analyte}</strong> <small>(${r.analyteZh})</small></td>
      <td class="mono" style="font-size: 1rem; font-weight: 800;">${r.rawConc}</td>
      <td class="mono">${r.limit}</td>
      <td class="mono" style="font-weight: 800; color: #7f1d1d;">+${r.exceedMultiplier} 倍</td>
      <td><span class="badge" style="background-color: #ef4444; color: #fff;">超標</span></td>
    </tr>
  `).join('');
}

/**
 * 渲染樣品矩陣總表 (Pivot View)
 */
function renderPivotTable(allRecords) {
  if (allRecords.length === 0) {
    pivotTableBody.innerHTML = `
      <tr>
        <td colspan="9" style="text-align: center; color: var(--text-muted); padding: 2rem;">
          請上傳批次檔案或點擊「載入三週示範數據」
        </td>
      </tr>
    `;
    return;
  }

  // 依據 batch + sampleId 分組
  const sampleMap = new Map();
  allRecords.forEach(r => {
    const key = `${r.batch}__${r.sampleId}`;
    if (!sampleMap.has(key)) {
      sampleMap.set(key, {
        batch: r.batch,
        sampleId: r.sampleId,
        matrix: r.matrix,
        analytes: {},
        hasExceed: false,
        exceedCount: 0
      });
    }
    const sample = sampleMap.get(key);
    sample.analytes[r.analyte] = r;
    if (r.isExceeded) {
      sample.hasExceed = true;
      sample.exceedCount++;
    }
  });

  const targets = ['Carbofuran', 'Imidacloprid', 'Acetamiprid', 'Chlorpyrifos', 'Fipronil'];

  pivotTableBody.innerHTML = Array.from(sampleMap.values()).map(s => {
    let cellsHtml = '';
    targets.forEach(t => {
      const rec = s.analytes[t];
      if (!rec) {
        cellsHtml += `<td class="mono" style="color: var(--text-muted);">-</td>`;
      } else if (rec.isExceeded) {
        cellsHtml += `<td class="cell-exceeded mono" title="超標！容許量: ${rec.limit}">
          ${rec.rawConc}
          <div style="font-size: 0.72rem; font-weight: normal;">(+${rec.exceedMultiplier}倍)</div>
        </td>`;
      } else if (rec.rawConc.toLowerCase().includes('<loq')) {
        cellsHtml += `<td class="mono cell-loq">&lt;LOQ</td>`;
      } else {
        cellsHtml += `<td class="mono">${rec.rawConc}</td>`;
      }
    });

    const statusBadge = s.hasExceed
      ? `<span class="badge" style="background-color: var(--danger-bg); color: var(--danger); font-weight: 700;">⚠️ 超標 (${s.exceedCount}項)</span>`
      : `<span class="badge badge-success">✅ 合格</span>`;

    return `
      <tr style="${s.hasExceed ? 'background-color: #fffaf0;' : ''}">
        <td><span class="batch-badge">${s.batch}</span></td>
        <td style="font-weight: 600;">${s.sampleId}</td>
        <td>${s.matrix}</td>
        ${cellsHtml}
        <td>${statusBadge}</td>
      </tr>
    `;
  }).join('');
}

/**
 * 渲染全批次合併明細 (Flat View)
 */
function renderFlatTable(allRecords) {
  if (allRecords.length === 0) {
    flatTableBody.innerHTML = `
      <tr>
        <td colspan="10" style="text-align: center; color: var(--text-muted); padding: 2rem;">
          尚無明細數據
        </td>
      </tr>
    `;
    return;
  }

  flatTableBody.innerHTML = allRecords.map((r, idx) => `
    <tr class="${r.isExceeded ? 'cell-exceeded' : ''}">
      <td style="text-align: center; color: var(--text-muted); font-size: 0.8rem;">${idx + 1}</td>
      <td><span class="batch-badge">${r.batch}</span></td>
      <td style="font-weight: 500;">${r.sampleId}</td>
      <td>${r.matrix}</td>
      <td><strong>${r.analyte}</strong> <small>(${r.analyteZh})</small></td>
      <td class="mono">${r.area}</td>
      <td class="mono">${r.isArea}</td>
      <td class="mono" style="${r.isExceeded ? 'font-weight: 700;' : ''}">${r.rawConc}</td>
      <td class="mono">${r.limit}</td>
      <td>
        <span class="badge ${r.isExceeded ? 'badge-warning' : (r.rawConc.includes('<LOQ') ? '' : 'badge-success')}" style="${r.isExceeded ? 'background-color:#fee2e2; color:#b91c1c; font-weight:700;' : ''}">
          ${r.status}
        </span>
      </td>
    </tr>
  `).join('');
}

/**
 * 檔案解析與載入
 */
function handleBatchFilesSelect(e) {
  if (e.target.files && e.target.files.length > 0) {
    processMultipleFiles(Array.from(e.target.files));
  }
}

async function processMultipleFiles(files) {
  let importedCount = 0;
  for (const file of files) {
    try {
      const rawRows = await ExcelHelper.parseFile(file);
      if (!rawRows || rawRows.length < 2) continue;

      // 檔名擷取日期批次
      let batchName = file.name.replace(/\.[^/.]+$/, '');
      const match = file.name.match(/\d{8}|\d{4}-\d{2}-\d{2}/);
      if (match) {
        const d = match[0];
        batchName = d.length === 8 ? `${d.slice(0,4)}-${d.slice(4,6)}-${d.slice(6,8)}` : d;
      }

      // 欄位對應
      const header = rawRows[0].map(h => String(h).trim().toLowerCase());
      const findIdx = (keywords) => header.findIndex(h => keywords.some(k => h.includes(k)));

      const idIdx = findIdx(['sample id', 'sampleid', '樣品編號', 'sample']);
      const matrixIdx = findIdx(['matrix', '基質', '樣品類型', '蔬菜']);
      const analyteIdx = findIdx(['analyte', '化合物', '農藥', '項目']);
      const areaIdx = findIdx(['peak area', 'area', '面積']);
      const isAreaIdx = findIdx(['istd area', 'is area', '內標']);
      const concIdx = findIdx(['calc conc', 'conc', '濃度']);

      const records = [];
      for (let i = 1; i < rawRows.length; i++) {
        const row = rawRows[i];
        if (!row || row.length === 0 || row.every(c => c === '')) continue;

        const sId = idIdx !== -1 ? row[idIdx] : row[0];
        const sMatrix = matrixIdx !== -1 ? row[matrixIdx] : row[1];
        const sAnalyte = analyteIdx !== -1 ? row[analyteIdx] : row[2];
        const sArea = areaIdx !== -1 ? row[areaIdx] : row[3];
        const sIsArea = isAreaIdx !== -1 ? row[isAreaIdx] : row[4];
        const sConc = concIdx !== -1 ? row[concIdx] : row[5];

        records.push(evaluateRecord(batchName, sId, sMatrix, sAnalyte, sArea, sIsArea, sConc));
      }

      if (records.length > 0) {
        // 若已有相同 batchName 則覆蓋，否則新增
        const existIdx = loadedBatches.findIndex(b => b.batchName === batchName);
        if (existIdx !== -1) {
          loadedBatches[existIdx] = { batchName, records };
        } else {
          loadedBatches.push({ batchName, records });
        }
        importedCount++;
      }
    } catch (err) {
      console.error(err);
      LabUtils.showToast(`檔案 ${file.name} 匯入失敗: ${err.message}`, 'danger');
    }
  }

  if (importedCount > 0) {
    updateAllViews();
    LabUtils.showToast(`成功匯入 ${importedCount} 個批次檔案！`, 'success');
  }
}

/**
 * 複製超標清單
 */
function copyExceedanceToClipboard() {
  const allRecords = loadedBatches.flatMap(b => b.records);
  const exceedRecords = allRecords.filter(r => r.isExceeded);
  if (exceedRecords.length === 0) {
    LabUtils.showToast('目前無超標品項可複製', 'info');
    return;
  }

  let text = `批次日期\t樣品編號\t蔬菜基質\t超標農藥\t中文名稱\t實測濃度(mg/kg)\t法規容許量(mg/kg)\t超標倍數\n`;
  exceedRecords.forEach(r => {
    text += `${r.batch}\t${r.sampleId}\t${r.matrix}\t${r.analyte}\t${r.analyteZh}\t${r.rawConc}\t${r.limit}\t+${r.exceedMultiplier}倍\n`;
  });

  LabUtils.copyToClipboard(text, '已複製超標品項清單！');
}

/**
 * 匯出超標清單 CSV
 */
function exportExceedanceCsv() {
  const allRecords = loadedBatches.flatMap(b => b.records);
  const exceedRecords = allRecords.filter(r => r.isExceeded);
  if (exceedRecords.length === 0) {
    LabUtils.showToast('目前無超標品項可匯出', 'info');
    return;
  }

  const exportData = [
    ['批次日期', '樣品編號', '蔬菜基質', '超標農藥名稱', '中文名稱', '實測濃度 (mg/kg)', '法規容許量 (mg/kg)', '超標倍數']
  ];
  exceedRecords.forEach(r => {
    exportData.push([r.batch, r.sampleId, r.matrix, r.analyte, r.analyteZh, r.rawConc, r.limit, `+${r.exceedMultiplier}倍`]);
  });

  const filename = `農藥殘留超標清單_${ExcelHelper.getTimestamp()}.csv`;
  ExcelHelper.exportCsv(exportData, filename);
  LabUtils.showToast(`已匯出超標清單：${filename}`, 'success');
}

/**
 * 複製目前作用中的表格
 */
function copyCurrentActiveTable() {
  const table = activeTab === 'pivot' ? document.getElementById('pivotTable') : document.getElementById('flatTable');
  const rows = Array.from(table.querySelectorAll('tr'));
  if (rows.length === 0) return;

  let text = '';
  rows.forEach(tr => {
    const cells = Array.from(tr.querySelectorAll('th, td'));
    text += cells.map(c => c.innerText.replace(/\n/g, ' ').trim()).join('\t') + '\n';
  });

  LabUtils.copyToClipboard(text, `已複製${activeTab === 'pivot' ? '矩陣總表' : '全批次明細'}！`);
}

/**
 * 匯出完整 Excel 報表 (包含 3 個工作表)
 */
function exportFullMultiSheetExcel() {
  if (loadedBatches.length === 0) {
    LabUtils.showToast('目前無數據可匯出', 'warning');
    return;
  }

  if (typeof XLSX === 'undefined') {
    LabUtils.showToast('Excel 套件載入失敗，改用 CSV 匯出', 'warning');
    exportExceedanceCsv();
    return;
  }

  const allRecords = loadedBatches.flatMap(b => b.records);
  const exceedRecords = allRecords.filter(r => r.isExceeded);

  // 1. Sheet 1: 超標清單
  const sheet1Data = [
    ['【農藥殘留超過法規容許量清單】'],
    ['匯出時間', new Date().toLocaleString()],
    ['超標總筆數', exceedRecords.length],
    [],
    ['批次日期', '樣品編號', '蔬菜基質', '超標農藥', '中文名稱', '實測濃度 (mg/kg)', '法規容許量 (mg/kg)', '超標倍數']
  ];
  exceedRecords.forEach(r => {
    sheet1Data.push([r.batch, r.sampleId, r.matrix, r.analyte, r.analyteZh, r.rawConc, r.limit, `+${r.exceedMultiplier}倍`]);
  });

  // 2. Sheet 2: 樣品矩陣總表
  const targets = ['Carbofuran', 'Imidacloprid', 'Acetamiprid', 'Chlorpyrifos', 'Fipronil'];
  const sheet2Data = [
    ['【多批次農藥殘留檢測樣品矩陣總表】'],
    ['批次日期', '樣品編號', '蔬菜基質', 'Carbofuran (加保扶, 0.02)', 'Imidacloprid (益達胺, 0.5)', 'Acetamiprid (亞滅培, 0.2)', 'Chlorpyrifos (陶斯松, 0.05)', 'Fipronil (芬普尼, 0.005)', '綜合判定']
  ];

  const sampleMap = new Map();
  allRecords.forEach(r => {
    const key = `${r.batch}__${r.sampleId}`;
    if (!sampleMap.has(key)) {
      sampleMap.set(key, {
        batch: r.batch,
        sampleId: r.sampleId,
        matrix: r.matrix,
        analytes: {},
        hasExceed: false,
        exceedCount: 0
      });
    }
    const sample = sampleMap.get(key);
    sample.analytes[r.analyte] = r;
    if (r.isExceeded) {
      sample.hasExceed = true;
      sample.exceedCount++;
    }
  });

  sampleMap.forEach(s => {
    const row = [s.batch, s.sampleId, s.matrix];
    targets.forEach(t => {
      const rec = s.analytes[t];
      row.push(rec ? rec.rawConc : '-');
    });
    row.push(s.hasExceed ? `超標 (${s.exceedCount}項)` : '合格');
    sheet2Data.push(row);
  });

  // 3. Sheet 3: 全批次合併明細
  const sheet3Data = [
    ['【全批次農藥殘留檢測逐筆明細】'],
    ['批次日期', '樣品編號', '蔬菜基質', '化合物名稱', 'Peak Area', 'ISTD Area', '實測濃度 (mg/kg)', '法規容許量 (mg/kg)', '檢驗判定']
  ];
  allRecords.forEach(r => {
    sheet3Data.push([r.batch, r.sampleId, r.matrix, r.analyte, r.area, r.isArea, r.rawConc, r.limit, r.status]);
  });

  // 建立 Workbook 並加入 3 個 Sheet
  const wb = XLSX.utils.book_new();
  const ws1 = XLSX.utils.aoa_to_sheet(sheet1Data);
  const ws2 = XLSX.utils.aoa_to_sheet(sheet2Data);
  const ws3 = XLSX.utils.aoa_to_sheet(sheet3Data);

  XLSX.utils.book_append_sheet(wb, ws1, '⚠️ 超標清單');
  XLSX.utils.book_append_sheet(wb, ws2, '📊 樣品矩陣總表');
  XLSX.utils.book_append_sheet(wb, ws3, '📋 全批次合併明細');

  const filename = `多批次農藥殘留彙整_${ExcelHelper.getTimestamp()}.xlsx`;
  XLSX.writeFile(wb, filename);
  LabUtils.showToast(`已成功匯出完整 Excel 報表：${filename}`, 'success');
}

/**
 * 法規標準 Modal 相關
 */
function renderLimitsModalTable() {
  limitsTableBody.innerHTML = Object.keys(pesticideLimits).map(k => {
    const item = pesticideLimits[k];
    return `
      <tr>
        <td><strong>${k}</strong> <small style="color:var(--text-secondary);">(${item.zh})</small></td>
        <td><input type="number" step="any" class="form-control form-control-sm limit-val mono" data-analyte="${k}" value="${item.limit}"></td>
        <td><input type="number" step="any" class="form-control form-control-sm loq-val mono" data-analyte="${k}" value="${item.loq}"></td>
      </tr>
    `;
  }).join('');
}

function saveLimitsFromModal() {
  const limitInputs = limitsTableBody.querySelectorAll('.limit-val');
  const loqInputs = limitsTableBody.querySelectorAll('.loq-val');

  limitInputs.forEach(input => {
    const analyte = input.dataset.analyte;
    const val = parseFloat(input.value);
    if (!isNaN(val) && pesticideLimits[analyte]) {
      pesticideLimits[analyte].limit = val;
    }
  });

  loqInputs.forEach(input => {
    const analyte = input.dataset.analyte;
    const val = parseFloat(input.value);
    if (!isNaN(val) && pesticideLimits[analyte]) {
      pesticideLimits[analyte].loq = val;
    }
  });

  limitsModal.style.display = 'none';
  updateAllViews();
  LabUtils.showToast('法規容許量已更新並重新判定！', 'success');
}

async function handleLimitsFileUpload(e) {
  if (e.target.files && e.target.files[0]) {
    try {
      const rows = await ExcelHelper.parseFile(e.target.files[0]);
      if (!rows || rows.length < 2) return;

      let updatedCount = 0;
      for (let i = 1; i < rows.length; i++) {
        const r = rows[i];
        if (!r || r.length < 2) continue;
        const rawName = r[0];
        const analyte = normalizeAnalyteName(rawName);
        const limitVal = parseFloat(r[1]);
        const loqVal = r.length >= 3 ? parseFloat(r[2]) : 0.01;

        if (analyte && !isNaN(limitVal)) {
          if (!pesticideLimits[analyte]) {
            pesticideLimits[analyte] = { limit: limitVal, loq: isNaN(loqVal) ? 0.01 : loqVal, zh: '' };
          } else {
            pesticideLimits[analyte].limit = limitVal;
            if (!isNaN(loqVal)) pesticideLimits[analyte].loq = loqVal;
          }
          updatedCount++;
        }
      }

      renderLimitsModalTable();
      updateAllViews();
      LabUtils.showToast(`成功載入 ${updatedCount} 筆法規容許量！`, 'success');
    } catch (err) {
      console.error(err);
      LabUtils.showToast(`標準檔載入失敗: ${err.message}`, 'danger');
    }
  }
}
