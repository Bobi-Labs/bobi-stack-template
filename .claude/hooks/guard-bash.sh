#!/usr/bin/env bash
# Bobi Stack security baseline: PreToolUse guard for Bash. Exit 2 blocks the call and shows the reason.
# Pure bash + grep + git: no python, no node, no jq. Matches against the raw hook input.
input=$(cat)
block() { echo "Blocked by the security baseline: $1" >&2; exit 2; }
has() { printf '%s' "$input" | grep -Eiq -- "$1"; }

# Hook input we cannot read at all: fail closed.
[ -z "$input" ] && block "empty hook input (fails closed)"

# 1. Secret files read through the shell, and environment dumps
# .env.example, .env.sample and .env.template hold placeholders only: take them out of the text before this check.
input_noenvex=$(printf '%s' "$input" | sed -E 's/\.env\.(example|sample|template)//g')
hasx() { printf '%s' "$input_noenvex" | grep -Eiq -- "$1"; }
hasx '(cat|type|Get-Content|gc|less|more|head|tail|bat|sed|awk|grep|rg|Select-String)[^|;&]*(\.env([^a-z]|$)|\.pem|\.key|id_rsa|id_ed25519|\.npmrc|\.aws[\\/]|\.ssh[\\/])' && block "reading a secret file through the shell"
has '(printenv|Get-ChildItem[[:space:]]+env:|dir[[:space:]]+env:)' && block "dumping the environment can print credentials"

# 2. Force push, remote branch delete
has 'git[^|;&]*push[^|;&]*(--force|-f([[:space:]]|\\?"|$)|--delete|[[:space:]]:[a-z])' && block "force push or remote branch delete"

# 3. Push to a remote not on the allow list (.claude/hooks/remotes.allow, one URL prefix per line)
if has 'git[^|;&]*push'; then
  cmd=$(printf '%s' "$input" | sed -E 's/.*"command"[[:space:]]*:[[:space:]]*"//; s/"[[:space:]]*[,}].*//')
  remote=$(printf '%s' "$cmd" | sed -E 's/.*git[^|;&]*push//' | tr ' ' '\n' | grep -v '^-' | grep -v '^$' | head -1)
  [ -z "$remote" ] && remote=origin
  # Judge the remote of the repository the push really runs in: git -C <dir>, else a cd <dir> before the push, else here.
  gdir=$(printf '%s' "$cmd" | sed -nE 's/.*git[[:space:]]+-C[[:space:]]+"?([^" ]+)"?[[:space:]]+.*push.*/\1/p' | head -1)
  [ -z "$gdir" ] && gdir=$(printf '%s' "$cmd" | sed -nE 's/.*cd[[:space:]]+"?([^" ;&|]+)"?[[:space:]]*(&&|;).*push.*/\1/p' | head -1)
  [ -z "$gdir" ] && gdir=.
  case "$remote" in
    http*|git@*|ssh:*) url="$remote" ;;
    *) url=$(git -C "$gdir" remote get-url "$remote" 2>/dev/null) || block "push to unknown remote '$remote'" ;;
  esac
  norm() { printf '%s' "$1" | sed -E 's#^git@([^:]+):#https://\1/#; s#\.git$##; s#//[^@/]*@#//#' | tr 'A-Z' 'a-z'; }
  allow="${CLAUDE_PROJECT_DIR:-.}/.claude/hooks/remotes.allow"
  ok=1
  if [ -f "$allow" ]; then
    while IFS= read -r a; do
      a=$(printf '%s' "$a" | tr -d '\r'); case "$a" in ''|\#*) continue ;; esac
      case "$(norm "$url")" in "$(norm "$a")"*) ok=0 ;; esac
    done < "$allow"
  fi
  [ $ok -ne 0 ] && block "push to a remote not on .claude/hooks/remotes.allow ($(norm "$url"))"
fi

# 4. Destructive deletes of a root, home, drive or the whole tree
has '(rm|rmdir)[^|;&]*[[:space:]]-[a-z]*r[a-z]*[[:space:]]+(/|~|\$HOME|\*|\.|[a-z]:[\\/]?)([[:space:]]|\\?"|$)' && block "delete of a root, home, drive or the whole tree"
has 'Remove-Item[^|;&]*-Recurse[^|;&]*[[:space:]](/|~|\$HOME|\*|\.|[a-z]:[\\/]?)([[:space:]]|\\?"|$)' && block "delete of a root, home, drive or the whole tree"
has '(format[[:space:]]+[a-z]:|diskpart|cipher[[:space:]]+/w|mkfs)' && block "disk-level destructive command"

# 5. Remote script piped into a shell
has '(curl|wget|iwr|irm|Invoke-WebRequest)[^|;&]*\|[[:space:]]*(sh|bash|zsh|iex|Invoke-Expression|powershell|pwsh)' && block "remote script piped into a shell"

# 6. Repo made public, or the guard's own files changed from the shell
has 'gh[^|;&]*repo[^|;&]*(--visibility[[:space:]]+public|--public)' && block "making a repo public needs the owner, after a secrets sweep"
has '(rm|del|mv|move|cp|copy|Set-Content|Out-File|tee|sed[[:space:]]+-i|>)[^|;&]*\.claude[\\/]+(hooks|settings)' && block "the guard's files are read-only to every session"
exit 0
