#!/usr/bin/env bash
# ============================================================
#  Project N.O.M.A.D. — Installation Script
#  Node for Offline Media, Archives, and Data
# ============================================================

set -e

NOMAD_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BLUE='\033[0;34m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

banner() {
cat << 'EOF'

 ███╗   ██╗ ██████╗ ███╗   ███╗ █████╗ ██████╗
 ████╗  ██║██╔═══██╗████╗ ████║██╔══██╗██╔══██╗
 ██╔██╗ ██║██║   ██║██╔████╔██║███████║██║  ██║
 ██║╚██╗██║██║   ██║██║╚██╔╝██║██╔══██║██║  ██║
 ██║ ╚████║╚██████╔╝██║ ╚═╝ ██║██║  ██║██████╔╝
 ╚═╝  ╚═══╝ ╚═════╝ ╚═╝     ╚═╝╚═╝  ╚═╝╚═════╝

 Node for Offline Media, Archives, and Data v1.0
 Knowledge That Never Goes Offline
============================================================
EOF
}

info()    { echo -e "${BLUE}[INFO]${NC} $1"; }
success() { echo -e "${GREEN}[✓]${NC} $1"; }
warn()    { echo -e "${YELLOW}[!]${NC} $1"; }
error()   { echo -e "${RED}[✗]${NC} $1"; }
section() { echo -e "\n${CYAN}${BOLD}── $1 ──${NC}"; }

# ============================================================
# Parse arguments
# ============================================================
INSTALL_ALL=false
INSTALL_OLLAMA=false
INSTALL_KIWIX=false
INSTALL_KOLIBRI=false
INSTALL_QDRANT=false
INSTALL_NODE=false
AI_MODEL="llama3.2"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --all)      INSTALL_ALL=true ;;
    --ollama)   INSTALL_OLLAMA=true ;;
    --kiwix)    INSTALL_KIWIX=true ;;
    --kolibri)  INSTALL_KOLIBRI=true ;;
    --qdrant)   INSTALL_QDRANT=true ;;
    --node)     INSTALL_NODE=true ;;
    --model)    AI_MODEL="$2"; shift ;;
    --help|-h)
      echo "Usage: ./install.sh [options]"
      echo ""
      echo "Options:"
      echo "  --all        Install everything"
      echo "  --ollama     Install Ollama AI engine"
      echo "  --kiwix      Install Kiwix offline library server"
      echo "  --kolibri    Install Kolibri education platform"
      echo "  --qdrant     Install Qdrant vector database"
      echo "  --node       Install/check Node.js"
      echo "  --model NAME Pull AI model after Ollama install (default: llama3.2)"
      echo "  --help       Show this help"
      exit 0
      ;;
    *) warn "Unknown option: $1" ;;
  esac
  shift
done

if $INSTALL_ALL; then
  INSTALL_OLLAMA=true
  INSTALL_KIWIX=true
  INSTALL_KOLIBRI=true
  INSTALL_QDRANT=true
  INSTALL_NODE=true
fi

banner

# ============================================================
# Detect OS
# ============================================================
section "Detecting System"

OS=""
if [[ "$OSTYPE" == "linux-gnu"* ]]; then
  if command -v apt-get &>/dev/null; then OS="debian"
  elif command -v dnf &>/dev/null; then OS="fedora"
  elif command -v pacman &>/dev/null; then OS="arch"
  else OS="linux"
  fi
elif [[ "$OSTYPE" == "darwin"* ]]; then
  OS="macos"
else
  OS="unknown"
fi

ARCH=$(uname -m)
info "OS: $OS | Arch: $ARCH"

# ============================================================
# Node.js
# ============================================================
section "Node.js"

if ! command -v node &>/dev/null || $INSTALL_NODE; then
  if ! command -v node &>/dev/null; then
    warn "Node.js not found. Installing..."
    if [[ "$OS" == "macos" ]]; then
      if command -v brew &>/dev/null; then brew install node
      else error "Install Node.js from https://nodejs.org/"; exit 1; fi
    elif [[ "$OS" == "debian" ]]; then
      curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
      sudo apt-get install -y nodejs
    elif [[ "$OS" == "fedora" ]]; then
      sudo dnf install -y nodejs npm
    elif [[ "$OS" == "arch" ]]; then
      sudo pacman -S --noconfirm nodejs npm
    else
      error "Please install Node.js >= 18 from https://nodejs.org/"
      exit 1
    fi
  fi
