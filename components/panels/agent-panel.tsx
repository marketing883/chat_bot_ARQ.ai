"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Loader2, Bot, User } from "lucide-react";
import { useGovernance } from "@/contexts/governance-context";
import { FileUploader } from "@/components/upload/file-uploader";
import { useGovernancePipeline } from "@/lib/hooks/use-governance-pipeline";
import { ConversationMessage } from "@/lib/types/governance";

export function AgentPanel() {
  const {
    documents,
    messages,
    addMessage,
    updatePipelineStage,
    setLatestGovernance,
    resetPipeline,
  } = useGovernance();

  const [input, setInput] = useState("");
  const { processQuery, isProcessing } = useGovernancePipeline();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isProcessing) return;

    if (documents.length === 0) {
      addMessage({
        id: `msg-${Date.now()}`,
        role: "system",
        content: "Please upload at least one document before asking questions.",
        timestamp: Date.now(),
      });
      return;
    }

    const userMessage: ConversationMessage = {
      id: `msg-${Date.now()}`,
      role: "user",
      content: input,
      timestamp: Date.now(),
    };

    addMessage(userMessage);
    setInput("");
    resetPipeline();

    // Collect all chunks from all documents
    const allChunks = documents.flatMap((doc) => doc.chunks);

    // Process through governance pipeline
    const result = await processQuery(
      input,
      allChunks,
      (stage, progress) => {
        updatePipelineStage({
          name: stage as any,
          status: progress === 100 ? "complete" : "processing",
          progress,
        });
      }
    );

    setLatestGovernance(result);

    // Add assistant response
    const assistantMessage: ConversationMessage = {
      id: `msg-${Date.now()}`,
      role: "assistant",
      content:
        result.status === "DENIED"
          ? `⛔ Request Denied\n\nYour query was blocked by the Trust Orchestrator. ${result.orchestrator.token.deniedReason}\n\nRisk Score: ${result.orchestrator.riskScore.total}/100`
          : result.rag?.finalAnswer ||
            "I couldn't generate an answer. Please try again.",
      timestamp: Date.now(),
      governanceResult: result,
    };

    addMessage(assistantMessage);
  };

  return (
    <div className="h-full flex flex-col p-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <h1 className="text-2xl font-bold text-gradient mb-2">
          ArqAI Governance Sandbox
        </h1>
        <p className="text-sm text-muted-foreground">
          Enterprise-grade Agentic AI with real-time governance
        </p>
      </motion.div>

      {/* File Uploader */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="mb-6"
      >
        <FileUploader />
      </motion.div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto mb-4 space-y-4 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
        <AnimatePresence initial={false}>
          {messages.map((message, idx) => (
            <MessageBubble key={message.id} message={message} index={idx} />
          ))}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="relative">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-panel rounded-xl p-1"
        >
          <div className="flex items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder="Ask a question about your documents..."
              disabled={isProcessing}
              className="flex-1 bg-transparent border-0 outline-none resize-none p-3 text-sm placeholder:text-muted-foreground disabled:opacity-50"
              rows={2}
            />
            <button
              type="submit"
              disabled={isProcessing || !input.trim()}
              className="bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg p-3 transition-colors"
            >
              {isProcessing ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </div>
        </motion.div>
      </form>
    </div>
  );
}

function MessageBubble({
  message,
  index,
}: {
  message: ConversationMessage;
  index: number;
}) {
  const isUser = message.role === "user";
  const isSystem = message.role === "system";

  if (isSystem) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ delay: index * 0.05 }}
        className="flex justify-center"
      >
        <div className="glass-panel px-4 py-2 rounded-lg max-w-md">
          <p className="text-xs text-center text-muted-foreground">
            {message.content}
          </p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, x: isUser ? 20 : -20 }}
      animate={{ opacity: 1, y: 0, x: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ delay: index * 0.05 }}
      className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}
    >
      {/* Avatar */}
      <div
        className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
          isUser ? "bg-accent/20" : "bg-primary/20"
        }`}
      >
        {isUser ? (
          <User className="w-4 h-4 text-accent" />
        ) : (
          <Bot className="w-4 h-4 text-primary" />
        )}
      </div>

      {/* Message Content */}
      <div
        className={`flex-1 max-w-[80%] ${
          isUser ? "text-right" : "text-left"
        }`}
      >
        <div
          className={`glass-panel-strong p-4 rounded-xl ${
            isUser ? "bg-accent/5" : "bg-primary/5"
          }`}
        >
          <p className="text-sm whitespace-pre-wrap leading-relaxed">
            {message.content}
          </p>
          {message.governanceResult && (
            <div className="mt-2 pt-2 border-t border-white/10">
              <p className="text-xs text-muted-foreground">
                Execution time: {message.governanceResult.executionTime}ms •
                Risk Score: {message.governanceResult.orchestrator.riskScore.total}
              </p>
            </div>
          )}
        </div>
        <p className="text-xs text-muted-foreground mt-1 px-1">
          {new Date(message.timestamp).toLocaleTimeString()}
        </p>
      </div>
    </motion.div>
  );
}
