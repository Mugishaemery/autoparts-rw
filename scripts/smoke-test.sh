#!/usr/bin/env bash
# Deployment smoke test. Usage:  ./scripts/smoke-test.sh https://your-app.up.railway.app
# Checks the website, the backend health, the AI service health (through the website) and a few public APIs.
BASE="${1:?Usage: smoke-test.sh https://your-site}"
BASE="${BASE%/}"
fail=0
check() { # name, expected text, url [curl options]
  local name="$1" expect="$2" url="$3"; shift 3
  local out; out=$(curl -sS -m 30 -w '\n%{http_code}' "$@" "$url" 2>&1)
  local code="${out##*$'\n'}" body="${out%$'\n'*}"
  if [[ "$code" == "200" && "$body" == *"$expect"* ]]; then echo "PASS  $name"; else echo "FAIL  $name  (HTTP $code, expected to contain: $expect)"; fail=$((fail+1)); fi
}
check "Website (index.html)"            'id="root"'        "$BASE/"
check "Backend health  /api/health"     '"status":"ok"'    "$BASE/api/health"
check "AI health       /ai/health"      '"status":"ok"'    "$BASE/ai/health"
check "AI via backend  /api/ai/health"  '"success":true'   "$BASE/api/ai/health"
check "Categories      /api/parts/meta" '"categories":[{'  "$BASE/api/parts/meta"
check "Parts list      /api/parts"      '"items":[{'       "$BASE/api/parts?limit=1"
check "Vehicles        /api/vehicles"   '"makes":['        "$BASE/api/vehicles/makes"

code=$(curl -s -o /dev/null -m 30 -w '%{http_code}' "$BASE/api/orders/mine")
if [[ "$code" == "401" ]]; then echo "PASS  Private API refuses guests (401)"; else echo "FAIL  Private API answered $code instead of 401"; fail=$((fail+1)); fi

if curl -sSI -m 30 "$BASE/" | grep -qi 'content-security-policy'; then echo "PASS  Security headers present"; else echo "FAIL  Content-Security-Policy header missing"; fail=$((fail+1)); fi

echo; [[ $fail -eq 0 ]] && echo "All checks passed." || echo "$fail check(s) failed. Open the Railway logs of the failing service."
exit $fail
