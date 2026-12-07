#!/bin/bash
# Prints resume-src/resume.html to the resume PDF with headless Google Chrome.
# Usage: bash resume-src/build.sh [out.pdf]      (default: resume.pdf at the top of the repository)
# Needs: Google Chrome in /Applications and the Times New Roman fonts (part of macOS).
# RESUME_CHROME=/path/to/chrome overrides the Chrome program (used to test a failing print).
# The old PDF is replaced only when Chrome wrote a one-page PDF; on any failure it stays as it was.
set -eu

here=$(cd "$(dirname "$0")" && pwd)
out=${1:-"$(cd "$here/.." && pwd)/resume.pdf"}
chrome=${RESUME_CHROME:-"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"}
html="$here/resume.html"

[ -x "$chrome" ] || { echo "build.sh: Google Chrome not found at $chrome" >&2; exit 1; }
[ -f "$html" ] || { echo "build.sh: $html not found" >&2; exit 1; }

case "$out" in /*) ;; *) out="$PWD/$out" ;; esac

# A throwaway folder: the Chrome profile (so Chrome never touches your own profile), the new PDF and Chrome's messages.
work=$(mktemp -d "${TMPDIR:-/tmp}/resume-chrome.XXXXXX")
trap 'rm -rf "$work"' EXIT
tmp="$work/resume.pdf"

if ! "$chrome" --headless --disable-gpu --no-pdf-header-footer \
  --no-first-run --no-default-browser-check --disable-extensions \
  --user-data-dir="$work/profile" \
  --print-to-pdf="$tmp" \
  "file://$html" >"$work/chrome.log" 2>&1; then
  echo "build.sh: Chrome failed; $out is unchanged. Chrome's output:" >&2
  cat "$work/chrome.log" >&2
  exit 1
fi
if [ ! -s "$tmp" ]; then
  echo "build.sh: Chrome wrote no PDF; $out is unchanged. Chrome's output:" >&2
  cat "$work/chrome.log" >&2
  exit 1
fi

# Count the page objects ("/Type /Page", not "/Type /Pages"). Chrome writes them as plain text.
pages=$(LC_ALL=C grep -a -o -E '/Type ?/Page([^a-zA-Z]|$)' "$tmp" | wc -l | tr -d ' ')
if [ "$pages" != 1 ]; then
  echo "build.sh: the PDF has $pages pages, not 1; $out is unchanged." >&2
  echo "Make the text shorter, or make --gap (then --side) smaller in resume.html (see README.md)." >&2
  exit 1
fi

mv -f "$tmp" "$out"
echo "wrote $out"
