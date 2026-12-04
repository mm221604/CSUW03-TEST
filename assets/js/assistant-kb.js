/**
 * assets/js/assistant-kb.js - 實驗室小助手知識庫與情境設定
 */

export const CONTEXT_META = {
  home: {
    label: '工具箱首頁',
    quickQuestions: [
      '這裡有哪些分析工具？',
      '實驗數據會上傳到雲端嗎？',
      '支援哪些檔案匯入與匯出？'
    ]
  },
  icpms: {
    label: 'ICP-MS 檢量線計算機',
    quickQuestions: [
      '檢量線需要幾點標準品？',
      'R² 多少才算合格？',
      '如何匯入 Excel 數據？'
    ]
  },
  units: {
    label: '稀釋與單位換算',
    quickQuestions: [
      '水樣與土壤公式差在哪？',
      '支援哪些上機濃度單位？',
      '缺漏值怎麼處理？'
    ]
  },
  merge: {
    label: '多批次結果彙整',
    quickQuestions: [
      '欄位名稱不同可以合併嗎？',
      '法規容許量怎麼比對？',
      '可以自訂農藥標準嗎？'
    ]
  },
  teq: {
    label: '戴奧辛 TEQ 計算機',
    quickQuestions: [
      'Lower / Middle / Upper Bound 差在哪？',
      '13C 回收率異常怎麼標記？',
      '可以匯入自訂 TEF 表嗎？'
    ]
  },
  qc: {
    label: 'QC 管制圖',
    quickQuestions: [
      '警戒線與管制線怎麼算？',
      '什麼是連續 7 點同側規則？',
      '如何排除離群點試算？'
    ]
  },
  admin: {
    label: '管理員帳號管理',
    quickQuestions: [
      '如何核准新註冊成員？',
      '怎麼設定管理員權限？',
      '停用帳號會怎樣？'
    ]
  }
};

export function detectPageContext(pathname = window.location.pathname) {
  const p = String(pathname).toLowerCase();
  if (p.includes('/tools/icpms-calibration')) return 'icpms';
  if (p.includes('/tools/units')) return 'units';
  if (p.includes('/tools/merge')) return 'merge';
  if (p.includes('/tools/teq')) return 'teq';
  if (p.includes('/tools/qc')) return 'qc';
  if (p.includes('/admin.html')) return 'admin';
  return 'home';
}

