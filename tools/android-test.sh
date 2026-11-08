#!/bin/bash
# Testet die App im Android-Emulator: installieren, starten, Server prüfen, Bildschirmfotos.
set -x
mkdir -p test-android
APK=$(ls out/*.apk | head -1)
adb install -r "$APK"
adb shell pm grant ch.aneinandervorbei.spiel android.permission.POST_NOTIFICATIONS || true
adb logcat -c
adb shell am start -n ch.aneinandervorbei.spiel/.MainActivity
for i in $(seq 1 40); do
  adb forward tcp:8080 tcp:8080 >/dev/null 2>&1
  if curl -sf -m 2 http://127.0.0.1:8080/ping > test-android/ping.json; then echo "Server antwortet nach $i x 3 s"; break; fi
  sleep 3
done
cat test-android/ping.json; echo
curl -sf -o test-android/spiel.html -w "Spiel: %{http_code} %{size_download}\n" http://127.0.0.1:8080/ || echo "Spiel: FEHLER"
curl -sf -o /dev/null -w "Druckvorlage: %{http_code} %{size_download}\n" "http://127.0.0.1:8080/Druckvorlagen/1%20Spielheft%20Eine%20Strasse.pdf" || echo "Druckvorlage: FEHLER"
curl -sf -X POST -d '{"name":"Test","data":{"kind":"bau","title":"Test","game":{}}}' http://127.0.0.1:8080/save || echo "Speichern: FEHLER"; echo
curl -sf http://127.0.0.1:8080/saves; echo
sleep 8
adb exec-out screencap -p > test-android/1-browser.png
adb shell am start -n ch.aneinandervorbei.spiel/.MainActivity
sleep 4
adb exec-out screencap -p > test-android/2-app.png
adb shell cmd statusbar expand-notifications; sleep 2
adb exec-out screencap -p > test-android/3-benachrichtigung.png
adb shell cmd statusbar collapse
adb logcat -d -s AneinanderVorbei:V AndroidRuntime:E ActivityManager:W > test-android/logcat.txt
grep -q '"app":"aneinander-vorbei"' test-android/ping.json
