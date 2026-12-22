#!/bin/bash
# Baut Radroute.app und Radroute.dmg (nur auf einem Mac)
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf mac/build && mkdir -p mac/build/dmg mac/build/icon.iconset
A=mac/build/dmg/Radroute.app/Contents
mkdir -p "$A/MacOS" "$A/Resources"
for arch in arm64 x86_64; do
  swiftc -O -target $arch-apple-macos12.0 mac/main.swift -o mac/build/Radroute-$arch
done
lipo -create mac/build/Radroute-arm64 mac/build/Radroute-x86_64 -output "$A/MacOS/Radroute"
cp mac/Info.plist "$A/"
for s in 16 32 128 256 512; do
  sips -z $s $s mac/icon-1024.png --out mac/build/icon.iconset/icon_${s}x${s}.png >/dev/null
  sips -z $((s*2)) $((s*2)) mac/icon-1024.png --out mac/build/icon.iconset/icon_${s}x${s}@2x.png >/dev/null
done
iconutil -c icns mac/build/icon.iconset -o "$A/Resources/Radroute.icns"
python3 mac/offline.py "$A/Resources/radroute.html"
codesign --force --sign - --identifier io.github.moschlag.radroute mac/build/dmg/Radroute.app
codesign --verify --strict --verbose=2 mac/build/dmg/Radroute.app
ln -s /Applications mac/build/dmg/Applications
cp "mac/Zuerst lesen.txt" mac/build/dmg/
hdiutil create -volname Radroute -srcfolder mac/build/dmg -format UDZO -ov mac/build/Radroute.dmg