fi

NODE_VERSION=$(node --version 2>/dev/null || echo "not found")
success "Node.js: $NODE_VERSION"

# ============================================================
# Install npm dependencies
# ============================================================
section "Installing NOMAD dependencies"

cd "$NOMAD_DIR"
if [ -f "package.json" ]; then
  npm install --production
  success "npm packages installed"
else
  error "package.json not found. Run from NOMAD directory."
  exit 1
fi

# ============================================================
# Ollama AI Engine
# ============================================================
if $INSTALL_OLLAMA; then
  section "Installing Ollama AI Engine"

  if command -v ollama &>/dev/null; then
    success "Ollama already installed: $(ollama --version 2>/dev/null || echo 'installed')"
  else
    info "Downloading Ollama..."
    if [[ "$OS" == "macos" ]]; then
      if command -v brew &>/dev/null; then
        brew install ollama
      else
        curl -fsSL https://ollama.com/install.sh | sh
      fi
    elif [[ "$OS" == "linux"* ]] || [[ "$OS" == "debian" ]] || [[ "$OS" == "fedora" ]] || [[ "$OS" == "arch" ]]; then
      curl -fsSL https://ollama.com/install.sh | sh
    else
      warn "Install Ollama manually from https://ollama.com/download"
    fi
  fi

  if command -v ollama &>/dev/null; then
    success "Ollama installed"

    # Start Ollama in background if not running
    if ! curl -s http://localhost:11434/api/tags &>/dev/null; then
      info "Starting Ollama service..."
      ollama serve &>/dev/null &
      sleep 3
    fi

    # Pull default model
    info "Pulling AI model: $AI_MODEL (this may take a while...)"
    ollama pull "$AI_MODEL" && success "Model $AI_MODEL ready" || warn "Could not pull model. Run: ollama pull $AI_MODEL"
  fi
fi

# ============================================================
# Kiwix
# ============================================================
if $INSTALL_KIWIX; then
  section "Installing Kiwix"

  if command -v kiwix-serve &>/dev/null; then
    success "Kiwix already installed"
  else
    if [[ "$OS" == "macos" ]]; then
      if command -v brew &>/dev/null; then
        brew install kiwix-tools || warn "Install Kiwix manually from https://www.kiwix.org/en/downloads/"
      fi
    elif [[ "$OS" == "debian" ]]; then
      sudo apt-get install -y kiwix-tools 2>/dev/null || {
        warn "kiwix-tools not in apt. Downloading binary..."
        KIWIX_VERSION="3.7.0"
        if [[ "$ARCH" == "x86_64" ]]; then KIWIX_ARCH="x86_64"; else KIWIX_ARCH="aarch64"; fi
        KIWIX_URL="https://download.kiwix.org/release/kiwix-tools/kiwix-tools_linux-${KIWIX_ARCH}-${KIWIX_VERSION}.tar.gz"
        mkdir -p "$NOMAD_DIR/bin"
        curl -L "$KIWIX_URL" | tar -xz -C "$NOMAD_DIR/bin" --strip-components=1
        success "Kiwix tools extracted to $NOMAD_DIR/bin/"
      }
    else
      warn "Install Kiwix from https://www.kiwix.org/en/downloads/"
      warn "Download ZIM files from https://library.kiwix.org"
    fi
  fi

  echo ""
  info "After installing Kiwix, download ZIM files and run:"
  echo "  kiwix-serve --port=8888 /path/to/files/*.zim"
  echo "  Popular ZIMs: https://library.kiwix.org"
fi

# ============================================================
# Kolibri
# ============================================================
if $INSTALL_KOLIBRI; then
  section "Installing Kolibri Education Platform"

  if command -v kolibri &>/dev/null || python3 -c "import kolibri" 2>/dev/null; then
    success "Kolibri already installed"
  else
    if command -v pip3 &>/dev/null || command -v pip &>/dev/null; then
      PIP=$(command -v pip3 || command -v pip)
      info "Installing Kolibri via pip..."
      $PIP install kolibri && success "Kolibri installed" || warn "Failed to install Kolibri"
    elif [[ "$OS" == "debian" ]]; then
      wget https://learningequality.org/r/kolibri-deb-installer -O kolibri-installer.deb
      sudo dpkg -i kolibri-installer.deb && rm kolibri-installer.deb
    else
      warn "Install Kolibri: https://learningequality.org/kolibri/"
    fi
  fi

  echo ""
  info "To start Kolibri: kolibri start"
  info "Access at: http://localhost:8080"
