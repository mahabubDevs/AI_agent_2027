#!/bin/sh
# Run as root. Puts the reader's browser and the libraries it needs into /opt/aiagent only.
# Nothing is installed system-wide, so other projects on this server are not affected.
set -eu
as_app() { runuser -u aiagent -- env HOME=/var/lib/aiagent PLAYWRIGHT_BROWSERS_PATH=/opt/aiagent/browsers "$@"; }
libs=/opt/aiagent/browser-libs
install -d -o aiagent -g aiagent /opt/aiagent/browsers "$libs"
cd /opt/aiagent/app
as_app npm run install-browser -w apps/reader
browser=$(find /opt/aiagent/browsers -type f -name 'chrome-headless-shell' | sort | tail -1)
missing() { LD_LIBRARY_PATH="$libs/usr/lib/x86_64-linux-gnu" ldd "$browser" | grep 'not found' || true; }
if [ -n "$(missing)" ] || [ ! -d "$libs/usr/share/fonts" ]; then
  work=$(as_app mktemp -d /tmp/aiagent-libs.XXXXXX)
  cd "$work"
  as_app apt-get download libnspr4 libnss3 libatk1.0-0t64 libatk-bridge2.0-0t64 libatspi2.0-0t64 libcups2t64 libdbus-1-3 libxcomposite1 \
    libxdamage1 libxext6 libxfixes3 libxrandr2 libgbm1 libxkbcommon0 libasound2t64 libx11-6 libxcb1 libxau6 libxdmcp6 libxi6 libxrender1 \
    libdrm2 libwayland-server0 libavahi-common3 libavahi-client3 libexpat1 fonts-dejavu-core
  for package in ./*.deb; do as_app dpkg-deb -x "$package" "$libs"; done
  cd /
  rm -r "$work"
fi
[ -z "$(missing)" ] || { echo "Libraries are still missing:"; missing; exit 1; }
echo "Browser ready: $browser"
