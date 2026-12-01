#!/usr/bin/env bash
# Activates a release on the server. Run by CI over SSH:
#   DEPLOY_PATH=/var/www/pdv [PHP_FPM_SERVICE=php8.5-fpm] [ARTISAN_AS=www-data] \
#     bash remote-deploy.sh <tarball> <sha>
#
# ARTISAN_AS: run artisan as this user (via sudo -n) so caches/logs/SQLite are
# owned by the PHP-FPM user instead of the SSH user.
#
# Layout:
#   $DEPLOY_PATH/releases/<timestamp>-<sha>   unpacked releases (last $KEEP_RELEASES kept)
#   $DEPLOY_PATH/shared/.env                  production env (create it once by hand)
#   $DEPLOY_PATH/shared/storage               persistent storage
#   $DEPLOY_PATH/shared/database/database.sqlite
#   $DEPLOY_PATH/shared/backups               SQLite backup taken before each migrate
#   $DEPLOY_PATH/current -> releases/...      Nginx root: $DEPLOY_PATH/current/public
set -euo pipefail
# Group-writable files: the SSH user and PHP-FPM share the www-data group (setgid dirs).
umask 002

TARBALL="${1:?tarball path required}"
SHA="${2:?commit sha required}"
: "${DEPLOY_PATH:?DEPLOY_PATH required}"
KEEP_RELEASES="${KEEP_RELEASES:-5}"
KEEP_BACKUPS="${KEEP_BACKUPS:-10}"

SHARED="$DEPLOY_PATH/shared"
RELEASE="$DEPLOY_PATH/releases/$(date +%Y%m%d%H%M%S)-${SHA:0:7}"
DB="$SHARED/database/database.sqlite"

log() { printf '\033[1;34m==>\033[0m %s\n' "$*"; }

artisan() {
    if [ -n "${ARTISAN_AS:-}" ]; then
        sudo -n -u "$ARTISAN_AS" php artisan "$@"
    else
        php artisan "$@"
    fi
}

if [ ! -f "$SHARED/.env" ]; then
    echo "ERRO: $SHARED/.env não existe. Crie-o a partir de .env.example antes do primeiro deploy." >&2
    exit 1
fi

log "Preparando diretórios compartilhados"
mkdir -p "$DEPLOY_PATH/releases" "$SHARED/database" "$SHARED/backups" \
    "$SHARED/storage/app/public" "$SHARED/storage/logs" \
    "$SHARED/storage/framework/cache/data" "$SHARED/storage/framework/sessions" \
    "$SHARED/storage/framework/views"
[ -f "$DB" ] || touch "$DB"
chmod g+w "$DB" "$SHARED/database"

log "Extraindo release em $RELEASE"
mkdir -p "$RELEASE"
tar -xzf "$TARBALL" -C "$RELEASE"
rm -f "$TARBALL"

log "Ligando arquivos compartilhados"
ln -sfn "$SHARED/.env" "$RELEASE/.env"
rm -rf "$RELEASE/storage"
ln -sfn "$SHARED/storage" "$RELEASE/storage"
ln -sfn "$DB" "$RELEASE/database/database.sqlite"
mkdir -p "$RELEASE/bootstrap/cache"
chmod -R g+w "$RELEASE/bootstrap/cache"

if [ -s "$DB" ]; then
    BACKUP="$SHARED/backups/database-$(date +%Y%m%d%H%M%S).sqlite"
    log "Backup do banco em $BACKUP"
    if command -v sqlite3 >/dev/null 2>&1; then
        sqlite3 "$DB" ".backup '$BACKUP'"
    else
        cp "$DB" "$BACKUP"
    fi
    ls -1t "$SHARED/backups"/database-*.sqlite 2>/dev/null | tail -n +"$((KEEP_BACKUPS + 1))" | xargs -r rm -f
fi

cd "$RELEASE"

log "Migrando banco"
artisan migrate --force

log "Otimizando"
artisan optimize
# Created by the SSH user: public/ is not writable by ARTISAN_AS.
ln -sfn "$SHARED/storage/app/public" "$RELEASE/public/storage"

log "Ativando release"
ln -sfn "$RELEASE" "$DEPLOY_PATH/current.tmp"
mv -Tf "$DEPLOY_PATH/current.tmp" "$DEPLOY_PATH/current"

if [ -n "${PHP_FPM_SERVICE:-}" ]; then
    log "Recarregando $PHP_FPM_SERVICE"
    sudo -n systemctl reload "$PHP_FPM_SERVICE"
fi

artisan queue:restart >/dev/null 2>&1 || true

log "Removendo releases antigas (mantendo $KEEP_RELEASES)"
ls -1dt "$DEPLOY_PATH"/releases/*/ | tail -n +"$((KEEP_RELEASES + 1))" | xargs -r rm -rf

log "Deploy de ${SHA:0:7} concluído"
