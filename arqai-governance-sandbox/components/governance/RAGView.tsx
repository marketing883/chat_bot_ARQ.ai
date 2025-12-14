"use client";

import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RAGResult } from "@/types/governance";
import { Activity, TrendingUp, AlertCircle } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";

interface RAGViewProps {
  result: RAGResult;
}

export function RAGView({ result }: RAGViewProps) {
  const { retrievedDocs, signalQuality, driftMetrics, autoCorrections } = result;

  const chartData = signalQuality.map((point) => ({
    name: point.label,
    quality: Math.round(point.quality),
  }));

  return (
    <Card className="glass-card border-green-500/30 h-full">
      <CardHeader>
        <CardTitle className="text-green-400 flex items-center gap-2 text-lg">
          <Activity className="h-5 w-5" />
          Layer C: Adaptive RAG
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Signal Quality Chart */}
        <div className="space-y-2">
          <div className="text-sm text-muted-foreground">Signal Quality</div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="bg-background/50 border border-green-500/30 rounded-lg p-4"
          >
            <ResponsiveContainer width="100%" height={150}>
              <LineChart data={chartData}>
                <XAxis
                  dataKey="name"
                  stroke="#4ade80"
                  fontSize={10}
                  tickLine={false}
                />
                <YAxis
                  stroke="#4ade80"
                  fontSize={10}
                  tickLine={false}
                  domain={[0, 100]}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(0, 0, 0, 0.8)",
                    border: "1px solid #4ade80",
                    borderRadius: "4px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="quality"
                  stroke="#22c55e"
                  strokeWidth={2}
                  dot={{ fill: "#22c55e", r: 3 }}
                  animationDuration={1000}
                />
              </LineChart>
            </ResponsiveContainer>
            <div className="text-center text-xs text-muted-foreground mt-2">
              Real-time retrieval quality monitoring
            </div>
          </motion.div>
        </div>

        {/* Drift Metrics */}
        <div className="space-y-2">
          <div className="text-sm text-muted-foreground">Drift Detection</div>
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.4 }}
            className={`p-4 rounded-lg border-2 ${
              driftMetrics.isDrifting
                ? "bg-yellow-500/10 border-yellow-500"
                : "bg-green-500/10 border-green-500"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <TrendingUp
                  className={`h-5 w-5 ${
                    driftMetrics.isDrifting ? "text-yellow-500" : "text-green-500"
                  }`}
                />
                <span className="font-mono text-sm">
                  Drift Score: {driftMetrics.score}/{driftMetrics.threshold}
                </span>
              </div>
              {driftMetrics.isDrifting && (
                <motion.div
                  animate={{ rotate: [0, 10, -10, 0] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                >
                  <AlertCircle className="h-5 w-5 text-yellow-500" />
                </motion.div>
              )}
            </div>

            {/* Progress bar */}
            <div className="w-full bg-background/50 rounded-full h-2 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{
                  width: `${Math.min((driftMetrics.score / driftMetrics.threshold) * 100, 100)}%`,
                }}
                transition={{ duration: 1, delay: 0.5 }}
                className={`h-full ${
                  driftMetrics.isDrifting ? "bg-yellow-500" : "bg-green-500"
                }`}
              />
            </div>

            {driftMetrics.corrections.length > 0 && (
              <div className="mt-3 space-y-1">
                {driftMetrics.corrections.map((correction, index) => (
                  <div
                    key={index}
                    className="text-xs text-yellow-400 font-mono"
                  >
                    ℹ {correction}
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </div>

        {/* Auto Corrections */}
        {autoCorrections.length > 0 && (
          <div className="space-y-2">
            <div className="text-sm text-muted-foreground">Auto-Corrections</div>
            <div className="space-y-1">
              {autoCorrections.map((correction, index) => (
                <motion.div
                  key={index}
                  initial={{ x: -10, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.8 + index * 0.1 }}
                  className="text-xs bg-blue-500/10 border border-blue-500/30 text-blue-300 px-3 py-2 rounded"
                >
                  🔄 {correction}
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Retrieved Documents */}
        <div className="space-y-2">
          <div className="text-sm text-muted-foreground">
            Retrieved Context ({retrievedDocs.length})
          </div>
          <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2">
            {retrievedDocs.map((doc, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1 + index * 0.1 }}
                className="bg-background/50 border border-muted rounded p-2"
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="text-xs text-muted-foreground">
                    {doc.source} (chunk {doc.chunk})
                  </div>
                  <div className="text-xs font-mono text-green-400">
                    {(doc.relevanceScore * 100).toFixed(0)}%
                  </div>
                </div>
                <div className="text-xs text-foreground/70 line-clamp-2">
                  {doc.content.substring(0, 100)}...
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
