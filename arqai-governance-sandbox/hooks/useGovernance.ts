/**
 * useGovernance Hook
 * Orchestrates the 3-layer governance pipeline with state management
 */

import { useState, useCallback } from "react";
import {
  GovernancePipelineState,
  PipelineStage,
  Message,
  UploadedDocument,
} from "@/types/governance";
import {
  complianceCompiler,
  trustOrchestrator,
  adaptiveRAG,
} from "@/lib/governance-engine";
import { vectorStore } from "@/lib/vector-store";
import { generateId, chunkText } from "@/lib/utils";

export function useGovernance() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [currentPipeline, setCurrentPipeline] = useState<GovernancePipelineState>({
    stage: PipelineStage.IDLE,
  });
  const [isProcessing, setIsProcessing] = useState(false);

  /**
   * Process a user prompt through the governance pipeline
   */
  const processPrompt = useCallback(
    async (prompt: string) => {
      setIsProcessing(true);

      // Create user message
      const userMessage: Message = {
        id: generateId(),
        role: "user",
        content: prompt,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, userMessage]);

      try {
        // Initialize pipeline
        const pipeline: GovernancePipelineState = {
          stage: PipelineStage.COMPILING,
          startTime: Date.now(),
        };
        setCurrentPipeline(pipeline);

        // LAYER A: Compliance Compiler
        await delay(800); // Simulate processing time
        const compilerResult = await complianceCompiler(prompt);
        pipeline.compiler = compilerResult;
        pipeline.stage = PipelineStage.ORCHESTRATING;
        setCurrentPipeline({ ...pipeline });

        // LAYER B: Trust Orchestrator
        await delay(1000);
        const orchestratorResult = await trustOrchestrator(compilerResult);
        pipeline.orchestrator = orchestratorResult;
        pipeline.stage = PipelineStage.RETRIEVING;
        setCurrentPipeline({ ...pipeline });

        // LAYER C: Adaptive RAG
        await delay(1200);
        const ragResult = await adaptiveRAG(prompt, orchestratorResult);
        pipeline.rag = ragResult;
        pipeline.stage = PipelineStage.COMPLETE;
        pipeline.endTime = Date.now();
        setCurrentPipeline({ ...pipeline });

        // Create assistant message
        const assistantMessage: Message = {
          id: generateId(),
          role: "assistant",
          content: ragResult.answer,
          timestamp: Date.now(),
          governanceState: { ...pipeline },
        };

        await delay(300);
        setMessages((prev) => [...prev, assistantMessage]);

        // Reset pipeline to idle after a brief moment
        setTimeout(() => {
          setCurrentPipeline({ stage: PipelineStage.IDLE });
        }, 2000);
      } catch (error) {
        console.error("Governance pipeline error:", error);
        const pipeline: GovernancePipelineState = {
          stage: PipelineStage.ERROR,
          error: error instanceof Error ? error.message : "Unknown error",
        };
        setCurrentPipeline(pipeline);

        const errorMessage: Message = {
          id: generateId(),
          role: "assistant",
          content: "An error occurred while processing your request.",
          timestamp: Date.now(),
          governanceState: pipeline,
        };
        setMessages((prev) => [...prev, errorMessage]);
      } finally {
        setIsProcessing(false);
      }
    },
    []
  );

  /**
   * Upload a document to the vector store
   */
  const uploadDocument = useCallback(
    async (file: File): Promise<void> => {
      try {
        const content = await file.text();
        const chunks = chunkText(content, 500);

        const document: UploadedDocument = {
          id: generateId(),
          name: file.name,
          type: file.type,
          size: file.size,
          content,
          chunks,
          uploadedAt: Date.now(),
        };

        // Add to vector store
        vectorStore.addDocument(document);

        // Update state
        setDocuments((prev) => [...prev, document]);

        // Add system message
        const systemMessage: Message = {
          id: generateId(),
          role: "system",
          content: `📄 Document "${file.name}" uploaded successfully. ${chunks.length} chunks indexed.`,
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, systemMessage]);
      } catch (error) {
        console.error("Document upload error:", error);
        const errorMessage: Message = {
          id: generateId(),
          role: "system",
          content: `❌ Failed to upload "${file.name}". Please try again.`,
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, errorMessage]);
      }
    },
    []
  );

  /**
   * Remove a document from the vector store
   */
  const removeDocument = useCallback((documentId: string) => {
    vectorStore.removeDocument(documentId);
    setDocuments((prev) => prev.filter((doc) => doc.id !== documentId));

    const systemMessage: Message = {
      id: generateId(),
      role: "system",
      content: "📄 Document removed from the knowledge base.",
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, systemMessage]);
  }, []);

  /**
   * Clear all messages
   */
  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  /**
   * Clear all documents
   */
  const clearDocuments = useCallback(() => {
    vectorStore.clear();
    setDocuments([]);

    const systemMessage: Message = {
      id: generateId(),
      role: "system",
      content: "🗑️ All documents cleared from the knowledge base.",
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, systemMessage]);
  }, []);

  return {
    messages,
    documents,
    currentPipeline,
    isProcessing,
    processPrompt,
    uploadDocument,
    removeDocument,
    clearMessages,
    clearDocuments,
  };
}

/**
 * Utility delay function
 */
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
