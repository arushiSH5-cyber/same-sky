#!/bin/bash
# Open one Same Sky screen full screen in Chrome with background music on from the start (no tap needed).
# Usage: ./screen.sh kiosk | wall | river | table   [base-url]
# Uses its own Chrome profile per screen, so it works even if Chrome is already open.
BASE="${2:-https://same-sky-relay.pages.dev/}"
case "$1" in
  kiosk) Q="" ;; wall) Q="?type=view" ;; river) Q="?type=river" ;; table) Q="?type=table" ;;
  *) echo "usage: ./screen.sh kiosk|wall|river|table [base-url]"; exit 1 ;;
esac
open -na "Google Chrome" --args --user-data-dir="/tmp/samesky-$1" --autoplay-policy=no-user-gesture-required \
  --kiosk --no-first-run --disable-features=Translate "${BASE}${Q}"
