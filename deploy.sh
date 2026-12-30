#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

# 公開前 機密・個人情報自動ブロック（API 0円）
GUARD_SCRIPT="$(cd .. && pwd)/_shared_infra/secret_privacy_guard.py"
if [ ! -f "$GUARD_SCRIPT" ]; then
  echo "ERROR: secret_privacy_guard.py not found" >&2
  exit 1
fi
python3 "$GUARD_SCRIPT" --mode publish-web --path "$(pwd)"

COMMIT_MSG="${1:-Update taishoku simulator}"

# 計算単体テストを実行（nodeがある場合）
if command -v node >/dev/null 2>&1; then
  node tests/test_calculator.js
fi

if [ -z "$(git status --porcelain)" ]; then
  echo "変更はありません。"
  exit 0
fi

git add -A
git commit -m "$COMMIT_MSG"
git push -u origin main

echo "OK: 本番反映コマンドを送信しました（数分以内にGitHub Pagesへ反映されます）"
