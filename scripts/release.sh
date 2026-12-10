#!/usr/bin/env bash
# Usage: scripts/release.sh 1.2.3 "What changed" "Another change"
set -euo pipefail
NAME="Aurum"
REPO="thekirankumarv/aurum"
VERSION="${1:?version, e.g. 1.2.3}"; shift
[[ $# -gt 0 ]] || set -- "Bug fixes and improvements."
cd "$(dirname "$0")/.."

CURRENT="$(node -p 'require("./app.json").expo.version')"
[[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "Version must look like 1.2.3"; exit 1; }
[[ "$VERSION" != "$CURRENT" && "$(printf '%s\n' "$CURRENT" "$VERSION" | sort -V | tail -1)" == "$VERSION" ]] \
  || { echo "Version must be higher than $CURRENT"; exit 1; }
[[ -z "$(git status --porcelain)" ]] || { echo "Commit or stash your changes first"; exit 1; }
gh release view "v$VERSION" -R "$REPO" >/dev/null 2>&1 && { echo "v$VERSION already released"; exit 1; }

perl -pi -e 's/"version": ".*?"/"version": "'"$VERSION"'"/; s/"versionCode": (\d+)/"\"versionCode\": ".($1+1)/e' app.json
npm version "$VERSION" --no-git-tag-version --allow-same-version >/dev/null

npm test
npm run typecheck
npm run apk

OUT="$(mktemp -d)"
APK="$NAME-v$VERSION.apk"
cp "$NAME.apk" "$OUT/$APK"

git add app.json package.json package-lock.json
git commit -m "Release v$VERSION"
git tag "v$VERSION"
git push
git push origin "v$VERSION"

gh release create "v$VERSION" "$OUT/$APK" -R "$REPO" --title "$NAME v$VERSION" --notes "## What's new
$(printf -- '- %s\n' "$@")

## Install
Download \`$APK\` below on your Android phone and open it. Allow **Install unknown apps** if Android asks. Already on an older version? $NAME shows an update popup."

echo "Released v$VERSION → https://github.com/$REPO/releases/tag/v$VERSION"
