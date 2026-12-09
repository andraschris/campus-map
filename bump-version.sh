#!/bin/sh
# Νέος αριθμός έκδοσης στα common.js / style.css ώστε οι browser να φέρνουν αμέσως τα νέα αρχεία (όχι παλιά από την cache).
V=$(date +%Y%m%d%H%M)
for f in index.html admin.html; do
  sed -i -E "s#href=\"style.css(\?v=[0-9]+)?\"#href=\"style.css?v=$V\"#; s#src=\"common.js(\?v=[0-9]+)?\"#src=\"common.js?v=$V\"#" "$f"
done
echo "version $V"
