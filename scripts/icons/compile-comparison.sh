#!/bin/sh
set -eu

if [ "$#" -ne 1 ]; then
  printf '%s\n' 'Usage: sh scripts/icons/compile-comparison.sh REVIEW_DIR' >&2
  exit 2
fi

script_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
review_dir=$(CDPATH= cd -- "$1" && pwd)
app="$review_dir/Liquidify Icon Comparison.app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
cp "$review_dir/pairings.json" "$app/Contents/Resources/pairings.json"
cat >"$app/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "https://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleExecutable</key><string>LiquidifyIconComparison</string>
  <key>CFBundleIdentifier</key><string>dev.liquidify.local-icon-comparison</string>
  <key>CFBundleName</key><string>Liquidify Icon Comparison</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleVersion</key><string>1</string>
  <key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
swiftc "$script_dir/Comparison.swift" -o "$app/Contents/MacOS/LiquidifyIconComparison"
codesign --force --sign - "$app"
"$app/Contents/MacOS/LiquidifyIconComparison" "$review_dir/pairings.json" --verify
