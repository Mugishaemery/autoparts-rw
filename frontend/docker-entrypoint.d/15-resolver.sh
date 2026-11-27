#!/bin/sh
# Runs when the container starts, BEFORE nginx.
# 1) stops with a clear message if BACKEND_URL is missing
# 2) copies the container's own DNS server into nginx, so nginx can find "backend.railway.internal"
#    and looks the address up again every 10 seconds (the backend's private address can change after a redeploy).
set -e
if [ -z "$BACKEND_URL" ]; then
  echo "ERROR: BACKEND_URL is not set. Example: http://backend.railway.internal:5000" >&2
  exit 1
fi
NS=$(awk '/^nameserver/ {print $2; exit}' /etc/resolv.conf)
case "$NS" in *:*) NS="[$NS]" ;; esac   # IPv6 needs brackets
[ -z "$NS" ] && NS="1.1.1.1"
echo "resolver $NS valid=10s;" > /etc/nginx/resolver.conf
echo "nginx: using DNS server $NS, backend = $BACKEND_URL"
