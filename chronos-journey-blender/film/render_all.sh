#!/bin/sh
# Render everything this folder makes: the homepage film (desktop frames
# first, then the phone ones) and the Programs page's four exhibits.
# Frames that already exist are skipped, so an interrupted run can be resumed.
#   BLENDER=/path/to/blender sh chronos-journey-blender/film/render_all.sh
set -eu
here=$(cd "$(dirname "$0")" && pwd)
repo=$(cd "$here/../.." && pwd)
blender=${BLENDER:-blender}
export BLENDER_USER_RESOURCES="$repo/.cache/film/blender-user"
run() {
  "$blender" -b --python "$here/render.py" -- --shot "$1" --aspect "$2" 2>&1 | grep -E "^\[film\]|Error|Traceback" || true
}
for aspect in wide tall; do
  for shot in departure consumption commitment production society; do
    run "$shot" "$aspect"
  done
done
for shot in exhibit_rover exhibit_network exhibit_glove exhibit_workspace; do
  run "$shot" exhibit
done
