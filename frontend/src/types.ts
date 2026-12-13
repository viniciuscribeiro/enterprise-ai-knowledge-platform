export type Document = {
  id: string;
  title: string;
  source: string;
  characters: number;
  chunks: number;
  quarantined: number;
  embedding_model: string;
  created: string;
};
export type Citation = {
  id: string;
  title: string;
  source: string;
  text: string;
  score: number;
  position: number;
};
export type Chat = {
  id: string;
  question?: string;
  answer: string;
  citations: Citation[];
  latency_ms: number;
  mode: string;
  created?: string;
};
