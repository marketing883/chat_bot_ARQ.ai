# ArqAI Governance Sandbox

Enterprise-grade Agentic AI platform with real-time governance visualization.

## Overview

The ArqAI Governance Sandbox is a fully functional Agentic AI platform that demonstrates a 3-layer governance pipeline for AI interactions. It allows users to upload documents, ask questions, and visualize the governance logic in real-time through a stunning split-screen interface.

## Features

### Core Functionality

- **Document Upload**: Drag-and-drop support for .txt, .md, and .pdf files
- **In-Memory RAG**: Local document processing with keyword-based similarity search
- **Real-time Governance**: 3-layer pipeline visualization for every query

### The 3-Layer Governance Pipeline

1. **Compliance-Aware Compiler**
   - Analyzes prompts for intent and entities (PII, Financial, Jurisdiction)
   - Visualizes prompt structure as a tree graph
   - Tags critical nodes (PII extraction, data movement) in red
   - Calculates sensitivity scores

2. **Trust-Aware Orchestrator**
   - Calculates risk scores using: (Sensitivity × 0.7) + (Irreversibility × 0.3)
   - Animated capability token minting process
   - Decision logic:
     - Score > 80: DENY TOKEN (lock animation)
     - Score < 80: GRANT TOKEN (gold spinning token)
   - Detailed risk breakdown visualization

3. **Observability-Driven Adaptive RAG**
   - Retrieves answers from uploaded documents
   - Real-time signal quality line chart
   - Drift detection and auto-correction
   - Confidence scoring and relevance ranking

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Styling**: Tailwind CSS with custom dark theme
- **UI Components**: Shadcn UI components
- **Animations**: Framer Motion for orchestrated transitions
- **Icons**: Lucide React
- **Charts**: Recharts for data visualization
- **TypeScript**: Full type safety

## Design Philosophy

### "Dark Future Enterprise" Theme

- Background: #0a0a0a (deep black)
- Success Green: #22c55e
- Danger Red: #ef4444
- Tech Blue: #3b82f6
- Glassmorphism effects throughout

### "Split-Brain" Interface

**LEFT PANEL (The Agent)**
- Enterprise-grade chat interface
- File upload zone
- Message history with timestamps
- Governance metrics per message

**RIGHT PANEL (The Engine)**
- Real-time HUD visualization
- Pipeline status indicator
- Three stacked visualization panels
- Animated state transitions

## Getting Started

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

### Build

```bash
npm run build
npm start
```

## Usage

1. **Upload Documents**: Drag and drop .txt, .md, or .pdf files into the upload zone
2. **Ask Questions**: Type your question in the chat input
3. **Watch the Pipeline**: Observe the 3-layer governance process in real-time
   - Compiler analyzes the prompt (1.5s)
   - Orchestrator calculates risk and mints token (1.5s)
   - RAG retrieves and builds answer (1s)
4. **View Results**: See the governed response with full transparency

## Architecture

### State Management

- **GovernanceContext**: Central state management for documents, messages, and pipeline status
- **useGovernancePipeline**: Hook orchestrating the 3-layer pipeline
- **Session-based storage**: No persistent database, all in-memory

### Key Components

- `SplitScreen`: Main layout with 50/50 split
- `AgentPanel`: Chat interface with file upload
- `EnginePanel`: Governance visualization HUD
- `CompilerVisualization`: Tree graph for prompt analysis
- `OrchestratorVisualization`: Token minting and risk scoring
- `RAGVisualization`: Signal quality and drift detection

### Governance Pipeline Flow

```
User Query
    ↓
Compiler (Intent + Entity Detection)
    ↓
Orchestrator (Risk Calculation)
    ↓
Token Decision (GRANT/DENY)
    ↓
RAG Retrieval (if granted)
    ↓
Final Answer
```

## Security Features

- **PII Detection**: Automatic detection of SSN, email, phone, etc.
- **Risk Scoring**: Multi-factor risk assessment
- **Token-Based Access**: Capability tokens control execution
- **Irreversible Action Detection**: Flags dangerous operations
- **Session Isolation**: No data persistence between sessions

## Future Enhancements

- Integration with OpenAI/Anthropic for LLM-powered responses
- Vector embeddings for improved RAG accuracy
- Server-side PDF parsing
- Persistent document storage
- User authentication and multi-tenancy
- Audit log export
- Custom governance rules configuration

## Project Structure

```
/home/user/chat_bot_ARQ.ai/
├── app/
│   ├── globals.css          # Global styles with dark theme
│   ├── layout.tsx            # Root layout
│   └── page.tsx              # Main page
├── components/
│   ├── layout/
│   │   └── split-screen.tsx  # Split-screen layout
│   ├── panels/
│   │   ├── agent-panel.tsx   # Left panel (chat)
│   │   └── engine-panel.tsx  # Right panel (HUD)
│   ├── upload/
│   │   └── file-uploader.tsx # File upload component
│   └── visualizations/
│       ├── compiler-viz.tsx      # Layer A visualization
│       ├── orchestrator-viz.tsx  # Layer B visualization
│       └── rag-viz.tsx           # Layer C visualization
├── contexts/
│   └── governance-context.tsx    # Global state management
├── lib/
│   ├── hooks/
│   │   └── use-governance-pipeline.ts  # Pipeline orchestration
│   ├── types/
│   │   └── governance.ts         # TypeScript types
│   ├── rag-engine.ts             # RAG search logic
│   └── utils.ts                  # Utility functions
└── package.json
```

## License

MIT

## Credits

Built for ArqAI - Enterprise AI Governance Platform
