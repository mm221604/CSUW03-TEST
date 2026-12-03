# 戴奧辛 TEQ 計算機 (Dioxin TEQ Calculator) 工具規格 (SPEC.md)

本文件定義「我的實驗室工具箱」中「戴奧辛 TEQ 計算機」小工具的專屬功能規格與工程實作細節。本工具遵守專案根目錄之 [SPEC.md](../../SPEC.md) 共同規範。

---

## 1. 工具定位與目標

- **工具名稱**：戴奧辛 TEQ 計算機 (Dioxin TEQ Calculator)
- **所屬目錄**：`tools/teq/`
- **所屬分類**：儀器分析 (`instrument`)
- **主要用途**：
  協助超微量分析實驗室針對 17 種 2,3,7,8-取代多氯二苯並戴奧辛與呋喃（PCDD/Fs）檢測數據，批次或單筆計算世界衛生組織毒性當量（WHO-TEQ），支援 Lower / Middle / Upper Bound 未檢出（ND）處理對照、碳-13 內標回收率（`13C Recovery (%)`）品管警示、同源物毒性貢獻分析與圖表／報表匯出。

---

## 2. 數值標準與計算公式規範

### 2.1 涵蓋同源物與預設 TEF 表 (WHO 2005 TEF)
預設內建 17 種 2,3,7,8-取代 PCDD/Fs 同源物及 `WHO 2005 TEF` 權重（對應 [WHO2005_TEF.csv](../../sample-data/teq/WHO2005_TEF.csv)）：

| 類別 | 同源物 (Congener) | WHO 2005 TEF |
| :--- | :--- | :---: |
| **PCDDs (7 種)** | `2,3,7,8-TeCDD` | `1` |
| | `1,2,3,7,8-PeCDD` | `1` |
| | `1,2,3,4,7,8-HxCDD` | `0.1` |
| | `1,2,3,6,7,8-HxCDD` | `0.1` |
| | `1,2,3,7,8,9-HxCDD` | `0.1` |
| | `1,2,3,4,6,7,8-HpCDD` | `0.01` |
| | `OCDD` | `0.0003` |
| **PCDFs (10 種)** | `2,3,7,8-TeCDF` | `0.1` |
| | `1,2,3,7,8-PeCDF` | `0.03` |
| | `2,3,4,7,8-PeCDF` | `0.3` |
| | `1,2,3,4,7,8-HxCDF` | `0.1` |
| | `1,2,3,6,7,8-HxCDF` | `0.1` |
| | `2,3,4,6,7,8-HxCDF` | `0.1` |
| | `1,2,3,7,8,9-HxCDF` | `0.1` |
| | `1,2,3,4,6,7,8-HpCDF` | `0.01` |
| | `1,2,3,4,7,8,9-HpCDF` | `0.01` |
| | `OCDF` | `0.0003` |

- **TEF 擴充與切換**：
  - 預設開箱即用 `WHO 2005 TEF`，不強制要求使用者每次上傳。
  - 提供下拉切換其他常見標準（如 `WHO 1998 TEF`、`I-TEF`）。
  - 提供「匯入自訂 TEF 對照表（`.csv` / `.xlsx`）」功能，格式為 `Congener, TEF`。

### 2.2 ND（未檢出）有效濃度與 TEQ 計算公式
當某同源物濃度為檢出數值 $C_i$ 時，有效濃度 $C_{\text{eff}, i} = C_i$；當濃度為 `ND`（未檢出）時，依偵測極限 $DL_i$ 提供三種計算模式：

- **Lower Bound (`ND = 0`)**：$C_{\text{eff}, i} = 0$
- **Middle Bound (`ND = 1/2 DL`)**：$C_{\text{eff}, i} = 0.5 \times DL_i$
- **Upper Bound (`ND = DL`)**：$C_{\text{eff}, i} = DL_i$

個別同源物毒性當量與樣品總毒性當量：
$$\text{TEQ}_i = C_{\text{eff}, i} \times \text{TEF}_i$$
$$\text{Total TEQ} = \sum_{i=1}^{17} \text{TEQ}_i \quad (\text{單位：pg WHO-TEQ/g})$$

個別同源物毒性貢獻佔比：
$$\text{Contribution}_i (\%) = \frac{\text{TEQ}_i}{\text{Total TEQ}} \times 100\%$$
*(若 $\text{Total TEQ} = 0$，貢獻佔比顯示 `0%`)*

---

## 3. 資料清洗與品管檢核規則

### 3.1 13C 內標回收率品管檢核 (`13C Recovery (%)`)
- 提供可自訂的回收率合格區間設定（**預設下限 `50%`、上限 `130%`**）。
- 若該筆同源物的回收率超出合格區間（例如範例資料中 `S04` 的 `2,3,4,7,8-PeCDF` 為 `32.4%`）：
  - 在「同源物明細表」該列以**紅字／警示徽章**標示異常。
  - 在「樣品總表」顯示該樣品的異常項目數量與品管警示狀態。
  - **仍照常計入 TEQ 計算**，保留完整運算結果供分析人員自行判讀。

### 3.2 匯入清洗與防呆容錯
1. **字串修剪 (Trim)**：自動剔除 `Sample` 與 `Congener` 前後空白與引號。
2. **ND 辨識**：自動辨識 `"ND"`、`"nd"`、`"<DL"` 或空白值為未檢出；若同時缺少 `DL` 數值，則以 `0` 計算並於該列顯示缺漏提示。
3. **非數值與缺漏處理**：遇到非預期的非數字文字時安全略過或標示警示，**不得中斷其他正常樣品的 TEQ 計算**。

