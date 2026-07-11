export interface UserStats {
  username: string;
  wordsContributed: number;
  sentenceEnders: number;
  vocabularyScore: number;
  items: {
    skip: number;
    reverse: number;
    punctuation: number;
  };
}

export interface GameState {
  story: string[];
  lastAuthor: string | null;
  archives: { 
    chapter: number; 
    text: string; 
    coverColor: string;
    title?: string;
    coverImage?: string;
    isLoading?: boolean;
  }[];
  leaderboard: Record<string, UserStats>;
  chapterCount: number;
}
