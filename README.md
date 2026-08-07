# Stride

單人使用的「任務打卡 + 經驗值升級 + 精力管理」Web App。  
技術基礎：Next.js + TypeScript + local-first。

## 畫面

> 實機截圖，`npm run dev` 後拍攝。

![任務清單](docs/screenshots/tasks.png)

任務清單：左側建立任務時就要決定 Value / Difficulty / Resistance、最低有效分鐘、冷卻與每日 XP 上限——
防刷規則寫在資料結構裡，不是事後才判斷。右側 Focus 任務需要計時與結算，只有達最低有效時間才不會被判 invalid。

![首頁](docs/screenshots/home.png)

首頁把三條線分開顯示：productiveXP（成長）、Energy（恢復）、節奏分數 streak，
並在「今日判定」直接說明今天還缺什麼才算有效日。

## 開發啟動

```bash
npm install
npm run dev
```

打開 [http://localhost:3000](http://localhost:3000)。

## 測試架構（v1）

目前採用 **Node 內建 `node:test`**，搭配：

- `--experimental-strip-types`：直接執行 TypeScript 測試檔
- `tests/alias-loader.mjs`：解決 `@/` 路徑 alias

### 測試分層

- **Unit**：核心公式與規則（`tests/unit`）
- **Component-level logic**：重要 UI 互動邏輯（`tests/component`）
- **Integration**：關鍵使用者流程（`tests/integration`）

## 測試指令

```bash
# 全部測試
npm run test

# 依層執行
npm run test:unit
npm run test:component
npm run test:integration
npm run test:all
```

## 其他品質檢查

```bash
npm run lint
npm run build
```

## 測試檔案結構

```text
tests/
  alias-loader.mjs
  unit/
  component/
  integration/
```
