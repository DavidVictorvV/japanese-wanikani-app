import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { StudyItem } from '../types';
import { waniKaniService } from './wanikani';

export interface ExternalDictionaryItem {
  id: number;
  character: string;
  type: 'kanji' | 'vocabulary' | 'radical';
  meaning: string[];
  reading: string[];
  level: number;
  srsStage: number;
  isExternal: true; // Flag to identify external items
}

const SEARCH_CACHE_STORAGE = 'dictionary_search_cache';
const CACHE_EXPIRY_MS = 24 * 60 * 60 * 1000; // 24 hours

interface CacheEntry {
  query: string;
  results: ExternalDictionaryItem[];
  timestamp: number;
}

export class DictionaryService {
  private memoryCache = new Map<string, ExternalDictionaryItem[]>();

  async searchExternal(query: string): Promise<ExternalDictionaryItem[]> {
    // Check memory cache first
    if (this.memoryCache.has(query)) {
      return this.memoryCache.get(query)!;
    }

    // Check persistent cache
    const cachedResult = await this.getCachedSearch(query);
    if (cachedResult) {
      this.memoryCache.set(query, cachedResult);
      return cachedResult;
    }

    try {
      // Check network status before attempting external search
      const networkState = await NetInfo.fetch();
      const isOnline = networkState.isConnected === true && networkState.isInternetReachable === true;

      if (!isOnline) {
        // If offline, return empty results (cache was already checked above)
        return [];
      }

      // Search WaniKani's full database for non-learned items
      const waniKaniResults = await waniKaniService.searchAllSubjects(query);

      // Convert WaniKani subjects to ExternalDictionaryItem format
      const results: ExternalDictionaryItem[] = waniKaniResults.map(subject => ({
        id: subject.id,
        character: subject.data.characters || '',
        type: subject.object as 'kanji' | 'vocabulary' | 'radical',
        meaning: subject.data.meanings.filter(m => m.primary).map(m => m.meaning),
        reading: subject.data.readings?.filter(r => r.primary).map(r => r.reading) || [],
        level: subject.data.level,
        srsStage: 0, // Non-learned items have SRS stage 0
        isExternal: true,
      }));

      // Cache the results in both memory and persistent storage
      this.memoryCache.set(query, results);
      await this.setCachedSearch(query, results);

      return results;
    } catch (error) {
      console.error('WaniKani search failed, falling back to mock data:', error);

      // Fallback to mock data if WaniKani search fails
      const mockResults = await this.mockExternalSearch(query);
      this.memoryCache.set(query, mockResults);
      await this.setCachedSearch(query, mockResults);
      return mockResults;
    }
  }

