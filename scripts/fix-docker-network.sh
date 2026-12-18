#!/usr/bin/env sh
# Runs before `npm run db:start`.
#
# Some Codespaces have two firewall rule sets: Docker's own, and an older
# "legacy" one whose FORWARD policy is DROP and which only allows the default
# docker0 network. Supabase runs on its own Docker network, so its containers
# can't reach each other and `supabase start` hangs at the Auth step.
#
# This allows traffic between containers on Docker's own networks (br-*) in the
# legacy rule set. Nothing is saved: a Codespace restart clears it, and this
# script adds it back. Elsewhere (macOS, Windows, other Linux) it does nothing.

command -v iptables-legacy >/dev/null 2>&1 || exit 0
sudo -n true 2>/dev/null || exit 0
sudo -n iptables-legacy -S FORWARD 2>/dev/null | grep -q -- "-P FORWARD DROP" || exit 0

RULE="FORWARD -i br-+ -o br-+ -j ACCEPT"
# shellcheck disable=SC2086
if ! sudo -n iptables-legacy -C $RULE 2>/dev/null; then
  # shellcheck disable=SC2086
  sudo -n iptables-legacy -I $RULE && echo "Allowed traffic between Docker networks (Codespace firewall fix)."
fi
exit 0
