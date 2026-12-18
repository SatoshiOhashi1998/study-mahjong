# Study Mahjong

三人麻雀の期待値検索と、対局スクリーンショットの振り返りを行うアプリです。

## 機能

- 三麻の要求打点・期待値データ検索（既存機能を新構成へ移行予定）
- スクリーンショットのライブラリ管理
- 日付・タイトル・メモ・タグの編集
- SHA-256による画像識別（ファイル名変更後も同一画像として扱う）
- 画像フォルダの再スキャン

## 開発環境

Python 3.11以降を推奨します。

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

.env の `MAHJONG_IMAGE_DIR` にスクリーンショットの保存先を指定します。
`MAHJONG_DB_PATH` は省略可能で、省略時は `data/mahjong.db` を使用します。

## 起動

```powershell
python run.py
```

APIは `/api/mahjong` 以下にあります。

- `GET /api/mahjong/images`
- `GET /api/mahjong/images/{id}`
- `PATCH /api/mahjong/images/{id}`
- `GET /api/mahjong/images/{id}/file`
- `GET /api/mahjong/tags`
- `POST /api/mahjong/scan`

画像ファイル自体は移動・コピー・削除しません。DBには画像のパスとメタデータのみを保存します。
