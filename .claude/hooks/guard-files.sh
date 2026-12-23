#!/usr/bin/env bash
# Bobi Stack security baseline: PreToolUse guard for Read, Edit, Write. Exit 2 blocks the call.
input=$(cat)
block() { echo "Blocked by the security baseline: $1" >&2; exit 2; }
[ -z "$input" ] && block "empty hook input (fails closed)"
path=$(printf '%s' "$input" | sed -E 's/.*"file_path"[[:space:]]*:[[:space:]]*"//; s/"[[:space:]]*[,}].*//' | sed 's#\\\\#/#g')
printf '%s' "$input" | grep -q '"file_path"' || exit 0
tool_is_write=""
case "$input" in *'"tool_name":"Edit"'*|*'"tool_name":"Write"'*|*'"tool_name": "Edit"'*|*'"tool_name": "Write"'*) tool_is_write=1 ;; esac
# .env.example, .env.sample and .env.template hold placeholders only and may be read and edited.
case "$path" in *.env.example|*.env.sample|*.env.template) exit 0 ;; esac
printf '%s' "$path" | grep -Eiq '(^|/)(\.env(\..*)?|.*\.(pem|key|p12|pfx)|id_(rsa|ed25519).*|\.npmrc|credentials.*)$|/\.(ssh|aws)/|/secrets/' && block "secret-file path. Ask the owner to handle it."
case "$input" in *'"tool_name":"Edit"'*|*'"tool_name":"Write"'*|*'"tool_name": "Edit"'*|*'"tool_name": "Write"'*)
  printf '%s' "$path" | grep -Eiq '(^|/)\.claude/(settings(\.local)?\.json|hooks/.*)$' && block "the guard's files are read-only to every session"
  printf '%s' "$path" | grep -Eiq '(^|/)(pnpm-lock\.yaml|package-lock\.json|yarn\.lock)$' && block "lockfiles are generated: change package.json and run the install" ;;
esac
exit 0