---

## 4. UI/UX 介面與操作流程規範

遵循全域 [SPEC.md](../../SPEC.md) 之六大區塊標準架構：

### 4.1 頂部導覽與操作列 (Header & Action Bar)
- 「← 返回首頁」按鈕。
- 標題：「**🧪 戴奧辛 TEQ 計算機 (Dioxin TEQ Calculator)**」與簡短操作說明。
- 快速操作列：
  - `💡 載入範例資料`：一鍵載入 [dioxin_congeners (1).csv](../../sample-data/teq/dioxin_congeners%20(1).csv)（`S01`～`S05` 共 85 筆數據）並立即觸發計算。
  - `🗑️ 清除全部資料`：還原至初始空白狀態。

### 4.2 設定控制列 (Settings Bar)
- **TEF 標準選擇**：`WHO 2005 TEF`（預設）/ `WHO 1998 TEF` / `I-TEF` / `匯入自訂 TEF (CSV/Excel)`。
- **ND 計算模式（主檢視切換）**：`Lower Bound (ND = 0)` / `Middle Bound (ND = 1/2 DL)` / `Upper Bound (ND = DL)`（切換時即時重算明細表與圖表；樣品總表則固定同時並列三者）。
- **13C 回收率合格區間**：下限 `%`（預設 `50`）～ 上限 `%`（預設 `130`）。
- **數值顯示設定**：小數點位數選單（2～6 位，預設 4 位）與科學記號顯示開關。

### 4.3 資料輸入區 (Input Section)
支援三種輸入方式（以分頁或切換區整合）：
1. **批次檔案上傳 (CSV / Excel)**：
   - 支援拖曳或點選上傳 `.csv`、`.xlsx`、`.xls`（長表格格式：`Sample, Congener, Conc (pg/g), DL (pg/g), 13C Recovery (%)`）。
   - 自動偵測標頭列並支援彈性欄位名稱對齊。
2. **剪貼簿貼上**：
   - 提供文字框可直接貼上從 Excel 複製的多列數據（Tab 或逗號分隔），一鍵解析匯入。
3. **單一樣品手動輸入表**：
   - 預先列出 17 種同源物名稱（含對應 TEF），使用者可直接輸入樣品名稱、各同源物濃度（可填數字或 `ND`）、`DL` 與 `13C Recovery (%)`。

### 4.4 計算結果展示區 (Results Section)
1. **樣品總表 (Sample Summary Table)**：
   - 欄位：`樣品編號`、`Lower Bound TEQ`、`Middle Bound TEQ`、`Upper Bound TEQ`、`ND 項數`、`13C 回收率品管狀態`（顯示「正常」或「N 項異常」警示徽章）。
2. **同源物明細表 (Congener Breakdown Table)**：
   - 提供樣品下拉選單（切換檢視 `S01`～`S05` 或單一樣品明細）。
   - 欄位：`同源物`、`實測濃度 (pg/g)`、`DL (pg/g)`、`採用濃度`、`TEF`、`TEQ (pg WHO-TEQ/g)`、`毒性貢獻 (%)`、`13C 回收率 (%)`、`品管狀態`。
3. **匯出與複製按鈕**：
   - `📋 一鍵複製結果文字`：複製樣品 TEQ 摘要表（Tab 分隔，方便直接貼入 Excel）。
   - `📥 匯出 Excel 報表 (.xlsx)`：產出含「樣品總表」與「同源物明細」雙分頁之 Excel 檔，檔名格式為 `戴奧辛TEQ計算_YYYYMMDD_HHmm.xlsx`。
   - `📥 匯出 CSV`：匯出完整計算明細 `.csv`。

### 4.5 圖表視覺化區 (Chart Section)
使用 Chart.js 繪製，每張圖表皆附帶 `下載圖表 (PNG)` 按鈕：
1. **各樣品總 TEQ 比較長條圖**：比較各樣品在目前選定 ND 模式（或並列 Lower / Middle / Upper）下的總 TEQ 值。
2. **同源物 TEQ 貢獻分佈圖**：依目前選定樣品顯示 17 種同源物之 TEQ 貢獻比例（或各樣品之同源物堆疊貢獻長條圖），快速識別主要毒性來源（例如 `2,3,4,7,8-PeCDF`、`1,2,3,7,8-PeCDD`）。

---

## 5. 首頁整合與註冊項目

本工具實作完成後，將於 [assets/js/registry.js](../../assets/js/registry.js) 正式註冊：

```javascript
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
}
```

---

## 6. 驗收核對清單 (Acceptance Checklist)

- [ ] 點擊「載入範例資料」能正確解析 `dioxin_congeners (1).csv` 的 5 個樣品（85 筆資料）並完成計算。
- [ ] 樣品總表正確顯示 `S01`～`S05` 各自的 Lower / Middle / Upper Bound 總 TEQ 與 `ND` 項數。
- [ ] `S04` 的 `2,3,4,7,8-PeCDF` 回收率 `32.4%` 在預設 `50% ~ 130%` 區間下正確觸發警示標記，且仍計入 TEQ 計算。
- [ ] 可正常切換 `WHO 2005` / `WHO 1998` / `I-TEF` 或上傳自訂 TEF CSV 並即時重算。
- [ ] 支援批次上傳 `.csv` / `.xlsx`、剪貼簿貼上、以及 17 種同源物手動輸入表。
- [ ] 兩張圖表（樣品總 TEQ 比較、同源物 TEQ 貢獻分佈）顯示正確且可匯出高解析度 PNG。
- [ ] 一鍵複製、Excel 多分頁匯出與 CSV 匯出皆可正常運作。
