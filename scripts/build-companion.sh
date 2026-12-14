#!/bin/sh
set -eu
mkdir -p companion/runner-windows-x64 companion/runner-macos-arm64
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags='-s -w' -o companion/runner-windows-x64/runner.exe companion/runner/main.go
GOOS=darwin GOARCH=arm64 CGO_ENABLED=0 go build -trimpath -ldflags='-s -w' -o companion/runner-macos-arm64/runner companion/runner/main.go
