"use client";

import { motion } from "framer-motion";
import { useGovernance } from "@/contexts/governance-context";
import { CompilerVisualization } from "@/components/visualizations/compiler-viz";
import { OrchestratorVisualization } from "@/components/visualizations/orchestrator-viz";
import { RAGVisualization } from "@/components/visualizations/rag-viz";
import { Activity, Shield, Database } from "lucide-react";

export function EnginePanel() {
  const { latestGovernance, currentPipeline } = useGovernance();

  const compilerStage = currentPipeline.find((s) => s.name === "compiler");
  const orchestratorStage = currentPipeline.find(
    (s) => s.name === "orchestrator"
  );
  const ragStage = currentPipeline.find((s) => s.name === "rag");

  return (
    <div className="h-full flex flex-col p-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <h2 className="text-2xl font-bold text-gradient mb-2">
          Governance Engine
        </h2>
        <p className="text-sm text-muted-foreground">
          Real-time visualization of the 3-layer governance pipeline
        </p>
      </motion.div>

      {/* Pipeline Status Indicator */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-panel p-4 rounded-xl mb-6"
      >
        <div className="flex items-center justify-between gap-4">
          <PipelineStageIndicator
            icon={<Activity className="w-4 h-4" />}
            label="Compiler"
            status={compilerStage?.status || "idle"}
            progress={compilerStage?.progress || 0}
          />
          <div className="flex-1 h-px bg-white/10" />
          <PipelineStageIndicator
            icon={<Shield className="w-4 h-4" />}
            label="Orchestrator"
            status={orchestratorStage?.status || "idle"}
            progress={orchestratorStage?.progress || 0}
          />
          <div className="flex-1 h-px bg-white/10" />
          <PipelineStageIndicator
            icon={<Database className="w-4 h-4" />}
            label="RAG"
            status={ragStage?.status || "idle"}
            progress={ragStage?.progress || 0}
          />
        </div>
      </motion.div>

      {/* Visualizations Grid */}
      <div className="flex-1 grid grid-rows-3 gap-4 overflow-hidden">
        {/* Layer A: Compiler */}
        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
        >
          <CompilerVisualization
            data={latestGovernance?.compiler || null}
            isActive={compilerStage?.status === "processing"}
          />
        </motion.div>

        {/* Layer B: Orchestrator */}
        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
        >
          <OrchestratorVisualization
            data={latestGovernance?.orchestrator || null}
            isActive={orchestratorStage?.status === "processing"}
          />
        </motion.div>

        {/* Layer C: RAG */}
        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
        >
          <RAGVisualization
            data={latestGovernance?.rag || null}
            isActive={ragStage?.status === "processing"}
            isDenied={latestGovernance?.status === "DENIED"}
          />
        </motion.div>
      </div>
    </div>
  );
}

function PipelineStageIndicator({
  icon,
  label,
  status,
  progress,
}: {
  icon: React.ReactNode;
  label: string;
  status: "idle" | "processing" | "complete" | "error";
  progress: number;
}) {
  const getStatusColor = () => {
    switch (status) {
      case "processing":
        return "text-accent";
      case "complete":
        return "text-primary";
      case "error":
        return "text-destructive";
      default:
        return "text-muted-foreground";
    }
  };

  return (
    <div className="flex flex-col items-center gap-2 min-w-[80px]">
      <motion.div
        animate={
          status === "processing"
            ? {
                scale: [1, 1.1, 1],
                transition: { repeat: Infinity, duration: 1 },
              }
            : {}
        }
        className={`${getStatusColor()} transition-colors`}
      >
        {icon}
      </motion.div>
      <div className="text-center">
        <p className={`text-xs font-medium ${getStatusColor()}`}>{label}</p>
        {status === "processing" && (
          <p className="text-xs text-muted-foreground font-mono mt-0.5">
            {progress}%
          </p>
        )}
      </div>
      {status !== "idle" && (
        <div className="w-full h-1 bg-secondary rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            className={`h-full ${
              status === "complete"
                ? "bg-primary"
                : status === "error"
                ? "bg-destructive"
                : "bg-accent"
            }`}
          />
        </div>
      )}
    </div>
  );
}
