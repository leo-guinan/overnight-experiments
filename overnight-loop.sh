#!/bin/bash
# Runs experiments every 10 minutes all night
cd /Users/leoguinan/overnight-experiments
NODE=/Users/leoguinan/.nvm/versions/node/v24.13.0/bin/node
LOG=/Users/leoguinan/overnight-experiments/logs/loop.log

echo "[$(date)] Overnight loop started" >> $LOG

while true; do
  $NODE runner.mjs >> $LOG 2>&1
  # Check if all done
  COMPLETED=$(cat logs/state.json 2>/dev/null | python3 -c "import json,sys; d=json.load(sys.stdin); print(len(d['completed']))" 2>/dev/null || echo "0")
  echo "[$(date)] Completed: $COMPLETED/20" >> $LOG
  if [ "$COMPLETED" -ge "20" ]; then
    echo "[$(date)] All experiments done. Loop exiting." >> $LOG
    break
  fi
  sleep 600  # 10 minutes
done
