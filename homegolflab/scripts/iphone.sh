#!/bin/bash
# Compila la app y la instala en un iPhone conectado a esta Mac (cuenta gratis de Apple, sin publicar).
# Uso: TEAM=<id de equipo> DEVICE=<id del iPhone> ./scripts/iphone.sh
#   DEVICE sale de:  xcrun devicectl list devices
#   TEAM aparece en Xcode al iniciar sesión con el Apple ID (Signing & Capabilities).
# La copia instalada deja de abrir a los 7 días; se repite este script.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${TEAM:?Falta TEAM}" "${DEVICE:?Falta DEVICE}"
npm ci
npm run build
npx cap sync ios
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug \
  -destination "id=$DEVICE" -derivedDataPath ios/DerivedData \
  -allowProvisioningUpdates DEVELOPMENT_TEAM="$TEAM" CODE_SIGN_STYLE=Automatic build
xcrun devicectl device install app --device "$DEVICE" ios/DerivedData/Build/Products/Debug-iphoneos/App.app
