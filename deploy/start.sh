#!/usr/bin/env bash
# Runs on every boot: keeps secrets on the server, derives the HTTPS host from the public IP
# and obtains its Let's Encrypt certificate when missing.
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -f .env ]; then
  umask 077
  printf 'DB_PASSWORD=%s\nJWT_SECRET=%s\n' "$(openssl rand -hex 24)" "$(openssl rand -base64 48 | tr -d '\n')" > .env
fi

ip="$(curl -fsS https://checkip.amazonaws.com | tr -d '[:space:]')"
domain="api.${ip//./-}.sslip.io"
grep -v '^API_DOMAIN=' .env > .env.tmp || true
echo "API_DOMAIN=${domain}" >> .env.tmp
mv .env.tmp .env && chmod 600 .env

# First certificate for this host: certbot answers the HTTP challenge itself on port 80.
if ! docker compose run --rm --no-deps --entrypoint test certbot -f "/etc/letsencrypt/live/${domain}/fullchain.pem"; then
  docker compose stop nginx 2>/dev/null || true
  docker compose run --rm --no-deps -p 80:80 --entrypoint certbot certbot certonly --standalone \
    -d "${domain}" --non-interactive --agree-tos --register-unsafely-without-email
fi

docker compose up -d --build --remove-orphans
echo "API em https://${domain}"
