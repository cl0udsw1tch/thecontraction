#!/usr/bin/env bash
# Starts and stops apps in Docker, all of them or by name. Run through npm: `npm start`, `npm stop`, `npm run status`.
set -euo pipefail
cd "$(dirname "$0")/.."

# In the order they start: babel uses the paper editor's API
APPS=(paper-editor babel journal tc)

usage() {
  cat <<'TEXT'
npm start [app...]             start every app, or only these (and what they need), from the code in this folder:
                               edits show up by themselves. After `npm install` or a new migration, run it with --restart
npm start -- --restart [app...] the same, restarting these apps if they are running
npm start -- --built [app...]  run the built images instead, as they would be deployed
npm start -- --build [app...]  the same, after building the images of these apps from the current code
npm stop [app...]              stop every app, or only these. Nothing stored is deleted
npm run status                 which apps answer, and where

Apps: paper-editor, babel, journal (always from built images), tc (the landing page)
TEXT
}

fail() {
  echo "$1" >&2
  exit 1
}

compose() {
  local app=$1 files
  shift
  # Journal's compose file is the one in the root
  if [[ $app == journal ]]; then
    docker compose "$@"
    return
  fi
  files=(-f "apps/$app/docker-compose.yml")
  $built || files+=(-f "apps/$app/docker-compose.dev.yml")
  docker compose "${files[@]}" "$@"
}

address() {
  case $1 in
    tc) echo "http://localhost:5000" ;;
    babel) echo "http://localhost:5100" ;;
    paper-editor) echo "http://localhost:5110/health" ;;
    quant) echo "http://localhost:5130" ;;
    journal)
      local port
      port=$(sed -n 's/^JOURNAL_WEB_PORT=//p' .env 2>/dev/null | tr -d "\"'\r")
      echo "http://localhost:${port:-4000}"
      ;;
  esac
}

check_name() {
  [[ $1 != quant ]] || fail "quant has no Docker setup yet. To run it, see apps/quant/README.md."
  [[ " ${APPS[*]} " == *" $1 "* ]] || fail "There is no app called \"$1\". The apps are: ${APPS[*]}"
}

status() {
  local app code
  for app in "${APPS[@]}" quant; do
    code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$(address "$app")" || true)
    case $code in
      000) code="not running" ;;
      2* | 3*) code="up" ;;
      *) code="running, but answers with error $code" ;;
    esac
    printf '%-14s %-32s %s\n' "$app" "$(address "$app")" "$code"
  done
}

command=${1:-}
shift || true
build=false
built=false
restart=false
# Containers write to this folder (generated code, .next) as you
DEV_USER="$(id -u):$(id -g)"
export DEV_USER
names=()
for argument in "$@"; do
  case $argument in
    --build) build=true built=true ;;
    --built) built=true ;;
    --restart) restart=true ;;
    -h | --help) usage && exit ;;
    *) check_name "$argument" && names+=("$argument") ;;
  esac
done
[[ ${#names[@]} -gt 0 ]] || names=("${APPS[@]}")

case $command in
  start)
    named=" ${names[*]} "
    [[ " ${names[*]} " != *" babel "* ]] || names+=(paper-editor)
    [[ " ${names[*]} " != *" journal "* || -f .env ]] || fail "journal needs a .env file in the root: copy .env.example and fill it in."
    $built || [[ -d node_modules ]] || fail "Run npm install first."
    for app in "${APPS[@]}"; do
      [[ " ${names[*]} " == *" $app "* ]] || continue
      echo "Starting $app"
      if $restart && [[ $named == *" $app "* ]]; then compose "$app" stop; fi
      # Its images are files in here. Made now, or Docker would make it as root
      if [[ $app == paper-editor ]]; then mkdir -p apps/paper-editor/data/images; fi
      # Only what was asked for is rebuilt, not what it needs
      if $build && [[ $named == *" $app "* ]]; then compose "$app" build; fi
      compose "$app" up -d --wait
    done
    echo
    status
    ;;
  stop)
    for ((index = ${#APPS[@]} - 1; index >= 0; index--)); do
      app=${APPS[index]}
      [[ " ${names[*]} " == *" $app "* ]] || continue
      echo "Stopping $app"
      compose "$app" stop
    done
    ;;
  status) status ;;
  *) usage ;;
esac
