"use client";

import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OrchestratorResult, TokenStatus } from "@/types/governance";
import { Shield, Lock, CheckCircle2, XCircle } from "lucide-react";

interface OrchestratorViewProps {
  result: OrchestratorResult;
}

export function OrchestratorView({ result }: OrchestratorViewProps) {
  const { token, decision, reasoning } = result;
  const isApproved = decision === "APPROVE";

  return (
    <Card className={`glass-card h-full ${
      isApproved ? "border-green-500/30" : "border-red-500/30"
    }`}>
      <CardHeader>
        <CardTitle className={`flex items-center gap-2 text-lg ${
          isApproved ? "text-green-400" : "text-red-400"
        }`}>
          <Shield className="h-5 w-5" />
          Layer B: Trust Orchestrator
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Risk Score */}
        <div className="space-y-2">
          <div className="text-sm text-muted-foreground">Risk Assessment</div>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", duration: 0.6 }}
            className="relative"
          >
            <div className="bg-background/50 border border-muted rounded-lg p-4">
              <div className="text-center mb-3">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className={`text-5xl font-bold ${
                    token.riskScore.finalScore > 80
                      ? "text-red-500"
                      : token.riskScore.finalScore > 50
                      ? "text-yellow-500"
                      : "text-green-500"
                  }`}
                >
                  {token.riskScore.finalScore}
                </motion.div>
                <div className="text-xs text-muted-foreground mt-1">
                  / 100 Risk Score
                </div>
              </div>

              <div className="space-y-1 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Sensitivity:</span>
                  <span className="text-orange-400">
                    {token.riskScore.sensitivityScore}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Irreversibility:</span>
                  <span className="text-red-400">
                    {token.riskScore.actionIrreversibility}
                  </span>
                </div>
              </div>

              <div className="mt-3 p-2 bg-muted/30 rounded text-xs font-mono text-muted-foreground">
                {token.riskScore.formula}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Token Status */}
        <div className="space-y-2">
          <div className="text-sm text-muted-foreground">Capability Token</div>
          <motion.div
            initial={{ rotateY: 0, scale: 0.5 }}
            animate={{
              rotateY: isApproved ? 360 : 0,
              scale: 1,
            }}
            transition={{
              type: "spring",
              duration: 1,
              delay: 0.5,
            }}
            className={`relative p-4 rounded-lg border-2 ${
              isApproved
                ? "bg-green-500/10 border-green-500 glow-success"
                : "bg-red-500/10 border-red-500 glow-danger"
            }`}
          >
            <div className="flex items-center justify-center gap-3">
              {isApproved ? (
                <>
                  <CheckCircle2 className="h-8 w-8 text-green-500" />
                  <div>
                    <div className="font-bold text-green-400">TOKEN MINTED</div>
                    <div className="text-xs text-muted-foreground">
                      Access Granted
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <Lock className="h-8 w-8 text-red-500" />
                  <div>
                    <div className="font-bold text-red-400">TOKEN DENIED</div>
                    <div className="text-xs text-muted-foreground">
                      Access Blocked
                    </div>
                  </div>
                </>
              )}
            </div>

            {isApproved && token.permissions.length > 0 && (
              <div className="mt-3 pt-3 border-t border-green-500/30">
                <div className="text-xs text-muted-foreground mb-1">
                  Permissions:
                </div>
                <div className="flex flex-wrap gap-1">
                  {token.permissions.map((perm) => (
                    <span
                      key={perm}
                      className="text-xs px-2 py-0.5 bg-green-500/20 text-green-300 rounded"
                    >
                      {perm}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {token.constraints.length > 0 && (
              <div className="mt-3 pt-3 border-t border-current/30">
                <div className="text-xs text-muted-foreground mb-1">
                  Constraints:
                </div>
                <div className="space-y-1">
                  {token.constraints.map((constraint) => (
                    <div
                      key={constraint}
                      className="text-xs font-mono text-yellow-400"
                    >
                      ⚠ {constraint}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </div>

        {/* Reasoning */}
        <div className="space-y-2">
          <div className="text-sm text-muted-foreground">Decision Reasoning</div>
          <div className="space-y-1">
            {reasoning.map((reason, index) => (
              <motion.div
                key={index}
                initial={{ x: -10, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 1 + index * 0.1 }}
                className="text-xs text-muted-foreground bg-muted/30 px-3 py-2 rounded"
              >
                {reason}
              </motion.div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
