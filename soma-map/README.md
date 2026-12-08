# SOMA-MAP — Somatic OS（デモ用モックアップ）

言葉にならない身体感覚（重さ・張り・詰まり・冷え・抜け感）を可視化・構造化し、
施術ブリーフィングへ自動翻訳、「感覚パターン × アプローチ × 施術後変化」を独自データとして蓄積するプラットフォームの投資家・提携先向けデモです。

## 起動

```bash
cd soma-map
npm install
npm run dev      # http://localhost:5173
```

- バックエンド不要。状態は React state + `localStorage`（ヘッダー右上「リセット」で初期化）
- 構成: Vite + React + TypeScript + Tailwind CSS v4

## 構成

| ファイル | 役割 |
|---|---|
| `src/data.ts` | 部位・質感・アプローチのマスタ、初期データ、翻訳エンジン（`translate`） |
| `src/store.ts` | 状態管理・localStorage 永続化・フィードバック時のパターン統計更新 |
| `src/views/CustomerView.tsx` | 顧客：感覚マッピング・送信・ビフォーアフター |
| `src/views/PractitionerView.tsx` | 施術者：ブリーフィング・推奨アプローチ・施術後記録 |
| `src/views/KpiView.tsx` | 運営/投資家：データ蓄積・パターン改善率・ARR・リピート率 |

※ 数値・店舗名・事例はすべて架空です。
