"use client";

import { createContext, useContext, useState, ReactNode } from "react";
import {
  UploadedDocument,
  ConversationMessage,
  GovernanceResult,
  PipelineStage,
} from "@/lib/types/governance";

interface GovernanceContextType {
  documents: UploadedDocument[];
  messages: ConversationMessage[];
  currentPipeline: PipelineStage[];
  latestGovernance: GovernanceResult | null;
  addDocument: (doc: UploadedDocument) => void;
  addMessage: (message: ConversationMessage) => void;
  updatePipelineStage: (stage: PipelineStage) => void;
  setLatestGovernance: (result: GovernanceResult) => void;
  resetPipeline: () => void;
}

const GovernanceContext = createContext<GovernanceContextType | undefined>(
  undefined
);

export function GovernanceProvider({ children }: { children: ReactNode }) {
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [messages, setMessages] = useState<ConversationMessage[]>([
    {
      id: "welcome",
      role: "system",
      content:
        "Welcome to ArqAI Governance Sandbox. Upload documents to begin, then ask questions to see the governance pipeline in action.",
      timestamp: Date.now(),
    },
  ]);
  const [latestGovernance, setLatestGovernance] =
    useState<GovernanceResult | null>(null);
  const [currentPipeline, setCurrentPipeline] = useState<PipelineStage[]>([
    { name: "compiler", status: "idle", progress: 0 },
    { name: "orchestrator", status: "idle", progress: 0 },
    { name: "rag", status: "idle", progress: 0 },
  ]);

  const addDocument = (doc: UploadedDocument) => {
    setDocuments((prev) => [...prev, doc]);
  };

  const addMessage = (message: ConversationMessage) => {
    setMessages((prev) => [...prev, message]);
  };

  const updatePipelineStage = (stage: PipelineStage) => {
    setCurrentPipeline((prev) =>
      prev.map((s) => (s.name === stage.name ? stage : s))
    );
  };

  const resetPipeline = () => {
    setCurrentPipeline([
      { name: "compiler", status: "idle", progress: 0 },
      { name: "orchestrator", status: "idle", progress: 0 },
      { name: "rag", status: "idle", progress: 0 },
    ]);
  };

  return (
    <GovernanceContext.Provider
      value={{
        documents,
        messages,
        currentPipeline,
        latestGovernance,
        addDocument,
        addMessage,
        updatePipelineStage,
        setLatestGovernance,
        resetPipeline,
      }}
    >
      {children}
    </GovernanceContext.Provider>
  );
}

export function useGovernance() {
  const context = useContext(GovernanceContext);
  if (context === undefined) {
    throw new Error("useGovernance must be used within a GovernanceProvider");
  }
  return context;
}
