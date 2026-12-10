#!/bin/sh
set -eu

HOST="${DAIANA_HOST:-${VITE_DAIANA_HOST:-}}"

if [ -n "$HOST" ]; then
    ESCAPED_HOST=$(printf '%s' "$HOST" | sed 's/\\/\\\\/g; s/"/\\"/g')
    printf 'window.__ENV__ = { DAIANA_HOST: "%s" };\n' "$ESCAPED_HOST" > /usr/share/nginx/html/env-config.js
else
    printf 'window.__ENV__ = {};\n' > /usr/share/nginx/html/env-config.js
fi
