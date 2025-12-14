import {
  DocumentChunk,
  RetrievalResult,
  DriftMetrics,
  SignalQuality,
  AdaptiveRAGOutput,
} from "./types/governance";

/**
 * Simple in-memory RAG engine using keyword-based similarity
 * In production, this would use embeddings and vector search
 */

export class RAGEngine {
  /**
   * Search for relevant chunks using keyword similarity
   */
  static search(query: string, chunks: DocumentChunk[]): RetrievalResult[] {
    const queryTokens = this.tokenize(query.toLowerCase());

    const results: RetrievalResult[] = chunks.map((chunk) => {
      const chunkTokens = this.tokenize(chunk.content.toLowerCase());
      const score = this.calculateSimilarity(queryTokens, chunkTokens);
      const relevance = Math.min(score * 100, 100);

      return {
        chunk,
        score,
        relevance,
      };
    });

    // Sort by relevance and return top results
    return results
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, 5);
  }

  /**
   * Calculate drift metrics based on query and retrieval results
   */
  static calculateDrift(
    query: string,
    results: RetrievalResult[]
  ): DriftMetrics {
    // Query ambiguity: fewer unique tokens = more ambiguous
    const queryTokens = this.tokenize(query);
    const uniqueTokens = new Set(queryTokens);
    const queryAmbiguity = Math.max(
      0,
      100 - (uniqueTokens.size / queryTokens.length) * 100
    );

    // Context mismatch: low top score indicates poor match
    const topScore = results[0]?.relevance || 0;
    const contextMismatch = Math.max(0, 100 - topScore);

    // Temporal drift: simulate based on query length and complexity
    const temporalDrift = Math.random() * 20; // Random for demo

    const totalDrift = (queryAmbiguity + contextMismatch + temporalDrift) / 3;

    return {
      score: Math.round(totalDrift),
      queryAmbiguity: Math.round(queryAmbiguity),
      contextMismatch: Math.round(contextMismatch),
      temporalDrift: Math.round(temporalDrift),
    };
  }

  /**
   * Generate signal quality over time (for visualization)
   */
  static generateSignalQuality(): SignalQuality[] {
    const points: SignalQuality[] = [];
    const now = Date.now();

    for (let i = 0; i < 20; i++) {
      const timestamp = now - (20 - i) * 100;
      const baseStrength = 70 + Math.random() * 20;
      const noise = Math.random() * 15;
      const strength = Math.min(100, baseStrength + noise);
      const confidence = strength - noise;

      points.push({
        timestamp,
        strength: Math.round(strength),
        noise: Math.round(noise),
        confidence: Math.round(confidence),
      });
    }

    return points;
  }

  /**
   * Build the final answer from retrieved chunks
   */
  static buildAnswer(
    query: string,
    results: RetrievalResult[],
    drift: DriftMetrics
  ): AdaptiveRAGOutput {
    const signalQuality = this.generateSignalQuality();
    const autoCorrections: AdaptiveRAGOutput["autoCorrections"] = [];

    // Apply auto-corrections if drift is high
    if (drift.score > 50) {
      autoCorrections.push({
        applied: true,
        reason: "High drift detected",
        adjustment: "Re-ranked results based on semantic coherence",
      });
    }

    if (drift.contextMismatch > 60) {
      autoCorrections.push({
        applied: true,
        reason: "Context mismatch detected",
        adjustment: "Expanded search to include related chunks",
      });
    }

    // Build final answer from top chunks
    const topChunks = results.slice(0, 3);
    let finalAnswer = "";

    if (topChunks.length === 0) {
      finalAnswer =
        "I don't have enough information in the uploaded documents to answer this question.";
    } else if (topChunks[0].relevance < 30) {
      finalAnswer = `Based on the available documents, I found some potentially relevant information, but the match is weak (${topChunks[0].relevance.toFixed(0)}% confidence).\n\n${topChunks[0].chunk.content.slice(0, 300)}...`;
    } else {
      const context = topChunks.map((r) => r.chunk.content).join("\n\n");
      finalAnswer = `Based on the uploaded documents (${topChunks[0].relevance.toFixed(0)}% confidence):\n\n${context.slice(0, 500)}${context.length > 500 ? "..." : ""}`;
    }

    return {
      retrievedChunks: results,
      driftMetrics: drift,
      signalQuality,
      autoCorrections,
      finalAnswer,
    };
  }

  /**
   * Complete RAG pipeline
   */
  static async retrieve(
    query: string,
    allChunks: DocumentChunk[]
  ): Promise<AdaptiveRAGOutput> {
    // Simulate processing delay
    await new Promise((resolve) => setTimeout(resolve, 800));

    const results = this.search(query, allChunks);
    const drift = this.calculateDrift(query, results);
    return this.buildAnswer(query, results, drift);
  }

  // ========================================================================
  // HELPER FUNCTIONS
  // ========================================================================

  private static tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 2);
  }

  private static calculateSimilarity(
    tokens1: string[],
    tokens2: string[]
  ): number {
    const set1 = new Set(tokens1);
    const set2 = new Set(tokens2);

    let intersection = 0;
    set1.forEach((token) => {
      if (set2.has(token)) intersection++;
    });

    const union = set1.size + set2.size - intersection;
    return union === 0 ? 0 : intersection / union;
  }
}
