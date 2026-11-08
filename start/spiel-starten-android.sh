#!/data/data/com.termux/files/usr/bin/bash
# Aneinander vorbei auf Android starten – mit der App «Termux».
# Einmalig in Termux:  termux-setup-storage
# Starten:             bash "/sdcard/Download/Aneinander vorbei/spiel-starten-android.sh"
# Danach geht es auch über das Termux-Widget «Aneinander vorbei» auf dem Startbildschirm.

cd "$(dirname "$(readlink -f "$0")")" || exit 1
PORT="${PORT:-8080}"

if [ ! -f server.js ]; then echo "server.js fehlt in diesem Ordner: $PWD"; exit 1; fi

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js wird einmalig installiert (braucht dieses eine Mal Internet) ..."
  pkg install -y nodejs || { echo "Installation hat nicht geklappt. Internet prüfen und nochmals starten."; exit 1; }
fi

# Abkürzung für das Termux-Widget (App «Termux:Widget») anlegen
mkdir -p "$HOME/.shortcuts"
printf '#!/data/data/com.termux/files/usr/bin/bash\nbash "%s/spiel-starten-android.sh"\n' "$PWD" > "$HOME/.shortcuts/Aneinander vorbei"
chmod +x "$HOME/.shortcuts/Aneinander vorbei"

# Adresse im WLAN oder Hotspot herausfinden (Android lässt Node.js das nicht selbst lesen)
AV_IP="$(ifconfig 2>/dev/null | awk '/inet /{print $2}' | sed 's/addr://' | grep -v '^127\.' | tr '\n' ' ')"
export AV_IP PORT

# Bildschirm darf ausgehen, das Spiel läuft weiter
command -v termux-wake-lock >/dev/null 2>&1 && termux-wake-lock

( sleep 2; termux-open-url "http://localhost:$PORT" 2>/dev/null || am start -a android.intent.action.VIEW -d "http://localhost:$PORT" >/dev/null 2>&1 ) &
node server.js

command -v termux-wake-unlock >/dev/null 2>&1 && termux-wake-unlock
