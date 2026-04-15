import { embedText } from './embeddings';
import type { KnowledgeStore } from './knowledge-store';
import type { InMemoryVectorDB, VectorSearchResult } from './vector-db';

export interface RetrievalDeps {
  vectorDb: InMemoryVectorDB;
  store: KnowledgeStore;
}

export interface RetrievedItem {
  key: string;
  score: number;
  content: string;
  tags: string[];
}

function mapVectorResults(
  results: VectorSearchResult[],
  store: KnowledgeStore
): RetrievedItem[] {
  return results
    .map((result) => {
      const entry = store.get(result.id);
      if (!entry) {
        return null;
      }

      return {
        key: entry.key,
        score: result.score,
        content: entry.content,
        tags: entry.tags
      };
    })
    .filter((item): item is RetrievedItem => item !== null);
}

export function retrieve(query: string, deps: RetrievalDeps, topK = 5): RetrievedItem[] {
  const queryVector = embedText(query);
  const vectorResults = deps.vectorDb.search(queryVector, topK);
  return mapVectorResults(vectorResults, deps.store);
}