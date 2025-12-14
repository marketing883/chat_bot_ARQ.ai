"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Message, UploadedDocument } from "@/types/governance";
import { Send, Upload, File, X, Trash2 } from "lucide-react";

interface ChatPanelProps {
  messages: Message[];
  documents: UploadedDocument[];
  isProcessing: boolean;
  onSendMessage: (message: string) => void;
  onUploadDocument: (file: File) => void;
  onRemoveDocument: (documentId: string) => void;
  onClearMessages: () => void;
}

export function ChatPanel({
  messages,
  documents,
  isProcessing,
  onSendMessage,
  onUploadDocument,
  onRemoveDocument,
  onClearMessages,
}: ChatPanelProps) {
  const [input, setInput] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = () => {
    if (input.trim() && !isProcessing) {
      onSendMessage(input);
      setInput("");
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    files.forEach((file) => {
      if (file.type === "text/plain" || file.type === "text/markdown" || file.name.endsWith(".md")) {
        onUploadDocument(file);
      }
    });
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach((file) => {
        onUploadDocument(file);
      });
    }
  };

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">ArqAI Governance Sandbox</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Enterprise-grade Agentic AI with Real-time Governance
            </p>
          </div>
          {messages.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={onClearMessages}
              className="flex items-center gap-2"
            >
              <Trash2 className="h-4 w-4" />
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Documents Section */}
      {documents.length > 0 && (
        <div className="px-6 py-3 border-b border-border bg-muted/20">
          <div className="text-xs text-muted-foreground mb-2">
            Knowledge Base ({documents.length} documents)
          </div>
          <div className="flex flex-wrap gap-2">
            {documents.map((doc) => (
              <motion.div
                key={doc.id}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex items-center gap-2 bg-background border border-border rounded-md px-3 py-1.5 text-sm"
              >
                <File className="h-4 w-4 text-green-500" />
                <span className="font-mono">{doc.name}</span>
                <span className="text-muted-foreground text-xs">
                  ({doc.chunks.length} chunks)
                </span>
                <button
                  onClick={() => onRemoveDocument(doc.id)}
                  className="ml-2 text-muted-foreground hover:text-destructive transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        <AnimatePresence>
          {messages.map((message, index) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <MessageBubble message={message} />
            </motion.div>
          ))}
        </AnimatePresence>

        {isProcessing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-2 text-muted-foreground text-sm"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
              className="h-4 w-4 border-2 border-green-500 border-t-transparent rounded-full"
            />
            Processing through governance layers...
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`mx-6 mb-4 border-2 border-dashed rounded-lg transition-colors ${
          isDragging
            ? "border-green-500 bg-green-500/10"
            : "border-border bg-muted/20"
        }`}
      >
        <div className="p-4 text-center">
          <Upload className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Drop .txt or .md files here, or{" "}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="text-green-500 hover:underline"
            >
              browse
            </button>
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md"
            multiple
            onChange={handleFileInput}
            className="hidden"
          />
        </div>
      </div>

      {/* Input */}
      <div className="p-6 border-t border-border">
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask a question about your documents..."
            disabled={isProcessing}
            className="flex-1"
          />
          <Button
            onClick={handleSend}
            disabled={!input.trim() || isProcessing}
            className="px-6"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";
  const isSystem = message.role === "system";

  if (isSystem) {
    return (
      <div className="flex justify-center">
        <div className="bg-muted/50 text-muted-foreground text-sm px-4 py-2 rounded-md border border-border">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <Card
        className={`max-w-[80%] p-4 ${
          isUser
            ? "bg-green-500/10 border-green-500/30"
            : "bg-muted/50 border-border"
        }`}
      >
        <div className="text-sm whitespace-pre-wrap">{message.content}</div>
        <div className="text-xs text-muted-foreground mt-2">
          {new Date(message.timestamp).toLocaleTimeString()}
        </div>
      </Card>
    </div>
  );
}
