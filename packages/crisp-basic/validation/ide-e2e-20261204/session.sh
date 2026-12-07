#!/bin/bash
# SPDX-License-Identifier: BSD-3-Clause
# Drive one IDE window by keyboard events posted to its own process
# (wininput key PID CODE; no global events, the user's focus is untouched),
# and capture that window alone (screencapture -l WINDOW) after each step.
#   session.sh MODE IDE OUT PID_FILE
# MODE   compiled: screenshots by the renderer itself (DRIVE_OUT is drive.mjs --out)
#        reference: screenshots of the interpreter's window
# IDE    touchide | sdlide
# OUT    directory for PNG captures and steps.log
# PID_FILE  file holding the pid of the BBCSDL process that owns the window
#           (for a compiled IDE: the renderer's bbcsdl; for the reference:
#           the interpreter).
set -u
mode=$1 ide=$2 out=$3 pidfile=$4
here=$(cd "$(dirname "$0")" && pwd)
input=${WININPUT:-$here/wininput}
mkdir -p "$out"
log() { echo "$(date +%T) $*" >> "$out/steps.log"; }
pid() { cat "$pidfile"; }
window() { "$input" windows "$(pid)" | awk '$7==1 && $4>100 {print $1; exit}'; }
shot() {
    if [ "$mode" = compiled ]; then
        # The renderer saves its own frame (*SCREENSAVE, injected by drive.mjs
        # before the program's next graphics request).
        touch "$DRIVE_OUT/commands/shot-$1"
        for _ in $(seq 1 60); do [ -f "$DRIVE_OUT/$1.bmp" ] && break; sleep 0.5; done
        sleep 0.5
        if [ -f "$DRIVE_OUT/$1.bmp" ]; then sips -s format png "$DRIVE_OUT/$1.bmp" --out "$out/$1.png" >/dev/null; log "shot $1 renderer"
        else rm -f "$DRIVE_OUT/commands/shot-$1"; log "shot $1: no graphics request (program ended or chained)"; fi
        return
    fi
    local w; w=$(window)
    if [ -z "$w" ]; then log "shot $1: no window"; return 1; fi
    screencapture -x -o -l "$w" "$out/$1.png" && log "shot $1 window $w" || log "shot $1 failed"
}
key() { "$input" key "$(pid)" "$1" "${2:-0}"; sleep "${KEY_DELAY:-0.5}"; }
DOWN=125 RETURN=36 TAB=48 ESCAPE=53 F9=101 Q=12 CMD=1048576
wait_window() { for _ in $(seq 1 120); do [ -n "$(window)" ] && return 0; sleep 1; done; return 1; }
log "$mode $ide start"
wait_window || { log "no window"; exit 1; }
sleep "${SETTLE:-6}"
case $ide in
touchide)
    shot 01-start
    for _ in 1 2 3 4; do key $DOWN; done   # .., @lib$, @usr$, hello.bbc
    sleep 1; shot 02-select
    key $TAB; sleep 1; shot 03-filemenu      # Tab: the file (context) menu
    key $DOWN; key $DOWN; key $RETURN        # Open, Edit: Edit
    sleep 2; shot 04-edit
    key $ESCAPE; sleep 2; shot 05-back       # Escape leaves the unchanged file
    for _ in 1 2 3 4; do key $DOWN; done
    key $RETURN                              # Enter: Run, i.e. CHAIN
    sleep 1.5; shot 06-chained
    ;;
sdlide)
    # Started with -t FILE: the command-line load (PROCload before ON ERROR).
    shot 01-loaded
    key $F9                                  # Run: PROCrun, *RUN @lib$+"../bbcsdl" on a temp copy
    sleep "${RUN_WAIT:-8}"; shot 02-after-run
    key $Q $CMD                              # Cmd+Q: ON CLOSE, unchanged file, quit
    sleep 3
    ;;
esac
log "$mode $ide done"
