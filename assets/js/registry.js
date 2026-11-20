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
    id: 'dilution-calculator',
    title: '溶液稀釋與母液換算',
    category: 'solution',
    categoryName: '溶液配製',
    description: '快速計算 C1V1 = C2V2、多階序列稀釋 (Serial Dilution) 與溶質稱重換算，防呆計算避免配錯。',
    url: '#',
    badge: '即將推出',
    status: 'upcoming',
    updatedAt: '規劃中'
  },
  {
    id: 'batch-summary',
    title: '多批次實驗數據彙整',
    category: 'stats',
    categoryName: '數據統計',
    description: '批次貼上多次重複量測數值，自動計算平均值 (Mean)、標準差 (SD)、%RSD 與離群值 (Q-test) 標記。',
    url: '#',
    badge: '即將推出',
    status: 'upcoming',
    updatedAt: '規劃中'
  }
];
