# Stride

單人使用的「任務打卡 + 經驗值升級 + 精力管理」Web App。  
技術基礎：Next.js + TypeScript + local-first。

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
