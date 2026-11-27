#!/usr/bin/env bash
# NFR3 evidence: times the search API. Usage: ./scripts/api-timing.sh https://your-site [requests=30]
# Target: search answers in under 500 ms. Prints average, 95th percentile and max for each endpoint.
BASE="${1:?Usage: api-timing.sh https://your-site [requests]}"; BASE="${BASE%/}"; N="${2:-30}"
time_endpoint() {
  local label="$1" url="$2"
  for _ in $(seq "$N"); do curl -s -o /dev/null -m 30 -w '%{time_total}\n' "$url"; done | sort -n | awk -v label="$label" '
    { t[NR]=$1*1000; s+=$1*1000 }
    END { p=int(NR*0.95); if (p<1) p=1;
          printf "%-34s avg %6.0f ms   p95 %6.0f ms   max %6.0f ms   %s\n", label, s/NR, t[p], t[NR], (t[p]<500 ? "OK (<500 ms)" : "SLOW") }'
}
echo "Timing $N requests per endpoint (includes network time from THIS computer)"
time_endpoint "search ?q=brake"               "$BASE/api/parts?q=brake"
time_endpoint "filter category+price+sort"    "$BASE/api/parts?category=Brakes&maxPrice=40000&sort=priceAsc"
time_endpoint "parts/meta"                    "$BASE/api/parts/meta"
time_endpoint "vehicles/makes"                "$BASE/api/vehicles/makes"
