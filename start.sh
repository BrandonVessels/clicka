#!/usr/bin/env bash
# ============================================================
#  Project N.O.M.A.D. — Start Script
# ============================================================

NOMAD_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
GREEN='\033[0;32m' YELLOW='\033[1;33m' CYAN='\033[0;36m' NC='\033[0m'

PORT=${PORT:-3000}
START_OLLAMA=${START_OLLAMA:-false}

for arg in "$@"; do
  case "$arg" in
    --with-ollama) START_OLLAMA=true ;;
    --port=*)      PORT="${arg#*=}" ;;
    --help)
      echo "Usage: ./start.sh [options]"
      echo "  --with-ollama   Start Ollama service too"
      echo "  --port=PORT     Set port (default: 3000)"
      exit 0 ;;
  esac
done

echo -e "${CYAN}"
cat << 'EOF'
  ___  _____  ___  ___    _    ___
 | _ \| __  \| _ \/ __|  /_\  |   \
 |  _/| _|   |  _/\__ \ / _ \ | |) |
 |_|  |___|  |_|  |___//_/ \_\|___/
EOF
echo -e "${NC}"
echo -e "  ${GREEN}Project N.O.M.A.D. v1.0 — Offline Knowledge Node${NC}"
echo ""

# Check node
if ! command -v node &>/dev/null; then
  echo "Error: Node.js not found. Run ./install.sh --node first."
  exit 1
fi

# Check dependencies
if [ ! -d "$NOMAD_DIR/node_modules" ]; then
  echo "Installing dependencies..."
  cd "$NOMAD_DIR" && npm install --production
fi

# Start Ollama if requested
if $START_OLLAMA; then
  if command -v ollama &>/dev/null; then
    if ! curl -s http://localhost:11434/api/tags &>/dev/null; then
      echo -e "  ${YELLOW}Starting Ollama...${NC}"
      ollama serve &>/dev/null &
      sleep 2
      echo -e "  ${GREEN}✓ Ollama started${NC}"
    else
      echo -e "  ${GREEN}✓ Ollama already running${NC}"
    fi
  else
    echo -e "  ${YELLOW}! Ollama not installed. Run: curl https://ollama.com/install.sh | sh${NC}"
  fi
fi

# Start NOMAD
echo -e "  Starting server on port ${PORT}..."
echo ""
cd "$NOMAD_DIR" && PORT=$PORT node server.js
