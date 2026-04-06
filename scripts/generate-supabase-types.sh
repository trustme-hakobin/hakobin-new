#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
OUTPUT_FILE="$ROOT_DIR/apps/backend/src/integrations/generated/supabase.types.ts"
MODE="${1:-local}"

if ! command -v supabase >/dev/null 2>&1; then
  echo "Supabase CLI is not installed. Install it first, then rerun this script." >&2
  exit 1
fi

case "$MODE" in
  local)
    supabase gen types typescript --local --schema public > "$OUTPUT_FILE"
    ;;
  project)
    if [ -z "${SUPABASE_PROJECT_ID:-}" ]; then
      echo "Set SUPABASE_PROJECT_ID to use project mode." >&2
      exit 1
    fi
    supabase gen types typescript --project-id "$SUPABASE_PROJECT_ID" --schema public > "$OUTPUT_FILE"
    ;;
  *)
    echo "Usage: bash scripts/generate-supabase-types.sh [local|project]" >&2
    exit 1
    ;;
esac

echo "Generated $OUTPUT_FILE"
