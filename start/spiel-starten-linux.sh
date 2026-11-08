#!/bin/bash
cd "$(dirname "$0")"
(sleep 1; xdg-open http://localhost:8080) &
node server.js
