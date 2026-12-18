# Study Mahjong

React + TypeScript + Vite で再構築する三人麻雀学習アプリです。旧Flask版の三麻期待値検索を移植し、対局スクリーンショットのライブラリ機能を統合します。

## 機能

- 三麻の要求打点・アガリ期待値検索
- 放銃率一覧
- スクリーンショット一覧・検索・タグ絞り込み
- 画像の日付・タイトル・メモ・タグ編集
- SHA-256による画像識別とフォルダ再スキャン（Flask API側）
- 画像ファイルは移動・コピーせず、指定ディレクトリから参照

## 開発

```powershell
npm install
npm run dev
```

Vite開発サーバーではAPIをPersonalHub（localhost:5000）にプロキシする設定を追加予定です。

## ビルド

```powershell
npm run build
```

ビルド成果物は `dist/` です。PersonalHubでは `app/static/react/StudyMahjong/` に配置し、`/react/StudyMahjong/` から配信します。

## API契約

- `GET /api/mahjong/expectations` : 期待値検索用CSVデータ一式
- `GET /api/mahjong/images` : 画像一覧（page, per_page, q, tag）
- `GET /api/mahjong/images/{id}` : 画像詳細
- `PATCH /api/mahjong/images/{id}` : 画像メタデータ更新
- `GET /api/mahjong/images/{id}/file` : 画像ファイル
- `GET /api/mahjong/tags` : タグ一覧
- `POST /api/mahjong/scan` : 画像フォルダ再スキャン
