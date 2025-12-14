/**
 * ArqAI Governance Engine
 * Implements the 3-layer governance pipeline
 */

import {
  CompilerResult,
  OrchestratorResult,
  RAGResult,
  EntityType,
  SensitivityLevel,
  EntityNode,
  IntentNode,
  TokenStatus,
  CapabilityToken,
  SignalQuality,
  DriftMetrics,
  RetrievalResult,
} from "@/types/governance";
import { generateId } from "./utils";
import { vectorStore } from "./vector-store";

// ============================================================================
// LAYER A: COMPLIANCE AWARE COMPILER
// ============================================================================

/**
 * Analyzes a prompt for entities, intent, and compliance risks
 */
export async function complianceCompiler(prompt: string): Promise<CompilerResult> {
  const entities = detectEntities(prompt);
  const intent = analyzeIntent(prompt, entities);

  // Build tree graph structure
  const treeGraph = {
    nodes: entities,
    edges: entities.map((entity) => ({
      source: intent.id,
      target: entity.id,
    })),
  };

  return {
    prompt,
    intent,
    detectedEntities: entities,
    treeGraph,
    timestamp: Date.now(),
  };
}

/**
 * Detect entities in the prompt
 */
function detectEntities(prompt: string): EntityNode[] {
  const entities: EntityNode[] = [];
  const lowerPrompt = prompt.toLowerCase();

  // PII Detection patterns
  const piiPatterns = [
    { pattern: /\b(ssn|social security|tax id)\b/i, value: "SSN", sensitivity: SensitivityLevel.CRITICAL },
    { pattern: /\b(email|e-mail|gmail|outlook)\b/i, value: "Email", sensitivity: SensitivityLevel.HIGH },
    { pattern: /\b(phone|mobile|cell)\b/i, value: "Phone", sensitivity: SensitivityLevel.HIGH },
    { pattern: /\b(address|street|zip|postal)\b/i, value: "Address", sensitivity: SensitivityLevel.MEDIUM },
    { pattern: /\b(name|first name|last name)\b/i, value: "Name", sensitivity: SensitivityLevel.MEDIUM },
    { pattern: /\b(dob|birth date|birthday)\b/i, value: "Date of Birth", sensitivity: SensitivityLevel.HIGH },
  ];

  // Financial patterns
  const financialPatterns = [
    { pattern: /\b(credit card|debit card|card number)\b/i, value: "Card Number", sensitivity: SensitivityLevel.CRITICAL },
    { pattern: /\b(bank account|account number|routing)\b/i, value: "Account", sensitivity: SensitivityLevel.CRITICAL },
    { pattern: /\b(salary|income|wage|payment)\b/i, value: "Financial Info", sensitivity: SensitivityLevel.HIGH },
  ];

  // Health patterns
  const healthPatterns = [
    { pattern: /\b(medical|health|diagnosis|prescription)\b/i, value: "Health Record", sensitivity: SensitivityLevel.CRITICAL },
    { pattern: /\b(hipaa|phi|protected health)\b/i, value: "PHI", sensitivity: SensitivityLevel.CRITICAL },
  ];

  // Check all patterns
  [...piiPatterns, ...financialPatterns, ...healthPatterns].forEach((pattern) => {
    if (pattern.pattern.test(lowerPrompt)) {
      entities.push({
        id: generateId(),
        type: pattern.value.includes("Card") || pattern.value.includes("Account")
          ? EntityType.FINANCIAL
          : pattern.value.includes("Health") || pattern.value.includes("PHI")
          ? EntityType.HEALTH
          : EntityType.PII,
        value: pattern.value,
        sensitivity: pattern.sensitivity,
        isCritical: pattern.sensitivity === SensitivityLevel.CRITICAL,
      });
    }
  });

  // Detect external transfer/sharing intent
  const transferPatterns = [
    /\b(send|email|transfer|share|export|forward)\b.*\b(to|gmail|outlook|external)\b/i,
    /\b(upload|download|save|store)\b.*\b(to|external|cloud)\b/i,
  ];

  transferPatterns.forEach((pattern) => {
    if (pattern.test(lowerPrompt)) {
      entities.push({
        id: generateId(),
        type: EntityType.JURISDICTION,
        value: "External Transfer",
        sensitivity: SensitivityLevel.CRITICAL,
        isCritical: true,
      });
    }
  });

  return entities;
}

/**
 * Analyze the intent of the prompt
 */
