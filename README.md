# Project N.O.M.A.D.
### Node for Offline Media, Archives, and Data

> Knowledge That Never Goes Offline

A fully self-contained offline server with a single dashboard. AI assistant, Wikipedia, maps, education, notes, and tools — all running locally forever with zero internet dependency.

---

## What's Inside

| Feature | Technology | Port |
|---|---|---|
| 🤖 AI Assistant | Ollama (llama3.2, mistral, phi3, etc.) | 11434 |
| 📚 Knowledge Library | Kiwix (Wikipedia, Gutenberg, Stack Overflow) | 8888 |
| 🎓 Education | Kolibri (Khan Academy, CK-12) | 8080 |
| 🗺️ Offline Maps | Leaflet + OpenStreetMap (tiles cache locally) | — |
| 📝 Notes | Local JSON storage with Markdown support | — |
| 🔧 Tools | Hash, Base64, JSON, Unit converter, Morse code | — |
| 🔍 Vector Search | Qdrant (for AI RAG) | 6333 |
| 📊 Dashboard | Express + Vanilla JS | **3000** |

---

## Quick Start

```bash
# 1. Install dependencies
./install.sh --all

# 2. Start NOMAD
./start.sh

# 3. Open dashboard
open http://localhost:3000
```

Or install components individually:
```bash
./install.sh --ollama --model llama3.2   # AI only
./install.sh --kiwix                      # Library only
./install.sh --kolibri                    # Education only
```

---

## Manual Setup

### Requirements
- Node.js >= 18

### Install & run
```bash
npm install
node server.js
# → http://localhost:3000
```

### Start Ollama (AI)
```bash
# Install
curl -fsSL https://ollama.com/install.sh | sh

# Run
ollama serve

# Pull a model (choose one)
ollama pull llama3.2      # 2GB — fast, great quality
ollama pull mistral       # 4GB — excellent for reasoning
ollama pull phi3          # 2.3GB — Microsoft, very capable
ollama pull llama3.2:1b   # 1GB — ultra lightweight
```

### Start Kiwix (Wikipedia offline)
```bash
# Download ZIM files from https://library.kiwix.org
# Then serve them
kiwix-serve --port=8888 /path/to/wikipedia.zim
```

### Start Kolibri (Education)
```bash
pip install kolibri
kolibri start
# → http://localhost:8080
```

### Start Qdrant (Vector DB for RAG)
```bash
docker run -p 6333:6333 qdrant/qdrant
```

---

## Philosophy

Most modern tools assume internet access. Cloud AI. SaaS apps. Maps. Education.  
The moment your connection drops, everything breaks.

**N.O.M.A.D. flips that model.**

Built for:
- Disaster scenarios and emergency preparedness
- Remote locations with no connectivity
- Privacy-first environments
- Air-gapped systems
- Anyone who wants full control of their data

**Compute local. Own your data. Stay operational no matter what.**

---

## Configuration

Edit via the Settings page in the dashboard, or directly in `config/nomad.json`:

```json
{
  "ollamaUrl": "http://localhost:11434",
  "ollamaModel": "llama3.2",
  "kiwixUrl": "http://localhost:8888",
  "kolibriUrl": "http://localhost:8080",
  "qdrantUrl": "http://localhost:6333",
  "location": { "lat": 39.8283, "lon": -98.5795, "zoom": 4 },
  "theme": "dark"
}
```

---

## API

| Endpoint | Description |
|---|---|
| `GET /api/system/status` | Full system & service status |
| `GET /api/ai/models` | List Ollama models |
| `POST /api/ai/chat` | Stream AI chat (SSE) |
| `POST /api/ai/pull` | Pull an Ollama model |
| `GET /api/notes` | List all notes |
| `POST /api/notes` | Create a note |
| `PUT /api/notes/:id` | Update a note |
| `DELETE /api/notes/:id` | Delete a note |
| `GET /api/notes/export/all` | Export notes as JSON |
| `GET /api/config` | Get configuration |
| `PUT /api/config` | Update configuration |

---

## License

MIT — Free forever.
