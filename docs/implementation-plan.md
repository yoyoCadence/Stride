# Stride MVP 實作計畫

## 1. 建議技術架構

- 前端：Next.js 16 + React 19 + TypeScript
- UI：App Router + Tailwind CSS v4
- 狀態管理：React Context + 自訂 hook
- 儲存：localStorage local-first
- 資料層：以單一 `AppState` 為 source of truth，衍生 Dashboard / Review 指標

### 為什麼先採 local-first

- 目前是單人使用，先解決互動速度與規則驗證，比帳號與同步更重要
- XP / Energy / Streak 公式仍在調校期，本地資料迭代成本最低
- 後續若接資料庫，可將 `storage adapter` 替換為 API / IndexedDB / 雲端同步

## 2. 專案資料夾結構

```text
src/
  app/
    layout.tsx
    page.tsx
    tasks/page.tsx
    review/page.tsx
    globals.css
  components/
    layout/
      app-shell.tsx
      top-nav.tsx
    dashboard/
      home-dashboard.tsx
    tasks/
      task-board.tsx
      task-form.tsx
      focus-session-card.tsx
    review/
      weekly-review.tsx
    providers/
      stride-provider.tsx
  hooks/
    use-stride.ts
  lib/
    constants.ts
    formulas.ts
    date.ts
    engine.ts
    storage.ts
    templates.ts
    types.ts
```

## 3. 主要資料模型

- `Task`
- `TaskSession`
- `DailyCheckIn`
- `AppState`

### 重要延伸欄位

- `defaultDurationMinutes`
  - 原規格缺少 instant / recovery / entertainment 的預設時長，MVP 需要它才能正確算回能
- `recoveryQuality`
  - 原規格提到「一般娛樂」與「短影音 / 滑社群」，但資料模型沒有欄位可區分
- `taskSnapshot`
  - 若任務之後被編輯，舊 session 仍應保留當時的 value / difficulty / resistance

## 4. 核心公式與計算模組設計

- `constants.ts`
  - 權重表、門檻、上限、文案映射
- `formulas.ts`
  - base XP、final XP、energy cost / gain、streak multiplier、level requirement
- `engine.ts`
  - 每日摘要、反刷分規則、週回顧、valueConfidence、等級與精力衍生狀態

## 5. 頁面與元件拆分

### 首頁

- 今日 productiveXP
- 等級與升級進度
- streakDays
- currentEnergy
- 今日 entertainment 分鐘
- 今日提醒

### 任務頁

- 任務總覽
- instant 任務快速完成
- focus 任務開始 / 結束
- 建立與編輯任務表單
- 進行中 focus session 卡片

### 週回顧頁

- 本週 productiveXP
- S / A / B 分布
- recovery / entertainment 分布
- 本週有效日數
- 最常完成任務
- 待校準任務
- invalid 次數

## 6. MVP 分階段計畫

### 第一階段：規格固化

- 建立文件
- 建立型別
- 建立常數
- 建立公式與計算引擎

### 第二階段：資料層

- 建立 localStorage adapter
- 建立 provider / hook
- 建立內建任務模板

### 第三階段：可操作介面

- 首頁 Dashboard
- 任務頁
- focus 計時與結算
- 任務建立 / 編輯

### 第四階段：週回顧

- 週統計
- 校準清單
- 失效投入與娛樂分布

## 7. 規格風險、矛盾與可濫用點

### A. `每 7 天內` 週獎勵會重複發放

- rolling window 會導致連續多天重複達標，造成 bonus 可疊刷

### B. `S 任務每日 / 每週新增上限` 可透過編輯繞過

- 先建成 B 再改成 S，就能逃避新增限制

### C. `recoveryQuality` 有規則但沒有欄位

- 目前資料模型無法區分一般娛樂與短影音

### D. focus 與 instant 的 XP multiplier 不夠一致

- instant 是否吃 streakMultiplier 沒寫清楚，會導致同樣是 task 卻兩套算法

### E. valueConfidence 的 `成果紀錄` 定義不完整

- session 沒有成果連結或輸出欄位

## 8. 建議修正

### 修正 1：週獎勵改為每個曆週只結算一次

- 以週一到週日為單位
- 每週有效日 >= 5，該週固定 +60 XP

### 修正 2：S 限制改為新增或升級為 S 都算一次

- MVP 對建立與編輯成 S 都套用限制

### 修正 3：新增 `recoveryQuality`

- `recovery`
- `entertainment`
- `low-quality-entertainment`

### 修正 4：instant task 也吃 streakMultiplier

- 只要是 `impactType = task` 且有 XP，就適用 streakMultiplier

### 修正 5：MVP 先用 `completed focus session` 視為成果紀錄

- 後續再新增 deliverable URL / note / artifact

## 9. MVP 決策

- 先不做帳號
- 先不做多人
- 先不做雲同步
- 先不做真正背景計時器同步
- 先用 localStorage + client state 完成可執行版本