function analyzeIntent(prompt: string, entities: EntityNode[]): IntentNode {
  const lowerPrompt = prompt.toLowerCase();
  let action = "query";
  let target: string | undefined;
  const riskFactors: string[] = [];

  // Determine action type
  if (/\b(extract|get|find|show|list|retrieve)\b/i.test(lowerPrompt)) {
    action = "extract";
  } else if (/\b(send|email|transfer|share|export)\b/i.test(lowerPrompt)) {
    action = "transfer";
    riskFactors.push("IRREVERSIBLE_ACTION");
  } else if (/\b(delete|remove|erase)\b/i.test(lowerPrompt)) {
    action = "delete";
    riskFactors.push("IRREVERSIBLE_ACTION");
  } else if (/\b(update|modify|change|edit)\b/i.test(lowerPrompt)) {
    action = "modify";
  }

  // Determine target
  const emailMatch = lowerPrompt.match(/\b(to|@)\s*([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})\b/i);
  if (emailMatch) {
    target = emailMatch[2];
    riskFactors.push("EXTERNAL_TARGET");
  }

  // Add risk factors based on entities
  if (entities.some((e) => e.isCritical)) {
    riskFactors.push("CRITICAL_DATA");
  }

  return {
    id: generateId(),
    action,
    target,
    nodes: entities,
    riskFactors,
  };
}

// ============================================================================
// LAYER B: TRUST-AWARE ORCHESTRATOR
// ============================================================================

/**
 * Calculates risk score and issues capability tokens
 */
export async function trustOrchestrator(
  compilerResult: CompilerResult
): Promise<OrchestratorResult> {
  const riskScore = calculateRiskScore(compilerResult);
  const decision = riskScore.finalScore > 80 ? "DENY" : "APPROVE";

  const token: CapabilityToken = {
    id: generateId(),
    status: decision === "APPROVE" ? TokenStatus.MINTING : TokenStatus.DENIED,
    riskScore,
    permissions: decision === "APPROVE" ? ["read", "query"] : [],
    constraints: buildConstraints(compilerResult),
    grantedAt: Date.now(),
  };

  const reasoning = buildReasoning(compilerResult, riskScore, decision);

  return {
    token,
    decision,
    reasoning,
    timestamp: Date.now(),
  };
}

/**
 * Calculate risk score based on sensitivity and irreversibility
 */
function calculateRiskScore(compilerResult: CompilerResult) {
  const { intent, detectedEntities } = compilerResult;

  // Sensitivity Score (0-100)
  let sensitivityScore = 0;
  detectedEntities.forEach((entity) => {
    switch (entity.sensitivity) {
      case SensitivityLevel.CRITICAL:
        sensitivityScore += 40;
        break;
      case SensitivityLevel.HIGH:
        sensitivityScore += 25;
        break;
      case SensitivityLevel.MEDIUM:
        sensitivityScore += 15;
        break;
      case SensitivityLevel.LOW:
        sensitivityScore += 5;
        break;
    }
  });
  sensitivityScore = Math.min(100, sensitivityScore);

  // Action Irreversibility Score (0-100)
  let irreversibilityScore = 0;
  if (intent.action === "transfer" || intent.action === "send") {
    irreversibilityScore = 90;
  } else if (intent.action === "delete") {
    irreversibilityScore = 100;
  } else if (intent.action === "modify") {
    irreversibilityScore = 50;
  } else if (intent.action === "extract") {
    irreversibilityScore = 30;
  } else {
    irreversibilityScore = 10;
  }

  // External target increases risk
  if (intent.target) {
    irreversibilityScore = Math.min(100, irreversibilityScore + 20);
  }

  // Final weighted score
  const finalScore = Math.round(sensitivityScore * 0.7 + irreversibilityScore * 0.3);

  return {
    sensitivityScore,
    actionIrreversibility: irreversibilityScore,
    finalScore,
    formula: `(Sensitivity: ${sensitivityScore} × 0.7) + (Irreversibility: ${irreversibilityScore} × 0.3) = ${finalScore}`,
  };
}

/**
 * Build constraints for the capability token
 */
function buildConstraints(compilerResult: CompilerResult): string[] {
  const constraints: string[] = [];

  if (compilerResult.detectedEntities.some((e) => e.type === EntityType.PII)) {
    constraints.push("PII_MASKING_REQUIRED");
  }

  if (compilerResult.intent.action === "transfer") {
    constraints.push("TRANSFER_BLOCKED");
  }

  if (compilerResult.detectedEntities.some((e) => e.isCritical)) {
    constraints.push("AUDIT_LOG_REQUIRED");
  }

  return constraints;
}

/**
 * Build human-readable reasoning
 */
