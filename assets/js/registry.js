/**
 * assets/js/registry.js - 工具清單註冊表
 * 
 * 💡 新增工具說明：
 * 每週新增小工具時，只需在 tools 陣列中新增一筆物件，首頁就會自動生成對應的卡片與分類！
 */

export const TOOL_CATEGORIES = [
  { id: 'all', name: '全部工具' },
  { id: 'instrument', name: '儀器分析' },
  { id: 'solution', name: '溶液配製' },
  { id: 'stats', name: '數據統計' }
];

export const TOOLS_REGISTRY = [
  {
    id: 'icpms-calibration',
    title: 'ICP-MS 檢量線計算機',
    category: 'instrument',
    categoryName: '儀器分析',
    description: '標準品線性回歸擬合、R² 判定、樣品訊號自動換算濃度、支援 Excel 上傳與檢量線圖表匯出。',
    url: './tools/icpms-calibration/index.html',
    badge: '熱門',
    status: 'ready', // ready | upcoming
    updatedAt: '2026-11-20'
  },
  {
    id: 'unit-dilution-converter',
    title: '稀釋與單位換算',
    category: 'solution',
    categoryName: '溶液配製',
    description: '多基質（水樣、土壤、食品）批次換算、上機單位自動標準化、前處理定容稱重校正與報告匯出。',
    url: './tools/units/index.html',
    badge: '新功能',
    status: 'ready',
    updatedAt: '2026-11-20'
  },
  {
    id: 'multi-batch-consolidator',
    title: '多批次結果彙整',
    category: 'stats',
    categoryName: '數據統計',
    description: '跨週多批次數據自動合併、異構欄位自動對齊、農藥殘留法規容許量自動比對與超標清單產出。',
    url: './tools/merge/index.html',
    badge: '新功能',
    status: 'ready',
    updatedAt: '2026-11-20'
  },
  {
    id: 'dioxin-teq-calculator',
    title: '戴奧辛 TEQ 計算機',
    category: 'instrument',
    categoryName: '儀器分析',
    description: '支援 17 種 PCDD/Fs 同源物 WHO-TEQ 批次計算、Lower/Middle/Upper Bound 對照、13C 回收率品管警示與貢獻分佈圖表。',
    url: './tools/teq/index.html',
    badge: '新功能',
    status: 'ready',
    updatedAt: '2026-12-03'
  },
  {
    id: 'qc-control-chart',
    title: 'QC 管制圖',
    category: 'stats',
    categoryName: '數據統計',
    description: '繪製 LCS / Spike 等品管數據管制圖，支援 Mean ± 2SD/3SD 與自訂界線、趨勢異常判讀、離群點試算與報表匯出。',
    url: './tools/qc/index.html',
    badge: '新功能',
    status: 'ready',
    updatedAt: '2026-12-03'
  }
];
