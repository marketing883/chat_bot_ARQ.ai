"use client";

import { motion } from "framer-motion";
import { Activity, TrendingUp, FileText, Zap } from "lucide-react";
import { AdaptiveRAGOutput } from "@/lib/types/governance";
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis } from "recharts";

interface RAGVizProps {
  data: AdaptiveRAGOutput | null;
  isActive: boolean;
  isDenied?: boolean;
}

export function RAGVisualization({ data, isActive, isDenied }: RAGVizProps) {
  if (isDenied) {
    return (
      <div className="glass-panel p-6 rounded-xl h-full flex items-center justify-center">
        <div className="text-center">
          <p className="text-sm text-destructive font-medium">
            RAG Execution Blocked
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Token denied by orchestrator
          </p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="glass-panel p-6 rounded-xl h-full flex items-center justify-center">
        <p className="text-sm text-muted-foreground">Waiting for token...</p>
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
        <div
          className={`w-2 h-2 rounded-full ${
            isActive ? "bg-accent animate-pulse" : "bg-primary"
          }`}
        />
        <h3 className="text-sm font-bold tracking-wide">
          ADAPTIVE RAG ENGINE
        </h3>
      </div>

      {/* Signal Quality Chart */}
      <div className="mb-4">
        <p className="text-xs text-muted-foreground mb-2">Signal Quality</p>
        <div className="h-24 glass-panel-strong p-2 rounded-lg">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.signalQuality}>
              <XAxis dataKey="timestamp" hide />
              <YAxis hide domain={[0, 100]} />
              <Line
                type="monotone"
                dataKey="strength"
                stroke="#22c55e"
                strokeWidth={2}
                dot={false}
                isAnimationActive={true}
                animationDuration={1000}
              />
              <Line
                type="monotone"
                dataKey="confidence"
                stroke="#3b82f6"
                strokeWidth={1}
                dot={false}
                isAnimationActive={true}
                animationDuration={1000}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="flex items-center justify-between mt-1">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-primary" />
              <span className="text-xs text-muted-foreground">Strength</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-accent" />
              <span className="text-xs text-muted-foreground">Confidence</span>
            </div>
          </div>
          <span className="text-xs font-mono text-muted-foreground">
            {data.signalQuality[data.signalQuality.length - 1]?.strength || 0}%
          </span>
        </div>
      </div>

      {/* Drift Metrics */}
      <div className="mb-4">
        <p className="text-xs text-muted-foreground mb-2">Drift Detection</p>
        <div className="glass-panel-strong p-3 rounded-lg space-y-2">
          <DriftMetric
            label="Query Ambiguity"
            value={data.driftMetrics.queryAmbiguity}
            delay={0.1}
          />
          <DriftMetric
            label="Context Mismatch"
            value={data.driftMetrics.contextMismatch}
            delay={0.2}
          />
          <DriftMetric
            label="Temporal Drift"
            value={data.driftMetrics.temporalDrift}
            delay={0.3}
          />
          <div className="pt-2 mt-2 border-t border-white/10 flex items-center justify-between">
            <span className="text-xs font-medium">Total Drift Score</span>
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", delay: 0.4 }}
              className={`text-sm font-bold ${
                data.driftMetrics.score > 60
                  ? "text-destructive"
                  : data.driftMetrics.score > 30
                  ? "text-yellow-500"
                  : "text-primary"
              }`}
            >
              {data.driftMetrics.score}
            </motion.span>
          </div>
        </div>
      </div>

      {/* Auto Corrections */}
      {data.autoCorrections.length > 0 && (
        <div className="mb-4">
          <p className="text-xs text-muted-foreground mb-2">
            Auto-Corrections Applied
          </p>
          <div className="space-y-1">
            {data.autoCorrections.map((correction, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 * idx }}
                className="glass-panel-strong p-2 rounded-md flex items-start gap-2"
              >
                <Zap className="w-3 h-3 text-accent flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium">{correction.reason}</p>
                  <p className="text-xs text-muted-foreground">
                    {correction.adjustment}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Retrieved Chunks */}
      <div className="pt-4 border-t border-white/10">
        <p className="text-xs text-muted-foreground mb-2">
          Retrieved Chunks ({data.retrievedChunks.length})
        </p>
        <div className="space-y-1 max-h-32 overflow-y-auto">
          {data.retrievedChunks.slice(0, 3).map((result, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 * idx }}
              className="glass-panel-strong p-2 rounded-md"
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-1">
                  <FileText className="w-3 h-3 text-primary flex-shrink-0" />
                  <span className="text-xs font-medium truncate">
                    {result.chunk.metadata.filename}
                  </span>
                </div>
                <span className="text-xs font-mono text-primary">
                  {result.relevance.toFixed(0)}%
                </span>
              </div>
              <p className="text-xs text-muted-foreground line-clamp-2">
                {result.chunk.content}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

function DriftMetric({
  label,
  value,
  delay,
}: {
  label: string;
  value: number;
  delay: number;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-foreground/80">{label}</span>
      <div className="flex items-center gap-2">
        <div className="w-16 h-1 bg-secondary rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${value}%` }}
            transition={{ duration: 0.5, delay }}
            className={`h-full ${
              value > 60
                ? "bg-destructive"
                : value > 30
                ? "bg-yellow-500"
                : "bg-primary"
            }`}
          />
        </div>
        <span className="text-xs font-mono w-8 text-right">{value}</span>
      </div>
    </div>
  );
}
