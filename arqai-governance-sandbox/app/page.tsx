"use client";

import { useGovernance } from "@/hooks/useGovernance";
import { ChatPanel } from "@/components/ChatPanel";
import { GovernanceHUD } from "@/components/governance/GovernanceHUD";
import { motion } from "framer-motion";

export default function Home() {
  const {
    messages,
    documents,
    currentPipeline,
    isProcessing,
    processPrompt,
    uploadDocument,
    removeDocument,
    clearMessages,
  } = useGovernance();

  return (
    <main className="h-screen w-screen overflow-hidden bg-[#0a0a0a]">
      {/* Split Screen Layout */}
      <div className="h-full flex">
        {/* LEFT PANEL: Chat Interface */}
        <motion.div
          initial={{ x: -50, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.6 }}
          className="w-1/2 border-r border-border"
        >
          <ChatPanel
            messages={messages}
            documents={documents}
            isProcessing={isProcessing}
            onSendMessage={processPrompt}
            onUploadDocument={uploadDocument}
            onRemoveDocument={removeDocument}
            onClearMessages={clearMessages}
          />
        </motion.div>

        {/* RIGHT PANEL: Governance HUD */}
        <motion.div
          initial={{ x: 50, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="w-1/2"
        >
          <GovernanceHUD pipeline={currentPipeline} />
        </motion.div>
      </div>

      {/* Ambient Background Effects */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-green-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl" />
      </div>
    </main>
  );
}
