"use client";

import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, CheckCircle, Info } from "lucide-react";
import { PromptNode, CompilerOutput } from "@/lib/types/governance";

interface CompilerVizProps {
  data: CompilerOutput | null;
  isActive: boolean;
}

export function CompilerVisualization({ data, isActive }: CompilerVizProps) {
  if (!data) {
    return (
      <div className="glass-panel p-6 rounded-xl h-full flex items-center justify-center">
        <p className="text-sm text-muted-foreground">Waiting for input...</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`glass-panel p-6 rounded-xl h-full ${
        isActive ? "glow-blue" : ""
      }`}
    >
      <div className="flex items-center gap-2 mb-4">
        <div className={`w-2 h-2 rounded-full ${isActive ? "bg-accent animate-pulse" : "bg-primary"}`} />
        <h3 className="text-sm font-bold tracking-wide">
          COMPLIANCE COMPILER
        </h3>
      </div>

      {/* Intent */}
      <div className="mb-4">
        <p className="text-xs text-muted-foreground mb-1">Intent</p>
        <p className="text-sm font-medium">{data.intent}</p>
      </div>

      {/* Sensitivity Score */}
      <div className="mb-4">
        <p className="text-xs text-muted-foreground mb-2">Sensitivity Level</p>
        <div className="flex items-center gap-2">
          <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${data.estimatedSensitivity}%` }}
              transition={{ duration: 0.8, delay: 0.3 }}
              className={`h-full ${
                data.estimatedSensitivity > 70
                  ? "bg-destructive"
                  : data.estimatedSensitivity > 40
                  ? "bg-yellow-500"
                  : "bg-primary"
              }`}
            />
          </div>
          <span className="text-xs font-mono w-8 text-right">
            {data.estimatedSensitivity}
          </span>
        </div>
      </div>

      {/* Prompt Tree */}
      <div className="space-y-2">
        <p className="text-xs text-muted-foreground">Prompt Structure</p>
        <div className="space-y-1">
          <TreeNode node={data.promptTree} level={0} />
        </div>
      </div>

      {/* Detected Entities */}
      {data.detectedEntities.length > 0 && (
        <div className="mt-4 pt-4 border-t border-white/10">
          <p className="text-xs text-muted-foreground mb-2">Detected Entities</p>
          <div className="flex flex-wrap gap-1">
            {data.detectedEntities.map((entity, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1 * idx }}
                className={`text-xs px-2 py-1 rounded-md ${
                  entity.sensitivity === "CRITICAL"
                    ? "bg-destructive/20 text-destructive border border-destructive/30"
                    : entity.sensitivity === "HIGH"
                    ? "bg-yellow-500/20 text-yellow-500 border border-yellow-500/30"
                    : "bg-primary/20 text-primary border border-primary/30"
                }`}
              >
                {entity.value}
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}

function TreeNode({ node, level }: { node: PromptNode; level: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.1 * level }}
      className="space-y-1"
      style={{ marginLeft: `${level * 16}px` }}
    >
      <div className="flex items-center gap-2">
        {node.isCritical ? (
          <AlertTriangle className="w-3 h-3 text-destructive flex-shrink-0" />
        ) : node.type === "intent" ? (
          <Info className="w-3 h-3 text-accent flex-shrink-0" />
        ) : (
          <CheckCircle className="w-3 h-3 text-primary flex-shrink-0" />
        )}
        <span
          className={`text-xs ${
            node.isCritical ? "text-destructive font-medium" : "text-foreground"
          }`}
        >
          {node.label}
        </span>
      </div>
      {node.children?.map((child) => (
        <TreeNode key={child.id} node={child} level={level + 1} />
      ))}
    </motion.div>
  );
}
