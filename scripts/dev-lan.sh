#!/bin/sh
# Runs the dev server bound only to the Wi-Fi interface's address (macOS).
# Override the interface with LAN_INTERFACE, e.g. LAN_INTERFACE=en1.
set -eu
interface="${LAN_INTERFACE:-en0}"
address="$(ipconfig getifaddr "$interface" || true)"
if [ -z "$address" ]; then
    echo "No IP address on $interface; refusing to bind." >&2
    exit 1
fi
exec vite --host "$address"
