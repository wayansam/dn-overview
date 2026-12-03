#!/usr/bin/env bash
# Builds the app, serves the production build, and runs Lighthouse on it
# with the mobile and desktop presets. Prints the four category scores and
# Core Web Vitals, and leaves the full reports in the output folder.
#
# Usage: lighthouse.sh [output-dir]   (default: ui-review/raw)
set -euo pipefail

ROOT="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
OUT="${1:-$ROOT/ui-review/raw}"
PORT=4173
URL="http://localhost:$PORT/dn-overview/"

mkdir -p "$OUT"
cd "$ROOT"

# Lighthouse on the dev server measures unminified code, so use the real build.
npm run build >/dev/null
npx vite preview --port "$PORT" --strictPort >/dev/null 2>&1 &
PREVIEW_PID=$!
trap 'kill $PREVIEW_PID 2>/dev/null || true' EXIT

for _ in $(seq 1 30); do
  curl -sf "$URL" >/dev/null && break
  sleep 1
done

run() {
  local name=$1; shift
  npx -y lighthouse@12 "$URL" \
    --quiet \
    --chrome-flags="--headless=new --no-sandbox" \
    --only-categories=performance,accessibility,best-practices,seo \
    --output=json --output=html \
    --output-path="$OUT/$name" \
    "$@"
}

run mobile
run desktop --preset=desktop

node - "$OUT" <<'EOF'
const fs = require("fs");
const out = process.argv[2];
for (const name of ["mobile", "desktop"]) {
  const r = JSON.parse(fs.readFileSync(`${out}/${name}.report.json`, "utf8"));
  const score = (k) => Math.round(r.categories[k].score * 100);
  const audit = (k) => r.audits[k]?.displayValue ?? "n/a";
  console.log(`\n## ${name}`);
  console.log(`Performance ${score("performance")} | Accessibility ${score("accessibility")} | Best practices ${score("best-practices")} | SEO ${score("seo")}`);
  console.log(`LCP ${audit("largest-contentful-paint")} | CLS ${audit("cumulative-layout-shift")} | TBT ${audit("total-blocking-time")} (lab stand-in for INP)`);
  const failed = Object.values(r.audits).filter(
    (a) => a.score !== null && a.score < 0.9 && a.scoreDisplayMode !== "informative" && a.scoreDisplayMode !== "manual",
  );
  for (const a of failed) console.log(`- [${a.id}] ${a.title}${a.displayValue ? ` (${a.displayValue})` : ""}`);
}
console.log(`\nFull reports: ${out}/{mobile,desktop}.report.html`);
EOF
