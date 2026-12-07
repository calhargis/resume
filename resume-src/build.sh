#!/bin/bash
# Prints resume-src/resume.html to the resume PDF with headless Google Chrome.
# Usage: bash resume-src/build.sh [out.pdf]      (default: resume.pdf at the top of the repository)
# Needs: Google Chrome in /Applications and the Times New Roman fonts (part of macOS).
set -eu

here=$(cd "$(dirname "$0")" && pwd)
out=${1:-"$(cd "$here/.." && pwd)/resume.pdf"}
chrome="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

[ -x "$chrome" ] || { echo "build.sh: Google Chrome not found at $chrome" >&2; exit 1; }

# A throwaway profile, so Chrome never touches your own profile.
profile=$(mktemp -d "${TMPDIR:-/tmp}/resume-chrome.XXXXXX")
trap 'rm -rf "$profile"' EXIT

case "$out" in /*) ;; *) out="$PWD/$out" ;; esac
rm -f "$out"

"$chrome" --headless --disable-gpu --no-pdf-header-footer \
  --no-first-run --no-default-browser-check --disable-extensions \
  --user-data-dir="$profile" \
  --print-to-pdf="$out" \
  "file://$here/resume.html" 2>/dev/null

[ -s "$out" ] || { echo "build.sh: Chrome wrote no PDF" >&2; exit 1; }
echo "wrote $out"
