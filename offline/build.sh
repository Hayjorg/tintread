#!/bin/sh
# Builds the downloadable game: one program per system with the whole game inside.
# Needs Go. On a Mac it also joins the Intel and Apple Silicon builds into one file.
set -eu
cd "$(dirname "$0")"
find site -mindepth 1 ! -name .gitkeep -delete
cp ../*.html ../*.js ../version.json ../manifest.webmanifest site/
cp -R ../vendor ../fonts ../icons site/
rm -rf dist && mkdir -p dist
V=$(sed 's/[^0-9]//g' ../version.json)
go_build() { CGO_ENABLED=0 GOOS=$1 GOARCH=$2 go build -trimpath -ldflags "-s -w -X main.build=$V" -o "$3" .; }
go_build windows amd64 "dist/win/Tin Tread.exe"
go_build darwin arm64 dist/mac-arm64
go_build darwin amd64 dist/mac-amd64
mkdir -p dist/mac
if command -v lipo >/dev/null; then
  lipo -create -output "dist/mac/Tin Tread" dist/mac-arm64 dist/mac-amd64
  codesign --force -s - "dist/mac/Tin Tread"
else
  cp dist/mac-arm64 "dist/mac/Tin Tread" # no lipo here: Apple Silicon only
fi
chmod +x "dist/mac/Tin Tread"
cp READ-ME-MAC.txt "dist/mac/Read me first.txt"
cp READ-ME-WINDOWS.txt "dist/win/Read me first.txt"
(cd dist/mac && zip -q -X ../tin-tread-mac.zip "Tin Tread" "Read me first.txt")
(cd dist/win && zip -q -X ../tin-tread-windows.zip "Tin Tread.exe" "Read me first.txt")
ls -l dist/*.zip
