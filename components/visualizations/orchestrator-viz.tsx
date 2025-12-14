"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Shield, Lock, CheckCircle, XCircle, Coins } from "lucide-react";
import { OrchestratorOutput, TokenStatus } from "@/lib/types/governance";

interface OrchestratorVizProps {
  data: OrchestratorOutput | null;
  isActive: boolean;
}

export function OrchestratorVisualization({
  data,
  isActive,
}: OrchestratorVizProps) {
  if (!data) {
    return (
      <div className="glass-panel p-6 rounded-xl h-full flex items-center justify-center">
        <p className="text-sm text-muted-foreground">Waiting for analysis...</p>
      </div>
    );
  }

  const isGranted = data.decision === "GRANT";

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
          TRUST ORCHESTRATOR
        </h3>
      </div>

      {/* Risk Score */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs text-muted-foreground">Risk Score</p>
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", delay: 0.3 }}
            className={`text-2xl font-bold ${
              data.riskScore.total > 80
                ? "text-destructive"
                : data.riskScore.total > 50
                ? "text-yellow-500"
                : "text-primary"
            }`}
          >
            {data.riskScore.total}
          </motion.span>
        </div>

        {/* Risk Breakdown */}
        <div className="space-y-2 mb-4">
          <RiskBar
            label="PII Exposure"
            value={data.riskScore.breakdown.piiExposure}
            delay={0.1}
          />
          <RiskBar
            label="Data Movement"
            value={data.riskScore.breakdown.dataMovement}
            delay={0.2}
          />
          <RiskBar
            label="External Access"
            value={data.riskScore.breakdown.externalAccess}
            delay={0.3}
          />
          <RiskBar
            label="Action Risk"
            value={data.riskScore.breakdown.actionRisk}
            delay={0.4}
          />
        </div>
      </div>

      {/* Token Status */}
      <div className="mb-4">
        <p className="text-xs text-muted-foreground mb-3">Capability Token</p>
        <AnimatePresence mode="wait">
          {data.token.status === TokenStatus.MINTING && (
            <motion.div
              key="minting"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-8"
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "linear",
                }}
              >
                <Coins className="w-12 h-12 text-accent" />
              </motion.div>
              <p className="text-xs text-muted-foreground mt-2">
                Minting token...
              </p>
            </motion.div>
          )}

          {data.token.status === TokenStatus.GRANTED && (
            <motion.div
              key="granted"
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5 }}
              transition={{ type: "spring", stiffness: 200 }}
              className="flex flex-col items-center justify-center py-6"
            >
              <motion.div
                initial={{ rotate: -180 }}
                animate={{ rotate: 0 }}
                transition={{ type: "spring", stiffness: 100 }}
                className="relative"
              >
                <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full" />
                <CheckCircle className="w-16 h-16 text-primary relative glow-green" />
              </motion.div>
              <p className="text-sm font-bold text-primary mt-3">
                TOKEN GRANTED
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Request authorized
              </p>
            </motion.div>
          )}

          {data.token.status === TokenStatus.DENIED && (
            <motion.div
              key="denied"
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5 }}
              transition={{ type: "spring", stiffness: 200 }}
              className="flex flex-col items-center justify-center py-6"
            >
              <motion.div
                animate={{ rotate: [0, -5, 5, -5, 0] }}
                transition={{ duration: 0.5 }}
                className="relative"
              >
                <div className="absolute inset-0 bg-destructive/20 blur-xl rounded-full" />
                <Lock className="w-16 h-16 text-destructive relative glow-red" />
              </motion.div>
              <p className="text-sm font-bold text-destructive mt-3">
                TOKEN DENIED
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {data.token.deniedReason || "Request blocked"}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Reasoning */}
      <div className="pt-4 border-t border-white/10">
        <p className="text-xs text-muted-foreground mb-2">Decision Reasoning</p>
        <div className="space-y-1">
          {data.reasoning.map((reason, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 * idx }}
              className="flex items-start gap-2"
            >
              <div className="w-1 h-1 rounded-full bg-accent mt-1.5 flex-shrink-0" />
              <p className="text-xs text-foreground/80">{reason}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

function RiskBar({
  label,
  value,
  delay,
}: {
  label: string;
  value: number;
  delay: number;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <p className="text-xs text-muted-foreground">{label}</p>
        <span className="text-xs font-mono">{value}</span>
      </div>
      <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.6, delay }}
          className={`h-full ${
            value > 70
              ? "bg-destructive"
              : value > 40
              ? "bg-yellow-500"
              : "bg-primary"
          }`}
        />
      </div>
    </div>
  );
}
