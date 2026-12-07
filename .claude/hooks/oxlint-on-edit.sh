#!/usr/bin/env bash
# PostToolUse hook: lint the file Claude just edited with oxlint.
# Exit 2 sends oxlint's output back to Claude so it fixes the errors.
set -uo pipefail

input=$(cat)
file=$(printf '%s' "$input" | node -e '
let s = "";
process.stdin.on("data", (c) => (s += c));
process.stdin.on("end", () => {
  const j = JSON.parse(s);
  process.stdout.write((j.tool_input && j.tool_input.file_path) || "");
});
') || { echo "oxlint-on-edit: could not parse hook input" >&2; exit 2; }

case "$file" in
  *.js|*.mjs|*.cjs|*.ts|*.mts|*.cts|*.jsx|*.tsx) ;;
  *) exit 0 ;;
esac

cd "$CLAUDE_PROJECT_DIR" || { echo "oxlint-on-edit: cannot cd to \$CLAUDE_PROJECT_DIR" >&2; exit 2; }

# Files under ignorePatterns (oneoffs/, public/, ...) are not linted on purpose.
if ! out=$(npx --no-install oxlint --no-error-on-unmatched-pattern "$file" 2>&1); then
  printf '%s\n' "$out" >&2
  exit 2
fi
exit 0
