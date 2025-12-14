# ArqAI Governance Sandbox

A fully functional Agentic AI platform with real-time governance visualization. Built with Next.js, TypeScript, Tailwind CSS, Shadcn UI, and Framer Motion.

## Features

### 🧠 Split-Brain Interface

- **Left Panel (The Agent)**: Enterprise-grade chat interface for document upload and Q&A
- **Right Panel (The Engine)**: Live visualization of the 3-layer governance pipeline

### 🛡️ 3-Layer Governance Pipeline

#### Layer A: Compliance-Aware Compiler
- Analyzes prompts for entities (PII, Financial, Health data)
- Visualizes intent and detected entities in real-time
- Flags critical data and risky actions

#### Layer B: Trust-Aware Orchestrator
- Calculates risk scores: `(Sensitivity × 0.7) + (Irreversibility × 0.3)`
- Mints or denies capability tokens based on risk thresholds
- Shows animated token minting with governance decisions

#### Layer C: Observability-Driven Adaptive RAG
- Retrieves relevant context from uploaded documents
- Monitors signal quality with live charts
- Detects and auto-corrects drift in real-time

### ✨ Key Highlights

- **Real-time Animations**: Framer Motion powers the governance flow visualization
- **Glassmorphism UI**: Dark, futuristic enterprise theme
- **In-Memory RAG**: Session-based vector store (no persistent storage)
- **Privacy-First**: All processing happens in-browser
- **Fully Typed**: End-to-end TypeScript for reliability

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Shadcn UI
- **Animations**: Framer Motion
- **Charts**: Recharts
- **Icons**: Lucide React
- **State**: Zustand (built into useGovernance hook)

## Getting Started

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the application.

### Build for Production

```bash
npm run build
npm start
```

## Usage

1. **Upload Documents**: Drag and drop `.txt` or `.md` files into the upload zone
2. **Ask Questions**: Type questions about your documents in the chat
3. **Watch Governance**: Observe the right panel as your prompt flows through:
   - 🔍 Compliance Compiler (analyzes entities and intent)
   - 🛡️ Trust Orchestrator (calculates risk and mints tokens)
   - 📊 Adaptive RAG (retrieves context and monitors quality)
4. **View Answers**: The agent responds with governance-approved information

## Architecture

```
arqai-governance-sandbox/
├── app/
│   ├── layout.tsx         # Root layout with dark theme
│   ├── page.tsx           # Main split-screen page
│   └── globals.css        # Global styles + theme
├── components/
│   ├── ChatPanel.tsx      # Left panel chat interface
│   ├── governance/
│   │   ├── CompilerView.tsx       # Layer A visualization
│   │   ├── OrchestratorView.tsx   # Layer B visualization
│   │   ├── RAGView.tsx            # Layer C visualization
│   │   └── GovernanceHUD.tsx      # Right panel container
│   └── ui/                # Shadcn UI components
├── hooks/
│   └── useGovernance.ts   # Main orchestration hook
├── lib/
│   ├── governance-engine.ts  # 3-layer pipeline logic
│   ├── vector-store.ts       # In-memory RAG store
│   └── utils.ts              # Utilities
└── types/
    └── governance.ts      # TypeScript definitions
```

## Key Concepts

### Governance Pipeline

Every user prompt goes through three mandatory layers:

1. **Compiler**: Parses the prompt for sensitive entities and actions
2. **Orchestrator**: Evaluates risk and issues capability tokens
3. **RAG**: Retrieves context only if the token is approved

This ensures no sensitive data is accessed without proper authorization.

### Risk Calculation

```typescript
finalScore = (sensitivityScore * 0.7) + (irreversibilityScore * 0.3)

if (finalScore > 80) {
  // DENY: Too risky
} else {
  // APPROVE: Mint capability token
}
```

### Signal Quality & Drift

The RAG layer monitors:
- **Signal Quality**: How relevant retrieved documents are
- **Drift Score**: Whether the system is deviating from expected behavior
- **Auto-Corrections**: Automatic re-ranking when drift is detected

## Future Enhancements

- [ ] Integration with OpenAI API for real embeddings and LLM responses
- [ ] Persistent storage (PostgreSQL + pgvector)
- [ ] Multi-user sessions
- [ ] Advanced visualization (3D graph for entity relationships)
- [ ] Export governance audit logs
- [ ] Custom compliance rules configuration

## License

MIT

## Credits

Built as a demonstration of ArqAI's governance architecture concepts.
