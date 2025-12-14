/**
 * In-Memory Vector Store for RAG
 * This is a simple implementation for the sandbox demo
 */

import { VectorStoreEntry, UploadedDocument, RetrievalResult } from "@/types/governance";
import { simpleTextEmbedding, cosineSimilarity, chunkText, generateId } from "./utils";

class VectorStore {
  private entries: Map<string, VectorStoreEntry> = new Map();
  private documents: Map<string, UploadedDocument> = new Map();

  /**
   * Add a document to the vector store
   */
  addDocument(document: UploadedDocument): void {
    this.documents.set(document.id, document);

    // Chunk and embed the document
    document.chunks.forEach((chunk, index) => {
      const entry: VectorStoreEntry = {
        id: generateId(),
        documentId: document.id,
        chunk,
        embedding: simpleTextEmbedding(chunk),
        metadata: {
          source: document.name,
          chunkIndex: index,
        },
      };
      this.entries.set(entry.id, entry);
    });
  }

  /**
   * Remove a document and its chunks from the store
   */
  removeDocument(documentId: string): void {
    this.documents.delete(documentId);

    // Remove all chunks from this document
    const entriesToDelete: string[] = [];
    this.entries.forEach((entry, id) => {
      if (entry.documentId === documentId) {
        entriesToDelete.push(id);
      }
    });

    entriesToDelete.forEach((id) => this.entries.delete(id));
  }

  /**
   * Search for relevant documents
   */
  search(query: string, topK: number = 3): RetrievalResult[] {
    if (this.entries.size === 0) {
      return [];
    }

    const queryEmbedding = simpleTextEmbedding(query);
    const results: Array<{
      entry: VectorStoreEntry;
      score: number;
    }> = [];

    // Calculate similarity for all entries
    this.entries.forEach((entry) => {
      if (entry.embedding) {
        const score = cosineSimilarity(queryEmbedding, entry.embedding);
        results.push({ entry, score });
      }
    });

    // Sort by relevance and take top K
    results.sort((a, b) => b.score - a.score);
    const topResults = results.slice(0, topK);

    // Convert to RetrievalResult format
    return topResults.map((result) => ({
      content: result.entry.chunk,
      relevanceScore: result.score,
      source: result.entry.metadata.source,
      chunk: result.entry.metadata.chunkIndex,
    }));
  }

  /**
   * Get all documents
   */
  getDocuments(): UploadedDocument[] {
    return Array.from(this.documents.values());
  }

  /**
   * Clear the entire store
   */
  clear(): void {
    this.entries.clear();
    this.documents.clear();
  }

  /**
   * Get store statistics
   */
  getStats(): {
    documentCount: number;
    chunkCount: number;
  } {
    return {
      documentCount: this.documents.size,
      chunkCount: this.entries.size,
    };
  }
}

// Singleton instance
export const vectorStore = new VectorStore();
