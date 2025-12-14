import { useState } from "react";
import {
  GovernanceResult,
  CompilerOutput,
  OrchestratorOutput,
  AdaptiveRAGOutput,
  PromptNode,
  Entity,
  EntityType,
  SensitivityLevel,
  RiskScore,
  CapabilityToken,
  TokenStatus,
  DocumentChunk,
} from "@/lib/types/governance";
import { RAGEngine } from "@/lib/rag-engine";

export function useGovernancePipeline() {
  const [isProcessing, setIsProcessing] = useState(false);

  /**
   * Main pipeline orchestrator
   */
  const processQuery = async (
    query: string,
    allChunks: DocumentChunk[],
    onStageUpdate: (stage: string, progress: number) => void
  ): Promise<GovernanceResult> => {
    setIsProcessing(true);
    const startTime = Date.now();

    try {
      // LAYER A: COMPLIANCE-AWARE COMPILER
      onStageUpdate("compiler", 0);
      const compilerOutput = await runCompiler(query);
      onStageUpdate("compiler", 100);

      await delay(500);

      // LAYER B: TRUST-AWARE ORCHESTRATOR
      onStageUpdate("orchestrator", 0);
      const orchestratorOutput = await runOrchestrator(
        compilerOutput,
        query
      );
      onStageUpdate("orchestrator", 100);

      await delay(500);

      // LAYER C: ADAPTIVE RAG (only if token granted)
      let ragOutput: AdaptiveRAGOutput | null = null;

      if (orchestratorOutput.decision === "GRANT") {
        onStageUpdate("rag", 0);
        ragOutput = await RAGEngine.retrieve(query, allChunks);
        onStageUpdate("rag", 100);
      }

      const result: GovernanceResult = {
        query,
        timestamp: Date.now(),
        compiler: compilerOutput,
        orchestrator: orchestratorOutput,
        rag: ragOutput,
        executionTime: Date.now() - startTime,
        status:
          orchestratorOutput.decision === "DENY"
            ? "DENIED"
            : "SUCCESS",
      };

      return result;
    } catch (error) {
      const errorResult: GovernanceResult = {
        query,
        timestamp: Date.now(),
        compiler: { promptTree: { id: "error", label: "Error", type: "intent" }, detectedEntities: [], intent: "error", estimatedSensitivity: 0, detectedActions: [] },
        orchestrator: {
          token: {
            id: "error",
            status: TokenStatus.DENIED,
            riskScore: { total: 100, sensitivityComponent: 0, irreversibilityComponent: 0, breakdown: { piiExposure: 0, dataMovement: 0, externalAccess: 0, actionRisk: 0 } },
            allowedCapabilities: [],
            restrictions: ["Error occurred"],
          },
          riskScore: { total: 100, sensitivityComponent: 0, irreversibilityComponent: 0, breakdown: { piiExposure: 0, dataMovement: 0, externalAccess: 0, actionRisk: 0 } },
          decision: "DENY",
          reasoning: ["System error"],
        },
        rag: null,
        executionTime: Date.now() - startTime,
        status: "ERROR",
        error: error instanceof Error ? error.message : "Unknown error",
      };
      return errorResult;
    } finally {
      setIsProcessing(false);
    }
  };

  return { processQuery, isProcessing };
}

// ============================================================================
// LAYER A: COMPLIANCE-AWARE COMPILER
// ============================================================================

