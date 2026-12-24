#!/bin/sh
# Run as root on the server: fetches the latest code, builds it and restarts only this app.
set -eu
as_app() { runuser -u aiagent -- env HOME=/var/lib/aiagent "$@"; }
cd /opt/aiagent/app
as_app git pull --ff-only
as_app npm ci --no-audit --no-fund
as_app npm run build
systemctl restart aiagent-api
for _ in $(seq 1 30); do
  curl -sf http://127.0.0.1:4100/api/health && { echo; echo "Updated"; exit 0; }
  sleep 1
done
echo "The API did not start. See: journalctl -u aiagent-api -n 50" >&2
exit 1