export const KNOWLEDGE_BASE = [
  {
    id: 'global-tools-overview',
    context: 'home',
    title: '工具箱五大分析模組總覽',
    keywords: ['有哪些工具', '工具箱', '功能', '介紹', '導覽', '全部', '怎麼用'],
    answer: [
      '目前實驗室工具箱提供 5 個專用分析工具：',
      '1. ICP-MS 檢量線計算機：線性回歸 y=ax+b、R² 判定與未知樣品換算。',
      '2. 稀釋與單位換算：水樣 (µg/L) 與土壤/食品 (mg/kg) 批次換算。',
      '3. 多批次結果彙整：異構欄位對齊合併與農藥容許量超標比對。',
      '4. 戴奧辛 TEQ 計算機：17 種 PCDD/Fs 同源物 WHO-TEQ、ND 處理與 13C 品管。',
      '5. QC 管制圖：Mean ± 2SD/3SD 管制線、趨勢異常判讀與離群點試算。'
    ].join('\n')
  },
  {
    id: 'global-privacy',
    context: 'home',
    title: '數據隱私與安全性說明',
    keywords: ['上傳', '雲端', '隱私', '安全', '外傳', '資料庫', 'neon', '機密'],
    answer: [
      '您的實驗數據安全有完整保障：',
      '• 5 個分析工具的所有數值運算、檔案解析與圖表繪製皆在「本機瀏覽器」內完成，原始實驗數據不會上傳至任何外部伺服器或 AI API。',
      '• 雲端資料庫（Neon Postgres）目前僅用於儲存「登入帳號與權限管理」資料。'
    ].join('\n')
  },
  {
    id: 'global-io',
    context: 'home',
    title: '支援的檔案匯入與匯出格式',
    keywords: ['匯入', '匯出', 'excel', 'csv', 'xlsx', 'png', '複製', '格式', '剪貼簿'],
    answer: [
      '全站工具皆支援統一的資料交換格式：',
      '• 匯入：拖曳上傳 .csv、.xlsx、.xls 檔案，或直接從 Excel 複製貼上剪貼簿內容；每個工具也附有「💡 載入範例資料」可一鍵試用。',
      '• 匯出：支援一鍵複製摘要（Tab 分隔可直接貼回 Excel）、匯出 .xlsx 報表、匯出 .csv，以及高解析度圖表 .png 下載。'
    ].join('\n')
  },
  {
    id: 'icpms-points',
    context: 'icpms',
    title: 'ICP-MS 檢量線標準品點數與操作',
    keywords: ['檢量線', '標準品', '幾點', '回歸', '線性', 'icpms', 'icp-ms', '斜率', '截距', '空白'],
    answer: [
      '• 建議至少輸入 3 點以上（常見為 5～6 點）不同濃度的標準品，系統會以最小平方法計算線性回歸 y = ax + b。',
      '• 若有勾選「扣除空白訊號」，系統會先將標準品與樣品訊號扣除空白值後再進行擬合與換算。'
    ].join('\n'),
    actionLink: { label: '前往 ICP-MS 檢量線計算機 →', url: '/tools/icpms-calibration/index.html' }
  },
  {
    id: 'icpms-r2',
    context: 'icpms',
    title: '決定係數 R² 判定標準',
    keywords: ['r2', 'r²', '決定係數', '相關係數', '合格', '線性度'],
    answer: [
      '• 決定係數 R² 越接近 1 代表線性關係越好。一般儀器分析實務通常要求 R² ≥ 0.995（部分方法要求 ≥ 0.999）。',
      '• 若 R² 偏低，建議檢查標準品配製濃度、是否有離群點，或檢視右側散佈圖確認曲線偏移位置。'
    ].join('\n'),
    actionLink: { label: '前往 ICP-MS 檢量線計算機 →', url: '/tools/icpms-calibration/index.html' }
  },
  {
    id: 'units-formula',
    context: 'units',
    title: '水樣與土壤／食品換算公式差異',
    keywords: ['水樣', '土壤', '食品', '公式', '稀釋', '單位', '定容', '稱重', 'mg/kg', 'ug/l'],
    answer: [
      '計算前會先將上機濃度正規化為 µg/L，再依基質套用公式：',
      '• 水樣 (報告單位 µg/L)：標準化上機濃度 × 稀釋倍數 (DF)。',
      '• 土壤與食品 (報告單位 mg/kg)：(標準化上機濃度 × DF × 定容體積 mL) ÷ (樣品重 g × 1000)。'
    ].join('\n'),
    actionLink: { label: '前往稀釋與單位換算 →', url: '/tools/units/index.html' }
  },
  {
    id: 'units-supported',
    context: 'units',
    title: '支援的上機濃度單位與缺漏值處理',
    keywords: ['上機單位', 'ppb', 'ppm', 'ng/ml', 'mg/l', '缺漏', '缺失', '參數不全', '防呆'],
    answer: [
      '• 支援單位（不分大小寫）：ug/L、µg/L、ppb、ng/mL（以上倍率 ×1）；mg/L、ppm（倍率 ×1000）。',
      '• 防呆處理：若上機濃度空白會標記「資料缺失」；固體樣品缺少定容體積或樣品重會標記「參數不全」，不會中斷其他列運算。'
    ].join('\n'),
    actionLink: { label: '前往稀釋與單位換算 →', url: '/tools/units/index.html' }
  },
  {
    id: 'merge-columns',
    context: 'merge',
    title: '多批次異構欄位合併與農藥比對',
    keywords: ['多批次', '合併', '彙整', '欄位', '異構', '農藥', '容許量', '超標', 'loq', 'mrl'],
    answer: [
      '• 異構欄位對齊：即使不同批次檔案的欄位名稱略有差異，系統會自動對應樣品編號、分析項目、測值與單位並合併為統一長表。',
      '• 法規比對：可依內建或自行上傳的農藥容許量標準 (.csv) 自動標記「合格 / 檢出未超標 / 超標」。'
    ].join('\n'),
    actionLink: { label: '前往多批次結果彙整 →', url: '/tools/merge/index.html' }
  },
  {
    id: 'teq-nd-bounds',
    context: 'teq',
    title: '戴奧辛 TEQ 的 Lower / Middle / Upper Bound 差異',
    keywords: ['teq', '戴奧辛', 'dioxin', 'nd', '未檢出', 'dl', '偵測極限', 'lower', 'middle', 'upper', 'bound'],
    answer: [
      '當某同源物為 ND（未檢出）時，依偵測極限 DL 有三種常見計算方式：',
      '• Lower Bound (ND = 0)：未檢出以 0 計，代表最低可能毒性當量。',
      '• Middle Bound (ND = 1/2 DL)：以偵測極限的一半代入，常用於風險評估折衷。',
      '• Upper Bound (ND = DL)：以完整偵測極限代入，代表最保守上限。',
      '樣品總表會同時並列三種結果方便您對照！'
    ].join('\n'),
    actionLink: { label: '前往戴奧辛 TEQ 計算機 →', url: '/tools/teq/index.html' }
  },
  {
    id: 'teq-recovery-tef',
    context: 'teq',
    title: '13C 回收率品管警示與自訂 TEF 表',
    keywords: ['13c', '回收率', 'recovery', 'tef', 'who2005', 'who1998', 'itef', '自訂', '異常', '品管'],
    answer: [
      '• 13C 回收率品管：預設合格區間為 50% ~ 130%（可在上方設定列自行修改），超出範圍會在明細表與總表以紅字／警示徽章提示，但仍照常計入 TEQ 計算供人員判讀。',
      '• TEF 標準：預設內建 WHO 2005 TEF，可切換 WHO 1998 / I-TEF，或點擊「匯入自訂 TEF」上傳包含 Congener, TEF 欄位的 CSV/Excel。'
    ].join('\n'),
    actionLink: { label: '前往戴奧辛 TEQ 計算機 →', url: '/tools/teq/index.html' }
  },
  {
    id: 'qc-limits',
    context: 'qc',
    title: 'QC 管制圖的警戒線 (WL) 與管制線 (CL)',
    keywords: ['qc', '管制圖', '警戒線', '管制線', 'wl', 'cl', 'sd', '標準差', 'mean', 'rsd'],
    answer: [
      '• 統計計算模式（預設）：以未排除的有效數據計算平均值 Mean 與樣本標準差 SD，警戒線為 Mean ± 2SD、管制線為 Mean ± 3SD。',
      '• 自訂方法界線模式：可於上方切換為「自訂方法界線」，手動輸入目標中心線（如 100%）與固定的 WL/CL 上下限。'
    ].join('\n'),
    actionLink: { label: '前往 QC 管制圖 →', url: '/tools/qc/index.html' }
  },
  {
    id: 'qc-rules-exclude',
    context: 'qc',
    title: '連續 7 點同側趨勢規則與離群點排除試算',
    keywords: ['趨勢', '7點', '6點', '同側', '上升', '下降', 'westgard', '離群', '排除', '試算'],
    answer: [
      '• 趨勢規則：可勾選「連續 7 點同側」（連續 7 點皆大於或皆小於中心線，代表系統性偏移）與「連續 6 點升降」（連續 6 點單調遞增或遞減，代表儀器漂移）。',
      '• 離群點試算：切換到「✍️ 線上資料編輯表」分頁，勾選特定日期的「排除統計」，即可即時重算排除後的 Mean、SD 與新管制線。'
    ].join('\n'),
    actionLink: { label: '前往 QC 管制圖 →', url: '/tools/qc/index.html' }
  },
  {
    id: 'admin-users-guide',
    context: 'admin',
    title: '管理員帳號核准與權限管理',
    keywords: ['核准', '管理員', '帳號', '停用', '刪除', '權限', '待核准', 'admin'],
    answer: [
      '• 新成員註冊後預設為「待核准」狀態，無法登入工具箱；管理員可點擊該列「核准啟用」按鈕開通。',
      '• 也可依需求切換「設為管理員 / 改為成員」、暫時「停用」或「刪除」帳號（系統會自動保護目前登入中的管理員帳號不被誤刪或停用）。'
    ].join('\n'),
    actionLink: { label: '前往帳號管理頁 →', url: '/admin.html' }
  }
];