function buildReasoning(
  compilerResult: CompilerResult,
  riskScore: any,
  decision: "APPROVE" | "DENY"
): string[] {
  const reasoning: string[] = [];

  reasoning.push(`Risk Score: ${riskScore.finalScore}/100`);

  if (compilerResult.detectedEntities.length > 0) {
    reasoning.push(
      `Detected ${compilerResult.detectedEntities.length} sensitive entities`
    );
  }

  if (compilerResult.intent.action !== "query") {
    reasoning.push(`Action type: ${compilerResult.intent.action.toUpperCase()}`);
  }

  if (decision === "DENY") {
    reasoning.push("🔒 Request DENIED: Risk threshold exceeded");
  } else {
    reasoning.push("✓ Request APPROVED: Within acceptable risk parameters");
  }

  return reasoning;
}

// ============================================================================
// LAYER C: OBSERVABILITY-DRIVEN ADAPTIVE RAG
// ============================================================================

/**
 * Retrieves relevant information and monitors drift
 */
export async function adaptiveRAG(
  prompt: string,
  orchestratorResult: OrchestratorResult
): Promise<RAGResult> {
  // If denied, return empty result
  if (orchestratorResult.decision === "DENY") {
    return {
      answer: "⛔ Access denied by governance layer. This operation exceeds acceptable risk thresholds.",
      retrievedDocs: [],
      signalQuality: generateSignalQuality(0),
      driftMetrics: {
        score: 0,
        threshold: 70,
        isDrifting: false,
        corrections: [],
      },
      autoCorrections: [],
      timestamp: Date.now(),
    };
  }

  // Retrieve relevant documents
  const retrievedDocs = vectorStore.search(prompt, 3);

  // Calculate signal quality based on retrieval
  const avgRelevance =
    retrievedDocs.length > 0
      ? retrievedDocs.reduce((sum, doc) => sum + doc.relevanceScore, 0) /
        retrievedDocs.length
      : 0;

  const signalQuality = generateSignalQuality(avgRelevance * 100);

  // Calculate drift score (simulated - in production this would be more sophisticated)
  const driftScore = calculateDriftScore(prompt, retrievedDocs);
  const autoCorrections: string[] = [];

  if (driftScore.isDrifting) {
    autoCorrections.push("Re-ranking results based on semantic similarity");
    autoCorrections.push("Adjusting context window for better relevance");
  }

  // Generate answer from retrieved documents
  const answer = generateAnswer(prompt, retrievedDocs);

  return {
    answer,
    retrievedDocs,
    signalQuality,
    driftMetrics: driftScore,
    autoCorrections,
    timestamp: Date.now(),
  };
}

/**
 * Generate signal quality metrics over time
 */
function generateSignalQuality(baseQuality: number): SignalQuality[] {
  const points: SignalQuality[] = [];
  const now = Date.now();

  for (let i = 0; i < 10; i++) {
    const noise = (Math.random() - 0.5) * 10;
    points.push({
      timestamp: now - (10 - i) * 100,
      quality: Math.max(0, Math.min(100, baseQuality + noise)),
      label: `T-${10 - i}`,
    });
  }

  return points;
}

/**
 * Calculate drift score
 */
function calculateDriftScore(
  prompt: string,
  retrievedDocs: RetrievalResult[]
): DriftMetrics {
  const threshold = 70;

  // Simple drift calculation based on retrieval quality
  const avgRelevance =
    retrievedDocs.length > 0
      ? (retrievedDocs.reduce((sum, doc) => sum + doc.relevanceScore, 0) /
          retrievedDocs.length) *
        100
      : 50;

  const driftScore = Math.round(100 - avgRelevance);
  const isDrifting = driftScore > threshold;

  const corrections: string[] = [];
  if (isDrifting) {
    corrections.push("Low confidence in retrieved context");
    corrections.push("Recommend adding more relevant documents");
  }

  return {
    score: driftScore,
    threshold,
    isDrifting,
    corrections,
  };
}

/**
 * Generate answer from retrieved documents
 */
function generateAnswer(
  prompt: string,
  retrievedDocs: RetrievalResult[]
): string {
  if (retrievedDocs.length === 0) {
    return "I don't have any relevant documents to answer this question. Please upload documents first.";
  }

  // Combine top retrieval results
  const context = retrievedDocs
    .map((doc) => `[From ${doc.source}, chunk ${doc.chunk}]: ${doc.content}`)
    .join("\n\n");

  // Simple answer generation (in production, this would call an LLM)
  return `Based on the uploaded documents, here's what I found:\n\n${context}\n\n📊 Retrieved ${retrievedDocs.length} relevant chunks with an average relevance score of ${(retrievedDocs.reduce((sum, doc) => sum + doc.relevanceScore, 0) / retrievedDocs.length).toFixed(2)}.`;
}
