import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { waniKaniService } from './wanikani';
import { WaniKaniSubject, WaniKaniAssignment, StudyItem } from '../types';

const STUDY_ITEMS_STORAGE = 'study_items';
const LAST_SYNC_STORAGE = 'last_sync';

export class StudyService {
  private studyItems: StudyItem[] = [];
  private lastSync: Date | null = null;
  private isOnline: boolean = true;

  async checkNetworkStatus(): Promise<boolean> {
    try {
      const state = await NetInfo.fetch();
      this.isOnline = state.isConnected === true && state.isInternetReachable === true;
      return this.isOnline;
    } catch (error) {
      console.warn('Error checking network status:', error);
      this.isOnline = false;
      return false;
    }
  }

  async loadStudyItems(forceSync: boolean = false): Promise<StudyItem[]> {
    try {
      const stored = await AsyncStorage.getItem(STUDY_ITEMS_STORAGE);
      const lastSyncStr = await AsyncStorage.getItem(LAST_SYNC_STORAGE);

      if (stored) {
        this.studyItems = JSON.parse(stored);
        this.lastSync = lastSyncStr ? new Date(lastSyncStr) : null;
      }

      // Check if we're online before attempting sync
      await this.checkNetworkStatus();

      // Sync if we haven't synced in the last hour or have no data (and we're online) or forced
      const shouldSync = this.isOnline && (forceSync || !this.lastSync ||
        (Date.now() - this.lastSync.getTime()) > 3600000 ||
        this.studyItems.length === 0);

      if (shouldSync) {
        try {
          await this.syncWithWaniKani();
        } catch (syncError) {
          console.warn('Sync failed, using cached data:', syncError);
          // Continue with cached data if sync fails
        }
      }

      // If we have no data and we're offline, throw an error
      if (this.studyItems.length === 0 && !this.isOnline) {
        throw new Error('No data available offline. Please connect to the internet and try again.');
      }

      return this.studyItems;
    } catch (error) {
      console.error('Error loading study items:', error);
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Failed to load study items');
    }
  }

  async syncWithWaniKani(): Promise<void> {
    try {
      console.log('Syncing with WaniKani...');

      // Get user info to determine their level
      const userInfo = await waniKaniService.getUserInfo();
      const userLevel = userInfo.data.level;

      // Get subjects for current and previous levels
      const levels = Array.from({ length: Math.min(userLevel + 1, 3) }, (_, i) => i + 1);
      const subjects = await waniKaniService.getSubjects(undefined, levels);

      // Get user assignments
      const assignments = await waniKaniService.getAssignments();
      const assignmentMap = new Map(assignments.map(a => [a.data.subject_id, a]));

      // Convert to StudyItems
      this.studyItems = subjects.map(subject => {
        const assignment = assignmentMap.get(subject.id);
        return this.convertToStudyItem(subject, assignment);
      });

      // Save to storage
      await AsyncStorage.setItem(STUDY_ITEMS_STORAGE, JSON.stringify(this.studyItems));
      await AsyncStorage.setItem(LAST_SYNC_STORAGE, new Date().toISOString());
      this.lastSync = new Date();

      console.log(`Synced ${this.studyItems.length} study items`);
    } catch (error) {
      console.error('Error syncing with WaniKani:', error);
      throw error;
    }
  }

  private convertToStudyItem(subject: WaniKaniSubject, assignment?: WaniKaniAssignment): StudyItem {
    return {
      id: subject.id,
      character: subject.data.characters || '',
      type: subject.object as 'radical' | 'kanji' | 'vocabulary',
      meaning: subject.data.meanings.filter(m => m.primary).map(m => m.meaning),
      reading: subject.data.readings?.filter(r => r.primary).map(r => r.reading) || [],
      level: subject.data.level,
      srsStage: assignment?.data.srs_stage || 0,

      // Rich WaniKani data
      meaning_mnemonic: subject.data.meaning_mnemonic,
      meaning_hint: subject.data.meaning_hint,
      reading_mnemonic: subject.data.reading_mnemonic,
      reading_hint: subject.data.reading_hint,
      parts_of_speech: subject.data.parts_of_speech,
      context_sentences: subject.data.context_sentences,
      component_subject_ids: subject.data.component_subject_ids,
      amalgamation_subject_ids: subject.data.amalgamation_subject_ids,
      visually_similar_subject_ids: subject.data.visually_similar_subject_ids,
    };
  }

  async getItemsForReview(): Promise<StudyItem[]> {
    const items = await this.loadStudyItems();
    return items.filter(item => {
      // Items that are unlocked but not yet burned (srs_stage 9)
      return item.srsStage > 0 && item.srsStage < 9;
    });
  }

  async getItemsForLessons(): Promise<StudyItem[]> {
    const items = await this.loadStudyItems();
    return items.filter(item => {
      // Items that haven't been started yet
      return item.srsStage === 0;
    }).slice(0, 5); // Limit to 5 new items at a time
  }

  async getItemsByLevel(level: number): Promise<StudyItem[]> {
    const items = await this.loadStudyItems();
    return items.filter(item => item.level === level);
  }

  async getItemsByType(type: 'radical' | 'kanji' | 'vocabulary'): Promise<StudyItem[]> {
    const items = await this.loadStudyItems();
    return items.filter(item => item.type === type);
  }

  async getStats(): Promise<{
    totalItems: number;
    reviewItems: number;
    lessonItems: number;
    burnedItems: number;
  }> {
    const items = await this.loadStudyItems();

    return {
      totalItems: items.length,
      reviewItems: items.filter(item => item.srsStage > 0 && item.srsStage < 9).length,
      lessonItems: items.filter(item => item.srsStage === 0).length,
      burnedItems: items.filter(item => item.srsStage === 9).length,
    };
  }

  getOnlineStatus(): boolean {
    return this.isOnline;
  }

  getLastSyncTime(): Date | null {
    return this.lastSync;
  }
}

export const studyService = new StudyService();