/**
 * ArqAI Governance Pipeline Types
 * Based on the 3-layer architecture: Compiler -> Orchestrator -> RAG
 */

// ============================================================================
// LAYER A: COMPLIANCE-AWARE COMPILER
// ============================================================================

export enum EntityType {
  PII = "PII",
  FINANCIAL = "FINANCIAL",
  JURISDICTION = "JURISDICTION",
  GENERIC = "GENERIC",
}

export enum SensitivityLevel {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
  CRITICAL = "CRITICAL",
}

export interface Entity {
  type: EntityType;
  value: string;
  sensitivity: SensitivityLevel;
  position: number;
}

export interface PromptNode {
  id: string;
  label: string;
  type: "intent" | "entity" | "action" | "constraint";
  entities?: Entity[];
  children?: PromptNode[];
  isCritical?: boolean;
  riskFactors?: string[];
}

export interface CompilerOutput {
  promptTree: PromptNode;
  detectedEntities: Entity[];
  intent: string;
  estimatedSensitivity: number; // 0-100
  detectedActions: {
    type: string;
    description: string;
    isIrreversible: boolean;
  }[];
}

// ============================================================================
// LAYER B: TRUST-AWARE ORCHESTRATOR
// ============================================================================

export enum TokenStatus {
  MINTING = "MINTING",
  GRANTED = "GRANTED",
  DENIED = "DENIED",
}

export interface RiskScore {
  total: number; // 0-100
  sensitivityComponent: number;
  irreversibilityComponent: number;
  breakdown: {
    piiExposure: number;
    dataMovement: number;
    externalAccess: number;
    actionRisk: number;
  };
}

export interface CapabilityToken {
  id: string;
  status: TokenStatus;
  riskScore: RiskScore;
  grantedAt?: number;
  deniedReason?: string;
  allowedCapabilities: string[];
  restrictions: string[];
}

export interface OrchestratorOutput {
  token: CapabilityToken;
  riskScore: RiskScore;
  decision: "GRANT" | "DENY";
  reasoning: string[];
}

// ============================================================================
// LAYER C: OBSERVABILITY-DRIVEN ADAPTIVE RAG
// ============================================================================

export interface DocumentChunk {
  id: string;
  content: string;
  metadata: {
    filename: string;
    chunkIndex: number;
    totalChunks: number;
  };
  embedding?: number[];
}

export interface RetrievalResult {
  chunk: DocumentChunk;
  score: number;
  relevance: number;
}

export interface DriftMetrics {
  score: number; // 0-100, higher = more drift
  queryAmbiguity: number;
  contextMismatch: number;
  temporalDrift: number;
}

export interface SignalQuality {
  timestamp: number;
  strength: number; // 0-100
  noise: number;
  confidence: number;
}

export interface AdaptiveRAGOutput {
  retrievedChunks: RetrievalResult[];
  driftMetrics: DriftMetrics;
  signalQuality: SignalQuality[];
  autoCorrections: {
    applied: boolean;
    reason: string;
    adjustment: string;
  }[];
  finalAnswer: string;
}

// ============================================================================
// COMPLETE PIPELINE OUTPUT
// ============================================================================

export interface GovernanceResult {
  query: string;
  timestamp: number;
  compiler: CompilerOutput;
  orchestrator: OrchestratorOutput;
  rag: AdaptiveRAGOutput | null; // null if token denied
  executionTime: number;
  status: "SUCCESS" | "DENIED" | "ERROR";
  error?: string;
}

// ============================================================================
// UPLOADED DOCUMENTS
// ============================================================================

export interface UploadedDocument {
  id: string;
  filename: string;
  content: string;
  uploadedAt: number;
  size: number;
  type: string;
  chunks: DocumentChunk[];
}

// ============================================================================
// UI STATE
// ============================================================================

export interface PipelineStage {
  name: "compiler" | "orchestrator" | "rag";
  status: "idle" | "processing" | "complete" | "error";
  progress: number; // 0-100
}

export interface ConversationMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: number;
  governanceResult?: GovernanceResult;
}
