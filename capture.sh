#!/usr/bin/env bash
# Capture a Product Hunt product page as a single self-contained HTML file.
#
# Usage:
#   ./capture.sh [url] [output.html]
#
# Requires a real (headed) Chromium: Product Hunt sits behind Cloudflare and
# a headless browser stalls on the Turnstile challenge.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
URL="${1:-https://www.producthunt.com/products/satosa}"
OUT="${2:-$HERE/dist/satosa-producthunt.html}"

mkdir -p "$(dirname "$OUT")"

npx --yes single-file-cli \
  --browser-headless=false \
  --browser-executable-path="${CHROMIUM:-/usr/bin/chromium}" \
  --browser-arg="--no-sandbox" \
  --browser-wait-until=networkIdle \
  --browser-load-max-time=90000 \
  --browser-capture-max-time=90000 \
  --browser-wait-delay=6000 \
  --browser-script="$HERE/expand.js" \
  --filename-conflict-action=overwrite \
  --insert-meta-noindex \
  --console-messages-file="$HERE/dist/console.json" \
  "$URL" "$OUT"

# expand.js leaves a dead "see less" / "Show less" toggle behind; drop it
sed -z -E -i 's#<button\b[^>]*>[[:space:]]*(see|show)[[:space:]]+less[[:space:]]*</button>##Ig' "$OUT"
grep -qiE '>(see|show) less<' "$OUT" && echo "warning: dead toggle still present" >&2

# publish a copy next to the script (dist/ is git-ignored, this one is committed)
PUBLISHED="$HERE/satosa-producthunt.html"
[ "$OUT" -ef "$PUBLISHED" ] || cp "$OUT" "$PUBLISHED"

echo "wrote $PUBLISHED"
