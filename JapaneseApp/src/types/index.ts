export interface WaniKaniSubject {
  id: number;
  object: 'radical' | 'kanji' | 'vocabulary';
  data: {
    // Basic info
    characters: string;
    slug: string;
    level: number;
    created_at: string;

    // Meanings
    meanings: Array<{
      meaning: string;
      primary: boolean;
      accepted_answer: boolean;
    }>;

    // Readings (kanji/vocabulary only)
    readings?: Array<{
      reading: string;
      primary: boolean;
      accepted_answer: boolean;
      type: 'onyomi' | 'kunyomi' | 'nanori';
    }>;

    // Mnemonics and hints
    meaning_mnemonic: string;
    meaning_hint?: string;
    reading_mnemonic?: string;
    reading_hint?: string;

    // Radical specific
    amalgamation_subject_ids?: number[];
    character_images?: Array<{
      url: string;
      metadata: {
        inline_styles?: boolean;
      };
      content_type: string;
    }>;

    // Kanji specific
    component_subject_ids?: number[];
    visually_similar_subject_ids?: number[];

    // Vocabulary specific
    parts_of_speech?: string[];
    context_sentences?: Array<{
      en: string;
      ja: string;
    }>;
    pronunciation_audios?: Array<{
      url: string;
      metadata: {
        gender: string;
        source_id: number;
        pronunciation: string;
        voice_actor_id: number;
        voice_actor_name: string;
        voice_description: string;
      };
      content_type: string;
    }>;

    // Common additional fields
    document_url: string;
    hidden_at?: string;
    lesson_position: number;
    spaced_repetition_system_id: number;
  };
}

export interface WaniKaniAssignment {
  id: number;
  object: 'assignment';
  data: {
    subject_id: number;
    subject_type: 'radical' | 'kanji' | 'vocabulary';
    srs_stage: number;
    available_at: string | null;
    burned_at: string | null;
    created_at: string;
    hidden: boolean;
    passed_at: string | null;
    resurrected_at: string | null;
    started_at: string | null;
    unlocked_at: string | null;
  };
}

export interface DrawingPoint {
  x: number;
  y: number;
  timestamp: number;
}

export interface Stroke {
  points: DrawingPoint[];
  completed: boolean;
}

export interface DrawingData {
  strokes: Stroke[];
  character: string;
  isCorrect?: boolean;
}

export interface LearningSession {
  id: string;
  subjectIds: number[];
  currentIndex: number;
  startTime: Date;
  endTime?: Date;
  results: Array<{
    subjectId: number;
    correct: boolean;
    timeSpent: number;
  }>;
}

export type CharacterType = 'hiragana' | 'katakana' | 'kanji' | 'radical' | 'vocabulary';

export interface StudyItem {
  id: number;
  character: string;
  type: CharacterType;
  meaning: string[];
  reading?: string[];
  level: number;
  srsStage: number;

  // Rich WaniKani data
  meaning_mnemonic?: string;
  meaning_hint?: string;
  reading_mnemonic?: string;
  reading_hint?: string;
  parts_of_speech?: string[];
  context_sentences?: Array<{
    en: string;
    ja: string;
  }>;
  component_subject_ids?: number[];
  amalgamation_subject_ids?: number[];
  visually_similar_subject_ids?: number[];
}