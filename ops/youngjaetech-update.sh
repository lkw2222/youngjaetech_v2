#!/bin/bash
# Install once as root. The service only updates the static deploy checkout.
set -euo pipefail
umask 022
export GIT_TERMINAL_PROMPT=0

repo=/var/www/youngjaetech-deploy
site=/var/www/youngjaetech
remote=https://github.com/lkw2222/youngjaetech_v2.git
program=/usr/local/sbin/youngjaetech-update
units=/etc/systemd/system
name=youngjaetech-update

fail() {
    echo "youngjaetech-update: $*" >&2
    exit 1
}

check_paths() {
    [[ -d "$repo/.git" && ! -L "$repo/.git" && -d "$repo/public" &&
       -L "$site" && "$(readlink -f "$site")" == "$repo/public" ]] ||
        fail "Expected $site -> $repo/public and a separate Git checkout at $repo"
}

update() {
    check_paths
    cd "$repo"
    exec 9>.git/youngjaetech-update.lock
    flock -n 9 || fail "Another update is running"
    git_site() { git -c core.hooksPath=/dev/null -c merge.autoStash=false "$@"; }

    [[ "$(git_site symbolic-ref --short HEAD)" == deploy ]] || fail "Expected branch deploy"
    origin=$(git_site remote get-url origin)
    [[ "${origin%.git}" == "${remote%.git}" ]] || fail "Unexpected origin URL"
    status=$(git_site status --porcelain --untracked-files=normal)
    [[ -z "$status" ]] || fail "Local changes found. Check git -C $repo status"

    git_site fetch --quiet --no-tags origin refs/heads/deploy
    current=$(git_site rev-parse HEAD)
    next=$(git_site rev-parse --verify 'FETCH_HEAD^{commit}')
    if [[ "$current" == "$next" ]]; then
        return 0
    fi
    git_site merge-base --is-ancestor "$current" "$next" || fail "Not a fast-forward"
    [[ "$(git_site ls-tree --name-only "$next")" == public ]] || fail "Unexpected release layout"
    git_site ls-tree -r "$next" | awk '$1 != "100644" && $1 != "100755" {bad=1} END {exit bad}' ||
        fail "Release contains a link or submodule"
    for file in index.html products/index.html app.js style.css; do
        [[ "$(git_site cat-file -s "$next:public/$file")" -gt 0 ]] ||
            fail "Missing or empty public/$file"
    done
    git_site merge --quiet --ff-only "$next"
    echo "Published $current -> $next"
}

install_timer() {
    [[ $EUID == 0 ]] || fail "Run install as root"
    check_paths
    for tool in git flock systemctl awk; do
        command -v "$tool" >/dev/null || fail "Missing $tool"
    done
    owner=$(stat -c %u "$repo/.git")
    install -D -m 0755 "$0" "$program"
    cat > "$units/$name.service" <<EOF
[Unit]
Description=Update Youngjae Tech static site from GitHub
Wants=network-online.target
After=network-online.target

[Service]
Type=oneshot
User=$owner
Environment=HOME=/nonexistent
ExecStart=$program run
TimeoutStartSec=5min
NoNewPrivileges=yes
ProtectSystem=strict
ReadWritePaths=$repo
ProtectHome=yes
PrivateTmp=yes
PrivateDevices=yes
CapabilityBoundingSet=
EOF
    cat > "$units/$name.timer" <<EOF
[Unit]
Description=Check Youngjae Tech releases every 30 seconds

[Timer]
OnActiveSec=30s
OnUnitInactiveSec=30s
AccuracySec=1s

[Install]
WantedBy=timers.target
EOF
    systemctl daemon-reload
    systemctl start "$name.service"
    systemctl enable --now "$name.timer"
    systemctl list-timers --all "$name.timer"
}

case "${1:-}" in
    install) install_timer ;;
    run) update ;;
    *) fail "Usage: $0 install | run" ;;
esac
