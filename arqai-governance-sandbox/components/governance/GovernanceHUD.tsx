"use client";

import { motion, AnimatePresence } from "framer-motion";
import { GovernancePipelineState, PipelineStage } from "@/types/governance";
import { CompilerView } from "./CompilerView";
import { OrchestratorView } from "./OrchestratorView";
import { RAGView } from "./RAGView";
import { Activity, Clock } from "lucide-react";

interface GovernanceHUDProps {
  pipeline: GovernancePipelineState;
}

export function GovernanceHUD({ pipeline }: GovernanceHUDProps) {
  const { stage, compiler, orchestrator, rag, startTime, endTime } = pipeline;

  const isActive = stage !== PipelineStage.IDLE && stage !== PipelineStage.COMPLETE;
  const processingTime = startTime && endTime ? endTime - startTime : 0;

  return (
    <div className="h-full flex flex-col bg-background/50">
      {/* Header */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Activity className="h-6 w-6 text-green-500" />
              Governance Engine
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Real-time Policy Enforcement
            </p>
          </div>

          {/* Status Indicator */}
          <div className="flex items-center gap-2">
            {isActive && (
              <motion.div
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ repeat: Infinity, duration: 1.5 }}
                className="flex items-center gap-2 text-sm text-green-400"
              >
                <div className="h-2 w-2 bg-green-500 rounded-full" />
                Processing
              </motion.div>
            )}
            {stage === PipelineStage.COMPLETE && processingTime > 0 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center gap-1 text-xs text-muted-foreground bg-muted/50 px-3 py-1 rounded-full"
              >
                <Clock className="h-3 w-3" />
                {processingTime}ms
              </motion.div>
            )}
          </div>
        </div>

        {/* Pipeline Progress */}
        <div className="mt-4 flex items-center gap-2">
          <PipelineStep
            label="Compiler"
            isActive={stage === PipelineStage.COMPILING}
            isComplete={
              stage === PipelineStage.ORCHESTRATING ||
              stage === PipelineStage.RETRIEVING ||
              stage === PipelineStage.COMPLETE
            }
          />
          <StepConnector
            isActive={
              stage === PipelineStage.ORCHESTRATING ||
              stage === PipelineStage.RETRIEVING ||
              stage === PipelineStage.COMPLETE
            }
          />
          <PipelineStep
            label="Orchestrator"
            isActive={stage === PipelineStage.ORCHESTRATING}
            isComplete={
              stage === PipelineStage.RETRIEVING || stage === PipelineStage.COMPLETE
            }
          />
          <StepConnector
            isActive={stage === PipelineStage.RETRIEVING || stage === PipelineStage.COMPLETE}
          />
          <PipelineStep
            label="RAG"
            isActive={stage === PipelineStage.RETRIEVING}
            isComplete={stage === PipelineStage.COMPLETE}
          />
        </div>
      </div>

      {/* Visualization Panels */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        <AnimatePresence>
          {/* Layer A: Compiler */}
          {compiler && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.5 }}
            >
              <CompilerView result={compiler} />
            </motion.div>
          )}

          {/* Layer B: Orchestrator */}
          {orchestrator && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <OrchestratorView result={orchestrator} />
            </motion.div>
          )}

          {/* Layer C: RAG */}
          {rag && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.5, delay: 0.4 }}
            >
              <RAGView result={rag} />
            </motion.div>
          )}

          {/* Idle State */}
          {stage === PipelineStage.IDLE && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center h-full text-center py-20"
            >
              <motion.div
                animate={{
                  scale: [1, 1.1, 1],
                  opacity: [0.5, 1, 0.5],
                }}
                transition={{ repeat: Infinity, duration: 3 }}
                className="mb-6"
              >
                <Activity className="h-16 w-16 text-muted-foreground" />
              </motion.div>
              <h3 className="text-xl font-semibold text-muted-foreground mb-2">
                Governance Engine Ready
              </h3>
              <p className="text-sm text-muted-foreground max-w-md">
                Upload documents and ask questions to see the 3-layer governance
                pipeline in action. Watch as each prompt flows through Compliance
                Compilation, Trust Orchestration, and Adaptive RAG.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function PipelineStep({
  label,
  isActive,
  isComplete,
}: {
  label: string;
  isActive: boolean;
  isComplete: boolean;
}) {
  return (
    <div className="flex-1">
      <div
        className={`text-xs font-mono text-center mb-2 transition-colors ${
          isActive
            ? "text-green-400"
            : isComplete
            ? "text-green-500"
            : "text-muted-foreground"
        }`}
      >
        {label}
      </div>
      <div
        className={`h-2 rounded-full transition-all ${
          isActive
            ? "bg-green-500 glow-success"
            : isComplete
            ? "bg-green-600"
            : "bg-muted"
        }`}
      >
        {isActive && (
          <motion.div
            className="h-full bg-green-300 rounded-full"
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            transition={{ duration: 1, repeat: Infinity }}
          />
        )}
      </div>
    </div>
  );
}

function StepConnector({ isActive }: { isActive: boolean }) {
  return (
    <div className="w-8 flex items-end pb-3">
      <motion.div
        className={`h-0.5 w-full transition-colors ${
          isActive ? "bg-green-500" : "bg-muted"
        }`}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: isActive ? 1 : 0 }}
        transition={{ duration: 0.5 }}
      />
    </div>
  );
}