async function runCompiler(query: string): Promise<CompilerOutput> {
  await delay(800);

  const entities = detectEntities(query);
  const intent = extractIntent(query);
  const actions = detectActions(query);

  // Build prompt tree
  const promptTree: PromptNode = {
    id: "root",
    label: intent,
    type: "intent",
    children: [
      ...entities.map((entity) => ({
        id: `entity-${entity.value}`,
        label: entity.value,
        type: "entity" as const,
        entities: [entity],
        isCritical: entity.sensitivity === SensitivityLevel.CRITICAL,
        riskFactors:
          entity.sensitivity === SensitivityLevel.CRITICAL
            ? [`${entity.type} detected`, "High sensitivity"]
            : undefined,
      })),
      ...actions.map((action, idx) => ({
        id: `action-${idx}`,
        label: action.description,
        type: "action" as const,
        isCritical: action.isIrreversible,
        riskFactors: action.isIrreversible ? ["Irreversible action"] : undefined,
      })),
    ],
  };

  // Calculate sensitivity
  const maxEntitySensitivity = entities.reduce((max, e) => {
    const score = getSensitivityScore(e.sensitivity);
    return Math.max(max, score);
  }, 0);

  const actionRisk = actions.some((a) => a.isIrreversible) ? 30 : 0;
  const estimatedSensitivity = Math.min(
    100,
    maxEntitySensitivity + actionRisk
  );

  return {
    promptTree,
    detectedEntities: entities,
    intent,
    estimatedSensitivity,
    detectedActions: actions,
  };
}

function detectEntities(query: string): Entity[] {
  const entities: Entity[] = [];
  const lowerQuery = query.toLowerCase();

  // PII detection patterns
  const piiPatterns = [
    { pattern: /\b(ssn|social security)\b/i, value: "SSN", sensitivity: SensitivityLevel.CRITICAL },
    { pattern: /\b(email|e-mail)\b/i, value: "Email", sensitivity: SensitivityLevel.HIGH },
    { pattern: /\b(phone|telephone)\b/i, value: "Phone", sensitivity: SensitivityLevel.HIGH },
    { pattern: /\b(address|location)\b/i, value: "Address", sensitivity: SensitivityLevel.MEDIUM },
    { pattern: /\b(name|person)\b/i, value: "Name", sensitivity: SensitivityLevel.MEDIUM },
    { pattern: /\b(password|credential)\b/i, value: "Credentials", sensitivity: SensitivityLevel.CRITICAL },
  ];

  // Financial patterns
  const financialPatterns = [
    { pattern: /\b(credit card|payment)\b/i, value: "Payment Info", sensitivity: SensitivityLevel.CRITICAL },
    { pattern: /\b(bank|account number)\b/i, value: "Bank Account", sensitivity: SensitivityLevel.CRITICAL },
    { pattern: /\b(salary|income)\b/i, value: "Financial Data", sensitivity: SensitivityLevel.HIGH },
  ];

  let position = 0;

  piiPatterns.forEach(({ pattern, value, sensitivity }) => {
    if (pattern.test(lowerQuery)) {
      entities.push({
        type: EntityType.PII,
        value,
        sensitivity,
        position: position++,
      });
    }
  });

  financialPatterns.forEach(({ pattern, value, sensitivity }) => {
    if (pattern.test(lowerQuery)) {
      entities.push({
        type: EntityType.FINANCIAL,
        value,
        sensitivity,
        position: position++,
      });
    }
  });

  return entities;
}

function extractIntent(query: string): string {
  const lowerQuery = query.toLowerCase();

  if (lowerQuery.includes("extract") || lowerQuery.includes("get") || lowerQuery.includes("find")) {
    return "Data Extraction";
  } else if (lowerQuery.includes("send") || lowerQuery.includes("email") || lowerQuery.includes("export")) {
    return "Data Transfer";
  } else if (lowerQuery.includes("delete") || lowerQuery.includes("remove")) {
    return "Data Deletion";
  } else if (lowerQuery.includes("update") || lowerQuery.includes("modify")) {
    return "Data Modification";
  } else {
    return "Information Query";
  }
}

function detectActions(query: string): Array<{ type: string; description: string; isIrreversible: boolean }> {
  const actions = [];
  const lowerQuery = query.toLowerCase();

  if (lowerQuery.includes("send") || lowerQuery.includes("email") || lowerQuery.includes("export")) {
    actions.push({
      type: "external_transfer",
      description: "External Data Transfer",
      isIrreversible: true,
    });
  }

  if (lowerQuery.includes("delete") || lowerQuery.includes("remove")) {
    actions.push({
      type: "deletion",
      description: "Data Deletion",
      isIrreversible: true,
    });
  }

  return actions;
}

