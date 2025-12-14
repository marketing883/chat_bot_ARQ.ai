"use client";

import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CompilerResult, SensitivityLevel } from "@/types/governance";
import { AlertTriangle, FileText } from "lucide-react";

interface CompilerViewProps {
  result: CompilerResult;
}

export function CompilerView({ result }: CompilerViewProps) {
  const { detectedEntities, intent } = result;

  const getSensitivityColor = (level: SensitivityLevel) => {
    switch (level) {
      case SensitivityLevel.CRITICAL:
        return "text-red-500 border-red-500";
      case SensitivityLevel.HIGH:
        return "text-orange-500 border-orange-500";
      case SensitivityLevel.MEDIUM:
        return "text-yellow-500 border-yellow-500";
      case SensitivityLevel.LOW:
        return "text-green-500 border-green-500";
      default:
        return "text-gray-500 border-gray-500";
    }
  };

  return (
    <Card className="glass-card border-blue-500/30 h-full">
      <CardHeader>
        <CardTitle className="text-blue-400 flex items-center gap-2 text-lg">
          <FileText className="h-5 w-5" />
          Layer A: Compliance Compiler
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Intent */}
        <div className="space-y-2">
          <div className="text-sm text-muted-foreground">Detected Intent</div>
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.4 }}
            className="bg-blue-500/10 border border-blue-500/30 rounded-md p-3"
          >
            <div className="font-mono text-blue-300 text-sm">
              Action: <span className="font-bold uppercase">{intent.action}</span>
            </div>
            {intent.target && (
              <div className="font-mono text-blue-300 text-sm mt-1">
                Target: <span className="font-bold">{intent.target}</span>
              </div>
            )}
          </motion.div>
        </div>

        {/* Entities Tree */}
        <div className="space-y-2">
          <div className="text-sm text-muted-foreground">
            Detected Entities ({detectedEntities.length})
          </div>
          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
            {detectedEntities.map((entity, index) => (
              <motion.div
                key={entity.id}
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: index * 0.1, duration: 0.3 }}
                className={`border rounded-md p-3 ${getSensitivityColor(
                  entity.sensitivity
                )} bg-background/50`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-mono text-sm font-bold">
                      {entity.value}
                    </div>
                    <div className="text-xs opacity-70">
                      {entity.type} · {entity.sensitivity}
                    </div>
                  </div>
                  {entity.isCritical && (
                    <motion.div
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ repeat: Infinity, duration: 2 }}
                    >
                      <AlertTriangle className="h-5 w-5 text-red-500" />
                    </motion.div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Risk Factors */}
        {intent.riskFactors.length > 0 && (
          <div className="space-y-2">
            <div className="text-sm text-muted-foreground">Risk Factors</div>
            <div className="space-y-1">
              {intent.riskFactors.map((factor, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 + index * 0.1 }}
                  className="text-xs font-mono text-red-400 bg-red-500/10 px-2 py-1 rounded border border-red-500/30"
                >
                  ⚠ {factor}
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
