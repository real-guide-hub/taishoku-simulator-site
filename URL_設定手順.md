# アフィリエイトURL 差し替え手順書（退職シミュレーター1号機）

## 編集するファイル（1ファイルだけ）
`assets/affiliate-config.js`

## 差し替える枠の一覧
1. `insurance_fp`：保険・家計の無料相談（例：ガーデン等のFP無料相談）
2. `taishoku_agency`：退職代行・手続きサポートの無料相談（例：ネルサポ等）

※ `official_note_taishoku` と `official_note_jikka` は設定済み（稼働中）です。
※ `is_active: false` または `url: ''` の間は、リンク切れにならず自動で公式note「やさしい退職ガイド」へ安全フォールバックされます。

## 差し替え3ステップ
1. `assets/affiliate-config.js` を開く
2. 該当枠の `url: ''` にASP発行URL（`https://...`）を入れ、`is_active: false` を `is_active: true` に書き換える
3. ターミナルで以下を実行して本番反映する

```bash
./deploy.sh "Update affiliate URLs"
```