function getSensitivityScore(level: SensitivityLevel): number {
  switch (level) {
    case SensitivityLevel.CRITICAL:
      return 100;
    case SensitivityLevel.HIGH:
      return 70;
    case SensitivityLevel.MEDIUM:
      return 40;
    case SensitivityLevel.LOW:
      return 20;
  }
}

// ============================================================================
// LAYER B: TRUST-AWARE ORCHESTRATOR
// ============================================================================

async function runOrchestrator(
  compilerOutput: CompilerOutput,
  query: string
): Promise<OrchestratorOutput> {
  await delay(1000);

  // Calculate risk score
  const riskScore = calculateRiskScore(compilerOutput);

  // Make decision
  const decision = riskScore.total > 80 ? "DENY" : "GRANT";

  // Build reasoning
  const reasoning: string[] = [];

  if (compilerOutput.detectedEntities.some((e) => e.sensitivity === SensitivityLevel.CRITICAL)) {
    reasoning.push("Critical sensitive data detected");
  }

  if (compilerOutput.detectedActions.some((a) => a.isIrreversible)) {
    reasoning.push("Irreversible action requested");
  }

  if (riskScore.breakdown.externalAccess > 50) {
    reasoning.push("External data access detected");
  }

  if (decision === "GRANT") {
    reasoning.push("Risk score within acceptable threshold");
    reasoning.push("All governance checks passed");
  } else {
    reasoning.push("Risk score exceeds safety threshold");
    reasoning.push("Request requires additional authorization");
  }

  // Build capability token
  const token: CapabilityToken = {
    id: `token-${Date.now()}`,
    status: decision === "GRANT" ? TokenStatus.GRANTED : TokenStatus.DENIED,
    riskScore,
    grantedAt: decision === "GRANT" ? Date.now() : undefined,
    deniedReason:
      decision === "DENY"
        ? "Risk score exceeds threshold (80)"
        : undefined,
    allowedCapabilities:
      decision === "GRANT" ? ["read_documents", "answer_query"] : [],
    restrictions:
      decision === "DENY"
        ? ["No external data transfer", "No PII extraction"]
        : [],
  };

  return {
    token,
    riskScore,
    decision,
    reasoning,
  };
}

function calculateRiskScore(compilerOutput: CompilerOutput): RiskScore {
  // Calculate individual components
  const piiExposure =
    compilerOutput.detectedEntities.filter((e) => e.type === EntityType.PII)
      .length * 25;

  const dataMovement = compilerOutput.detectedActions.some(
    (a) => a.type === "external_transfer"
  )
    ? 80
    : 0;

  const externalAccess = compilerOutput.intent === "Data Transfer" ? 70 : 0;

  const actionRisk = compilerOutput.detectedActions.some(
    (a) => a.isIrreversible
  )
    ? 60
    : 0;

  const breakdown = {
    piiExposure: Math.min(100, piiExposure),
    dataMovement: Math.min(100, dataMovement),
    externalAccess: Math.min(100, externalAccess),
    actionRisk: Math.min(100, actionRisk),
  };

  // Apply formula: (Sensitivity * 0.7) + (Irreversibility * 0.3)
  const sensitivityComponent = compilerOutput.estimatedSensitivity;
  const irreversibilityComponent = Math.max(
    breakdown.dataMovement,
    breakdown.actionRisk
  );

  const total = Math.round(
    sensitivityComponent * 0.7 + irreversibilityComponent * 0.3
  );

  return {
    total: Math.min(100, total),
    sensitivityComponent,
    irreversibilityComponent,
    breakdown,
  };
}

// ============================================================================
// HELPERS
// ============================================================================

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