  private async mockExternalSearch(query: string): Promise<ExternalDictionaryItem[]> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 300));

    // Mock data for common Japanese words/characters
    const mockData: ExternalDictionaryItem[] = [];

    // Generate some mock results based on query
    if (query.includes('水') || query.toLowerCase().includes('water') || query.includes('みず')) {
      mockData.push({
        id: 10001,
        character: '水',
        type: 'kanji',
        meaning: ['water'],
        reading: ['みず', 'すい'],
        level: 1,
        srsStage: 0,
        isExternal: true,
      });
      mockData.push({
        id: 10002,
        character: '水道',
        type: 'vocabulary',
        meaning: ['water supply', 'tap water'],
        reading: ['すいどう'],
        level: 5,
        srsStage: 0,
        isExternal: true,
      });
    }

    if (query.includes('火') || query.toLowerCase().includes('fire') || query.includes('ひ')) {
      mockData.push({
        id: 10003,
        character: '火',
        type: 'kanji',
        meaning: ['fire'],
        reading: ['ひ', 'か'],
        level: 2,
        srsStage: 0,
        isExternal: true,
      });
      mockData.push({
        id: 10004,
        character: '火曜日',
        type: 'vocabulary',
        meaning: ['Tuesday'],
        reading: ['かようび'],
        level: 3,
        srsStage: 0,
        isExternal: true,
      });
    }

    if (query.includes('木') || query.toLowerCase().includes('tree') || query.includes('き')) {
      mockData.push({
        id: 10005,
        character: '木',
        type: 'kanji',
        meaning: ['tree', 'wood'],
        reading: ['き', 'もく'],
        level: 1,
        srsStage: 0,
        isExternal: true,
      });
    }

    if (query.includes('本') || query.toLowerCase().includes('book') || query.includes('ほん')) {
      mockData.push({
        id: 10006,
        character: '本',
        type: 'kanji',
        meaning: ['book', 'origin'],
        reading: ['ほん', 'もと'],
        level: 2,
        srsStage: 0,
        isExternal: true,
      });
      mockData.push({
        id: 10007,
        character: '日本',
        type: 'vocabulary',
        meaning: ['Japan'],
        reading: ['にほん', 'にっぽん'],
        level: 2,
        srsStage: 0,
        isExternal: true,
      });
    }

    if (query.includes('学') || query.toLowerCase().includes('study') || query.toLowerCase().includes('learn') || query.includes('がく')) {
      mockData.push({
        id: 10008,
        character: '学',
        type: 'kanji',
        meaning: ['study', 'learning'],
        reading: ['がく', 'まな'],
        level: 3,
        srsStage: 0,
        isExternal: true,
      });
      mockData.push({
        id: 10009,
        character: '学校',
        type: 'vocabulary',
        meaning: ['school'],
        reading: ['がっこう'],
        level: 3,
        srsStage: 0,
        isExternal: true,
      });
    }

    // Filter results based on query
    return mockData.filter(item => {
      const queryLower = query.toLowerCase();
      return item.character.includes(query) ||
             item.meaning.some(m => m.toLowerCase().includes(queryLower)) ||
             item.reading.some(r => r.includes(query));
    });
  }

  // Convert external items to StudyItem format for compatibility
  convertToStudyItem(externalItem: ExternalDictionaryItem): StudyItem {
    return {
      id: externalItem.id, // Already a number
      character: externalItem.character,
      type: externalItem.type,
      meaning: externalItem.meaning,
      reading: externalItem.reading,
      level: externalItem.level,
      srsStage: externalItem.srsStage,

      // Default values for WaniKani-specific fields
      meaning_mnemonic: `External dictionary entry for ${externalItem.character}`,
      meaning_hint: '',
      reading_mnemonic: '',
      reading_hint: '',
      parts_of_speech: externalItem.type === 'vocabulary' ? ['noun'] : undefined,
      context_sentences: [],
      component_subject_ids: [],
      amalgamation_subject_ids: [],
      visually_similar_subject_ids: [],
    };
  }

  private async getCachedSearch(query: string): Promise<ExternalDictionaryItem[] | null> {
    try {
      const cacheData = await AsyncStorage.getItem(SEARCH_CACHE_STORAGE);
      if (!cacheData) return null;

      const cache: CacheEntry[] = JSON.parse(cacheData);
      const entry = cache.find(item => item.query === query);

      if (!entry) return null;

      // Check if cache entry is still valid (not expired)
      const now = Date.now();
      if (now - entry.timestamp > CACHE_EXPIRY_MS) {
        // Remove expired entry
        await this.removeCachedSearch(query);
        return null;
      }

      return entry.results;
    } catch (error) {
      console.warn('Error reading search cache:', error);
      return null;
    }
  }

  private async setCachedSearch(query: string, results: ExternalDictionaryItem[]): Promise<void> {
    try {
      const cacheData = await AsyncStorage.getItem(SEARCH_CACHE_STORAGE);
      let cache: CacheEntry[] = cacheData ? JSON.parse(cacheData) : [];

      // Remove existing entry for this query
      cache = cache.filter(item => item.query !== query);

      // Add new entry
      cache.push({
        query,
        results,
        timestamp: Date.now()
      });

      // Keep only the last 50 searches to prevent storage bloat
      if (cache.length > 50) {
        cache = cache.slice(-50);
      }

      await AsyncStorage.setItem(SEARCH_CACHE_STORAGE, JSON.stringify(cache));
    } catch (error) {
      console.warn('Error saving search cache:', error);
    }
  }

  private async removeCachedSearch(query: string): Promise<void> {
    try {
      const cacheData = await AsyncStorage.getItem(SEARCH_CACHE_STORAGE);
      if (!cacheData) return;

      let cache: CacheEntry[] = JSON.parse(cacheData);
      cache = cache.filter(item => item.query !== query);

      await AsyncStorage.setItem(SEARCH_CACHE_STORAGE, JSON.stringify(cache));
    } catch (error) {
      console.warn('Error removing from search cache:', error);
    }
  }

  async clearCache(): Promise<void> {
    try {
      this.memoryCache.clear();
      await AsyncStorage.removeItem(SEARCH_CACHE_STORAGE);
    } catch (error) {
      console.warn('Error clearing search cache:', error);
    }
  }
}

export const dictionaryService = new DictionaryService();