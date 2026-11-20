# 稀釋與單位換算 (Unit & Dilution Converter) 工具規格 (SPEC.md)

本文件定義「我的實驗室工具箱」中「稀釋與單位換算」小工具的專屬功能規格與工程實作細節。本工具遵守專案根目錄之 [SPEC.md](../../SPEC.md) 共同規範。

---

## 1. 工具定位與目標

- **工具名稱**：稀釋與單位換算 (Unit & Dilution Converter)
- **所屬目錄**：`tools/units/`
- **所屬分類**：溶液配製 / 數據統計 (solution / stats)
- **主要用途**：
  解決實驗室微量分析（如 ICP-MS、ICP-OES、AAS）在多基質（水樣、土壤、食品）批次上機時，常見的單位不一致（如 $\mu\text{g/L}$、$\text{mg/L}$、$\text{ppm}$、$\text{ppb}$）、定容稱重換算複雜及資料缺漏問題。提供自動化資料清洗、基準對齊、法定報告濃度換算與一鍵匯出功能。

---

## 2. 數值標準化與計算公式規範

### 2.1 上機濃度標準化 (Normalization to $\mu\text{g/L}$)
儀器測得之上機濃度單位多元，計算前必須先正規化為基準單位 $\mu\text{g/L}$：

| 原始單位表記（不分大小寫與符號） | 轉換倍率 (Factor) | 基準換算說明 |
| :--- | :---: | :--- |
| `ug/L`, `µg/L`, `UG/L` | $\times 1$ | 基準單位 $\mu\text{g/L}$ |
| `ppb` | $\times 1$ | 水溶液基質中 $1\text{ ppb} \approx 1\ \mu\text{g/L}$ |
| `ng/mL` | $\times 1$ | $1\text{ ng/mL} = 1000\text{ ng/L} = 1\ \mu\text{g/L}$ |
| `mg/L` | $\times 1000$ | $1\text{ mg/L} = 1000\ \mu\text{g/L}$ |
| `ppm` | $\times 1000$ | 水溶液基質中 $1\text{ ppm} \approx 1\text{ mg/L} = 1000\ \mu\text{g/L}$ |

$$\text{標準化上機濃度 } C_{\text{norm}} (\mu\text{g/L}) = C_{\text{raw}} \times \text{Factor}$$

---

### 2.2 樣品基質報告濃度換算公式

#### 1. 水樣 (Water Sample)
- **法定報告單位**：$\mu\text{g/L}$
- **公式**：
  $$\text{報告濃度 } (\mu\text{g/L}) = C_{\text{norm}} (\mu\text{g/L}) \times DF$$
  *(其中 $DF$ 為稀釋倍數 Dilution Factor，未稀釋時為 1)*

#### 2. 土壤與食品 (Soil & Food Samples)
- **法定報告單位**：$\text{mg/kg}$ (相當於 $\mu\text{g/g}$ 或 $\text{ppm}$)
- **公式**：
  $$\text{報告含量 } (\text{mg/kg}) = \frac{C_{\text{norm}} (\mu\text{g/L}) \times DF \times V (\text{mL})}{W (\text{g}) \times 1000}$$
  *(其中 $V$ 為定容體積 mL，$W$ 為稱取樣品重 g)*
  > **單位驗算依據**：
  > $$\frac{\mu\text{g}}{\text{L}} \times \text{mL} \times \frac{1}{\text{g}} \times \frac{1}{1000} = \frac{\mu\text{g}}{1000\text{ mL}} \times \text{mL} \times \frac{1}{1000\text{ g}} = \frac{\mu\text{g}}{\text{kg}} \times \frac{1}{1000} = \frac{\text{mg}}{\text{kg}}$$

---

## 3. 資料清洗與例外防呆規則 (Data Cleaning & Validation)

針對批次匯入（如 `sample_results (2).csv`）中可能出現的人為鍵入疏失，工具必須具備自動容錯機制：

1. **字串修剪 (Trim)**：
   - 樣品編號前後之空白字元必須自動剔除（例：`"W-107 "` 自動清洗為 `"W-107"`）。
   - 樣品類型與元素名稱前後空白自動剔除。
2. **單位字串正規化**：
   - 自動將特殊符號（如微米符號 `µ` / `\u00B5`）轉換對齊。
   - 忽略英文大小寫（例：`UG/L` 與 `ug/L` 視為相同）。
3. **稀釋倍數預設值**：
   - 若欄位為空值、小於等於 0 或未填，自動預設為 `1`。
