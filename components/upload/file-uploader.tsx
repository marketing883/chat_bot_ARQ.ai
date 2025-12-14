"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, File, CheckCircle2, X } from "lucide-react";
import { useGovernance } from "@/contexts/governance-context";
import { UploadedDocument, DocumentChunk } from "@/lib/types/governance";

export function FileUploader() {
  const { addDocument, documents } = useGovernance();
  const [uploading, setUploading] = useState(false);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      setUploading(true);

      for (const file of acceptedFiles) {
        try {
          const text = await extractText(file);
          const chunks = chunkText(text, file.name);

          const doc: UploadedDocument = {
            id: `doc-${Date.now()}-${Math.random()}`,
            filename: file.name,
            content: text,
            uploadedAt: Date.now(),
            size: file.size,
            type: file.type,
            chunks,
          };

          addDocument(doc);
        } catch (error) {
          console.error("Failed to process file:", error);
        }
      }

      setUploading(false);
    },
    [addDocument]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "text/plain": [".txt"],
      "text/markdown": [".md"],
      "application/pdf": [".pdf"],
    },
    multiple: true,
  });

  return (
    <div className="space-y-4">
      <div {...getRootProps()}>
        <input {...getInputProps()} />
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className={`
            glass-panel p-8 rounded-xl cursor-pointer transition-all
            ${isDragActive ? "glow-blue border-accent" : "border-white/10"}
          `}
        >
          <div className="flex flex-col items-center justify-center space-y-3">
            <Upload
              className={`w-12 h-12 ${
                isDragActive ? "text-accent" : "text-muted-foreground"
              }`}
            />
            <div className="text-center">
              <p className="text-sm font-medium">
                {isDragActive
                  ? "Drop files here..."
                  : "Drag & drop files or click to browse"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Supports .txt, .md, .pdf
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Uploaded Documents List */}
      <AnimatePresence>
        {documents.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-2"
          >
            <p className="text-xs text-muted-foreground font-medium">
              UPLOADED DOCUMENTS ({documents.length})
            </p>
            {documents.map((doc) => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="glass-panel p-3 rounded-lg flex items-center gap-3"
              >
                <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{doc.filename}</p>
                  <p className="text-xs text-muted-foreground">
                    {(doc.size / 1024).toFixed(1)} KB • {doc.chunks.length}{" "}
                    chunks
                  </p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Helper function to extract text from files
async function extractText(file: File): Promise<string> {
  if (file.type === "application/pdf") {
    // For now, return a placeholder. Full PDF parsing would require pdf-parse
    // which needs server-side processing
    return `[PDF content from ${file.name}]\nThis is a placeholder. In production, use server-side PDF parsing.`;
  }

  return await file.text();
}

// Chunk text into smaller pieces for RAG
function chunkText(text: string, filename: string): DocumentChunk[] {
  const chunkSize = 500; // characters per chunk
  const overlap = 50; // overlap between chunks

  const chunks: DocumentChunk[] = [];
  let start = 0;
  let chunkIndex = 0;

  while (start < text.length) {
    const end = Math.min(start + chunkSize, text.length);
    const content = text.slice(start, end);

    chunks.push({
      id: `chunk-${chunkIndex}`,
      content,
      metadata: {
        filename,
        chunkIndex,
        totalChunks: 0, // Will be updated after
      },
    });

    start += chunkSize - overlap;
    chunkIndex++;
  }

  // Update total chunks
  chunks.forEach((chunk) => {
    chunk.metadata.totalChunks = chunks.length;
  });

  return chunks;
}
