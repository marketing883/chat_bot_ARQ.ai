/**
 * ArqAI Governance Engine Types
 * Defines the 3-layer governance pipeline architecture
 */

// ============================================================================
// LAYER A: COMPLIANCE AWARE COMPILER
// ============================================================================

export enum EntityType {
  PII = "PII",
  FINANCIAL = "FINANCIAL",
  HEALTH = "HEALTH",
  JURISDICTION = "JURISDICTION",
  GENERIC = "GENERIC",
}

export enum SensitivityLevel {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
  CRITICAL = "CRITICAL",
}

export interface EntityNode {
  id: string;
  type: EntityType;
  value: string;
  sensitivity: SensitivityLevel;
  isCritical: boolean;
  position?: { x: number; y: number };
}

export interface IntentNode {
  id: string;
  action: string;
  target?: string;
  nodes: EntityNode[];
  riskFactors: string[];
}

export interface CompilerResult {
  prompt: string;
  intent: IntentNode;
  detectedEntities: EntityNode[];
  treeGraph: {
    nodes: EntityNode[];
    edges: Array<{ source: string; target: string }>;
  };
  timestamp: number;
}

// ============================================================================
// LAYER B: TRUST-AWARE ORCHESTRATOR
// ============================================================================

export enum TokenStatus {
  MINTING = "MINTING",
  MINTED = "MINTED",
  DENIED = "DENIED",
  REVOKED = "REVOKED",
}

export interface RiskScoreBreakdown {
  sensitivityScore: number; // 0-100
  actionIrreversibility: number; // 0-100
  finalScore: number; // Weighted calculation
  formula: string;
}

export interface CapabilityToken {
  id: string;
  status: TokenStatus;
  riskScore: RiskScoreBreakdown;
  permissions: string[];
  constraints: string[];
  expiresAt?: number;
  grantedAt: number;
}

export interface OrchestratorResult {
  token: CapabilityToken;
  decision: "APPROVE" | "DENY";
  reasoning: string[];
  timestamp: number;
}

// ============================================================================
// LAYER C: OBSERVABILITY-DRIVEN ADAPTIVE RAG
// ============================================================================

export interface SignalQuality {
  timestamp: number;
  quality: number; // 0-100
  label: string;
}

export interface DriftMetrics {
  score: number; // 0-100
  threshold: number;
  isDrifting: boolean;
  corrections: string[];
}

export interface RetrievalResult {
  content: string;
  relevanceScore: number;
  source: string;
  chunk: number;
}

export interface RAGResult {
  answer: string;
  retrievedDocs: RetrievalResult[];
  signalQuality: SignalQuality[];
  driftMetrics: DriftMetrics;
  autoCorrections: string[];
  timestamp: number;
}

// ============================================================================
// COMPLETE GOVERNANCE PIPELINE
// ============================================================================

export enum PipelineStage {
  IDLE = "IDLE",
  COMPILING = "COMPILING",
  ORCHESTRATING = "ORCHESTRATING",
  RETRIEVING = "RETRIEVING",
  COMPLETE = "COMPLETE",
  ERROR = "ERROR",
}

export interface GovernancePipelineState {
  stage: PipelineStage;
  compiler?: CompilerResult;
  orchestrator?: OrchestratorResult;
  rag?: RAGResult;
  error?: string;
  startTime?: number;
  endTime?: number;
}

export interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: number;
  governanceState?: GovernancePipelineState;
}

// ============================================================================
// DOCUMENT & RAG TYPES
// ============================================================================

export interface UploadedDocument {
  id: string;
  name: string;
  type: string;
  size: number;
  content: string;
  chunks: string[];
  uploadedAt: number;
}

export interface VectorStoreEntry {
  id: string;
  documentId: string;
  chunk: string;
  embedding?: number[];
  metadata: {
    source: string;
    chunkIndex: number;
  };
}