4. **缺失值與異常狀態標記**：
   - **上機濃度缺失**（如 `F-304`）：報告濃度欄位標註為 `「資料缺失」`。
   - **固體樣品前處理參數不全**：土壤或食品樣品之定容體積 $V$ 或樣品重 $W$ 缺失或 $\le 0$ 時，報告濃度標註為 `「參數不全」`。
   - **容錯與高亮**：出現上述異常時，**不得中斷其他正常列的運算**；在畫面上該列以淡黃色或淡紅色底色高亮提醒，便於使用者一眼辨識。

---

## 4. UI/UX 介面與操作流程規範

遵循全域 SPEC.md 之版面標準：

### 4.1 頂部導覽與操作列 (Header & Action Bar)
- 「← 返回工具箱首頁」按鈕。
- 標題：「**🔄 稀釋與單位換算 (Unit & Dilution Converter)**」。
- 快速操作按鈕：
  - `💡 載入範例資料`：一鍵載入 `sample_results (2).csv` 的 16 筆示範數據並立即觸發計算。
  - `🗑️ 清除全部`：清空現有輸入與計算結果。

### 4.2 數值格式與顯示控制列 (Settings Bar)
- **小數點位數選單**：支援 2 ~ 6 位（預設 4 位）。
- **科學記號開關**：切換純數值或科學記號顯示（例：$1.25 \times 10^{-3}$）。

### 4.3 資料輸入區 (Input Section)
- **檔案上傳區 (Dropzone)**：
  - 支援拖曳或點選上傳 `.csv` 與 `.xlsx` 檔案。
  - 自動偵測標頭欄位並解析資料。
- **線上可編輯互動表格**：
  - 欄位包含：`樣品編號`、`樣品類型` (下拉/輸入: 水樣/土壤/食品)、`元素`、`上機濃度`、`單位`、`稀釋倍數`、`定容體積 (mL)`、`樣品重 (g)`。
  - 使用者可直接在網頁格子中點擊修正數值（例如補充缺漏的濃度或重稱重量）。
  - 支援「+ 新增一列」與「✕ 刪除該列」功能。

### 4.4 計算結果與報表匯出區 (Results & Export Section)
- **結果摘要資訊**：顯示總樣品數、成功換算筆數、異常筆數。
- **對照分析表格**：
  - 完整保留所有輸入欄位，並於右側追加：
    - `標準化上機濃度 (µg/L)`
    - `最終報告濃度` (數值)
    - `報告單位` (水樣為 `µg/L`，土壤與食品為 `mg/kg`)
- **操作按鈕**：
  - `📋 一鍵複製結果文字`：以 Tab 分隔文字複製至剪貼簿，可直接貼入 Excel。
  - `📥 匯出 Excel 報表 (.xlsx)`：命名格式為 `稀釋單位換算_YYYYMMDD_HHmm.xlsx`。
  - `📥 匯出 CSV 報表 (.csv)`。

---

## 5. 首頁整合與註冊項目

本工具實作完成後，將於 [assets/js/registry.js](../../assets/js/registry.js) 正式啟用：

```javascript
{
  id: 'unit-dilution-converter',
  title: '稀釋與單位換算',
  category: 'solution',
  categoryName: '溶液配製',
  description: '多元基質（水樣、土壤、食品）批次換算、上機單位自動標準化、前處理定容稱重校正與報告匯出。',
  url: './tools/units/index.html',
  badge: '新功能',
  status: 'ready',
  updatedAt: '2026-11-20'
}
```

---

## 6. 驗收核對清單 (Acceptance Checklist)

- [ ] 上傳 `sample_results (2).csv` 能順暢解析 16 筆數據且不報錯。
- [ ] 編號帶空白（如 `W-107 `）能自動 trim 乾淨。
- [ ] 單位包含 `mg/L`, `ppm`, `ppb`, `µg/L`, `ng/mL`, `UG/L` 能精準對齊為 $\mu\text{g/L}$。
- [ ] 水樣報告單位正確換算為 $\mu\text{g/L}$。
- [ ] 土壤與食品依定容與稱樣重正確換算為 $\text{mg/kg}$。
- [ ] 缺漏數值（如 `F-304`）以「資料缺失」標記且高亮警示，其他列運算正常。
- [ ] 點擊「載入範例資料」能重現完整計算。
- [ ] 小數點位數切換與科學記號切換能即時反應。
- [ ] 一鍵複製與 Excel 匯出功能正常運作。
