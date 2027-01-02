#!/bin/sh
# Reads the changed file paths from stdin and prints "all" when a file that configures the test
# runner or the dependencies changed (vitest or vite config, package.json, package-lock.json,
# tsconfig*.json), so CI must run the whole suite. Otherwise prints "affected", so CI runs only the
# tests affected by the change.
mode=affected
while IFS= read -r file; do
  case "${file##*/}" in
    vitest.config.* | vitest.workspace.* | vite.config.* | package.json | package-lock.json | tsconfig*.json)
      mode=all
      ;;
  esac
done
echo "$mode"
