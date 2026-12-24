# Stride 下一步（建議優先序）

## P0（先做）

1. **完成資料層串接（storage + provider + hook）**
   - 把 `src/lib/engine.ts` 現有規則接到可操作 state flow。
   - 首次載入做 `version` 檢查與 fallback（壞資料時回到 `createInitialState`）。

2. **完成任務頁核心流程（建立/編輯任務、instant 完成、focus 開始/結束）**
   - 所有寫入都經過 engine（禁止 UI 直接改 state）。
   - 任務建立與編輯共用 `validateTaskInput`，避免前後規則不一致。

3. **補強可濫用防線**
   - `S` 任務的「升級為 S」要在編輯流程確實計入每日/每週上限。
   - `focus` 需檢查 `endTime >= startTime`，避免負時長或時鐘跳動造成異常。
   - `dailyXpCap` 建議加下限（>= 0）與合理上限，避免設定過大破壞平衡。

## P1（接著做）

4. **完成 Dashboard（今日指標 + 等級進度 + 提醒）**
   - 指標直接用 `deriveTodayMetrics / deriveUserProgress / deriveCurrentEnergy`。
   - 顯示今日娛樂分鐘與有效日條件差距（可引導行為）。

5. **完成 Weekly Review（近 7 天）**
   - 顯示 productive XP、有效日、invalid 次數、分布與待校準任務。

## P2（MVP 收尾）

6. **測試與校準**
   - 針對公式與反刷分規則補單元測試（cap、streak、weekly bonus、energy）。
     - 2026-12-24：`tests/unit/progress.test.ts` 涵蓋有效日條件、週獎勵（週一到週日、不跨週合併）、streak 加減、升級門檻、Energy 夾在 0–100、同任務每日 3 次、B 每日 100 XP。單一任務的 `dailyXpCap` 是每次還是每天，等 PR #6 決定後再補。
   - 用 2~3 組模擬資料驗證「正常使用」與「濫用嘗試」下數值是否合理。

7. **UX 微調**
   - 任務完成/失效回饋文案（繁中）。
   - 危險操作（刪任務、結束 focus）加二次確認。
     - 2026-12-24：結束 focus 已加確認（取消已投入 ≥ 1 分鐘、未達最低有效時間就按完成／部分完成）；`src/components/tasks/focus-confirm.ts`，測試 `tests/component/focus-confirm.test.ts`。目前沒有刪任務功能。