fi

# ============================================================
# Qdrant Vector DB
# ============================================================
if $INSTALL_QDRANT; then
  section "Installing Qdrant Vector Database"

  if command -v qdrant &>/dev/null; then
    success "Qdrant already installed"
  else
    if command -v docker &>/dev/null; then
      info "Installing Qdrant via Docker..."
      docker pull qdrant/qdrant
      success "Qdrant Docker image ready"
      echo ""
      info "To start Qdrant: docker run -p 6333:6333 qdrant/qdrant"
    else
      if [[ "$OS" == "linux"* ]] || [[ "$OS" == "debian" ]]; then
        QDRANT_ARCH="x86_64-unknown-linux-musl"
        [[ "$ARCH" == "aarch64" ]] && QDRANT_ARCH="aarch64-unknown-linux-musl"
        info "Downloading Qdrant binary..."
        QDRANT_VER=$(curl -s https://api.github.com/repos/qdrant/qdrant/releases/latest | grep '"tag_name"' | sed 's/.*"v\([^"]*\)".*/\1/')
        mkdir -p "$NOMAD_DIR/bin"
        curl -L "https://github.com/qdrant/qdrant/releases/download/v${QDRANT_VER}/qdrant-${QDRANT_ARCH}.tar.gz" \
          | tar -xz -C "$NOMAD_DIR/bin"
        chmod +x "$NOMAD_DIR/bin/qdrant"
        success "Qdrant installed to $NOMAD_DIR/bin/qdrant"
        info "To start: $NOMAD_DIR/bin/qdrant"
      else
        warn "Install Qdrant from https://qdrant.tech/documentation/quick_start/"
      fi
    fi
  fi
fi

# ============================================================
# Create data directories
# ============================================================
section "Creating data directories"

mkdir -p "$NOMAD_DIR/data/notes"
mkdir -p "$NOMAD_DIR/data/uploads"
mkdir -p "$NOMAD_DIR/data/maps"
mkdir -p "$NOMAD_DIR/config"
success "Data directories created"

# ============================================================
# Create systemd service (Linux)
# ============================================================
if [[ "$OS" == "debian" ]] || [[ "$OS" == "fedora" ]] || [[ "$OS" == "linux" ]]; then
  section "Systemd Service (optional)"

  if command -v systemctl &>/dev/null; then
    read -p "Create systemd service to auto-start NOMAD? [y/N] " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
      cat > /tmp/nomad.service << EOF
[Unit]
Description=Project N.O.M.A.D. - Offline Knowledge Node
After=network.target

[Service]
Type=simple
User=$USER
WorkingDirectory=$NOMAD_DIR
ExecStart=$(command -v node) $NOMAD_DIR/server.js
Restart=on-failure
RestartSec=10
Environment=NODE_ENV=production PORT=3000

[Install]
WantedBy=multi-user.target
EOF
      sudo cp /tmp/nomad.service /etc/systemd/system/nomad.service
      sudo systemctl daemon-reload
      sudo systemctl enable nomad
      success "Systemd service created. Start with: sudo systemctl start nomad"
    fi
  fi
fi

# ============================================================
# Done
# ============================================================
echo ""
echo -e "${GREEN}${BOLD}╔══════════════════════════════════════════╗${NC}"
echo -e "${GREEN}${BOLD}║     N.O.M.A.D. Installation Complete!    ║${NC}"
echo -e "${GREEN}${BOLD}╚══════════════════════════════════════════╝${NC}"
echo ""
echo -e "  ${CYAN}Start NOMAD:${NC}    ./start.sh"
echo -e "  ${CYAN}Dashboard:${NC}      http://localhost:3000"
echo ""
echo -e "  ${YELLOW}Required services to start separately:${NC}"
echo -e "    AI:        ollama serve"
echo -e "    Library:   kiwix-serve --port=8888 /path/to/*.zim"
echo -e "    Education: kolibri start"
echo -e "    Vector DB: qdrant (or docker run -p 6333:6333 qdrant/qdrant)"
echo ""
echo -e "${BLUE}Documentation: https://github.com/brandonvessels/clicka${NC}"
echo ""
