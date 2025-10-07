import AsyncStorage from '@react-native-async-storage/async-storage';
import { WaniKaniSubject, WaniKaniAssignment } from '../types';

const WANIKANI_BASE_URL = 'https://api.wanikani.com/v2';
const API_KEY_STORAGE = 'wanikani_api_key';
const HARDCODED_API_KEY = '98129e86-b865-42bb-898b-f1b6a44e834f';

export class WaniKaniService {
  private apiKey: string | null = null;

  async setApiKey(key: string): Promise<void> {
    this.apiKey = key;
    await AsyncStorage.setItem(API_KEY_STORAGE, key);
  }

  async loadApiKey(): Promise<string | null> {
    if (!this.apiKey) {
      this.apiKey = HARDCODED_API_KEY;
    }
    return this.apiKey;
  }

  async clearApiKey(): Promise<void> {
    this.apiKey = null;
    await AsyncStorage.removeItem(API_KEY_STORAGE);
  }

  private async makeRequest<T>(endpoint: string): Promise<T> {
    const apiKey = await this.loadApiKey();
    if (!apiKey) {
      throw new Error('No API key found. Please set your WaniKani API key.');
    }

    const response = await fetch(`${WANIKANI_BASE_URL}${endpoint}`, {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Wanikani-Revision': '20170710',
      },
    });

    if (!response.ok) {
      throw new Error(`WaniKani API error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  async getSubjects(types?: string[], levels?: number[]): Promise<WaniKaniSubject[]> {
    const params = new URLSearchParams();

    if (types && types.length > 0) {
      params.append('types', types.join(','));
    }

    if (levels && levels.length > 0) {
      params.append('levels', levels.join(','));
    }

    const response = await this.makeRequest<{ data: WaniKaniSubject[] }>(
      `/subjects?${params.toString()}`
    );

    return response.data;
  }

  async getSubjectsByLevel(level: number): Promise<WaniKaniSubject[]> {
    return this.getSubjects(undefined, [level]);
  }

  async getRadicals(levels?: number[]): Promise<WaniKaniSubject[]> {
    return this.getSubjects(['radical'], levels);
  }

  async getKanji(levels?: number[]): Promise<WaniKaniSubject[]> {
    return this.getSubjects(['kanji'], levels);
  }

  async getVocabulary(levels?: number[]): Promise<WaniKaniSubject[]> {
    return this.getSubjects(['vocabulary'], levels);
  }

  async getAssignments(): Promise<WaniKaniAssignment[]> {
    const response = await this.makeRequest<{ data: WaniKaniAssignment[] }>(
      '/assignments'
    );

    return response.data;
  }

  async getAvailableReviews(): Promise<WaniKaniAssignment[]> {
    const now = new Date().toISOString();
    const response = await this.makeRequest<{ data: WaniKaniAssignment[] }>(
      `/assignments?available_before=${now}&burned=false`
    );

    return response.data;
  }

  async getUserInfo(): Promise<any> {
    return this.makeRequest('/user');
  }

  async searchAllSubjects(query: string, types?: string[]): Promise<WaniKaniSubject[]> {
    try {
      const params = new URLSearchParams();

      if (types && types.length > 0) {
        params.append('types', types.join(','));
      }

      // Simple single-page fetch - no pagination
      const response = await this.makeRequest<{
        data: WaniKaniSubject[];
        pages: {
          next_url: string | null;
          per_page: number;
          previous_url: string | null;
        };
        total_count: number;
        data_updated_at: string;
      }>(`/subjects?${params.toString()}`);

      const queryLower = query.toLowerCase();

      // Filter subjects based on the search query
      const results = response.data.filter(subject => {
        const character = (subject.data.characters || '').toLowerCase();
        const meanings = subject.data.meanings.map(m => m.meaning.toLowerCase());
        const readings = subject.data.readings?.map(r => r.reading.toLowerCase()) || [];

        return character.includes(queryLower) ||
               meanings.some(meaning => meaning.includes(queryLower)) ||
               readings.some(reading => reading.includes(queryLower));
      });

      return results;
    } catch (error) {
      console.error('Error searching subjects:', error);
      throw error;
    }
  }
}

export const waniKaniService = new WaniKaniService();