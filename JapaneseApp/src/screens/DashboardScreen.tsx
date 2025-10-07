import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { studyService } from '../services/studyService';
import { dictionaryService, ExternalDictionaryItem } from '../services/dictionaryService';
import { StudyItem } from '../types';
import { hiraganaData, katakanaData } from '../data/kanaData';
import { ItemDetailModal } from '../components/dashboard/ItemDetailModal';
import { ClickableText } from '../components/dashboard/ClickableText';
import NetInfo from '@react-native-community/netinfo';

type SRSStage = 'new' | 'learning' | 'practicing' | 'familiar' | 'known' | 'mastered';
type ItemType = 'all' | 'radical' | 'kanji' | 'vocabulary' | 'kana';
type SearchFilter = 'all' | 'characters' | 'meanings' | 'readings';
type SearchScope = 'learned' | 'external';

interface DashboardItem extends StudyItem {
  srsName: SRSStage;
}

interface ExternalDashboardItem extends ExternalDictionaryItem {
  srsName: SRSStage;
}

interface KanaItem {
  id: number;
  character: string;
  type: 'hiragana' | 'katakana';
  meaning: string[];
  reading?: string[];
  level: number;
  srsStage: number;
  srsName: SRSStage;
}

export const DashboardScreen: React.FC = () => {
  const { colors } = useTheme();
  const [items, setItems] = useState<(DashboardItem | KanaItem)[]>([]);
  const [externalItems, setExternalItems] = useState<ExternalDashboardItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<(DashboardItem | KanaItem | ExternalDashboardItem)[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');
  const [searchQuery, setSearchQuery] = useState(''); // Actual query used for filtering
  const [selectedLevels, setSelectedLevels] = useState<(number | 'all')[]>(['all']);
  const [selectedSRS, setSelectedSRS] = useState<(SRSStage | 'all')[]>(['all']);
  const [selectedTypes, setSelectedTypes] = useState<ItemType[]>(['all']);
  const [selectedItem, setSelectedItem] = useState<DashboardItem | KanaItem | null>(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [navigationStack, setNavigationStack] = useState<(DashboardItem | KanaItem)[]>([]);
  const [selectedReading, setSelectedReading] = useState<string>('');
  const [modalContentType, setModalContentType] = useState<'item' | 'reading'>('item');
  const [characterLookupCache, setCharacterLookupCache] = useState<Map<string, DashboardItem | KanaItem>>(new Map());
  const [searchFilter, setSearchFilter] = useState<SearchFilter>('all');
  const [searchScope, setSearchScope] = useState<SearchScope>('learned');
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [lastSync, setLastSync] = useState<Date | null>(null);

  const getSRSName = (stage: number): SRSStage => {
    if (stage === 0) return 'new';
    if (stage >= 1 && stage <= 4) return 'learning';
    if (stage >= 5 && stage <= 6) return 'practicing';
    if (stage === 7) return 'familiar';
    if (stage === 8) return 'known';
    if (stage === 9) return 'mastered';
    return 'new';
  };

  const getSRSColor = (srsName: SRSStage): string => {
    switch (srsName) {
      case 'new': return '#666666';
      case 'learning': return '#ff006e';
      case 'practicing': return '#882d9e';
      case 'familiar': return '#294ddb';
      case 'known': return '#0093d0';
      case 'mastered': return '#00a651';
      default: return '#666666';
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  useEffect(() => {
    const performFilter = async () => {
      await filterItems();
    };
    performFilter();
  }, [items, searchQuery, selectedLevels, selectedSRS, selectedTypes, searchFilter, searchScope]);

  useEffect(() => {
    if (items.length > 0) {
      buildCharacterLookupCache();
    }
  }, [items]);

  useEffect(() => {
    // Monitor network status
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsOnline(state.isConnected === true && state.isInternetReachable === true);
    });

    return () => unsubscribe();
  }, []);

  const loadItems = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Load WaniKani items
      const studyItems = await studyService.loadStudyItems();
      const dashboardItems: DashboardItem[] = studyItems.map(item => ({
        ...item,
        srsName: getSRSName(item.srsStage)
      }));

      // Create kana items for level 0
      const kanaItems: KanaItem[] = [
        ...hiraganaData.map((kana, index) => ({
          id: -(index + 1), // Negative IDs to avoid conflicts
          character: kana.character,
          type: kana.type as 'hiragana' | 'katakana',
          meaning: [kana.romaji],
          reading: [kana.romaji],
          level: 0,
          srsStage: 9, // Consider all kana as "burned" (learned)
          srsName: 'mastered' as SRSStage,
        })),
        ...katakanaData.map((kana, index) => ({
          id: -(index + 101), // Continue negative IDs
          character: kana.character,
          type: kana.type as 'hiragana' | 'katakana',
          meaning: [kana.romaji],
          reading: [kana.romaji],
          level: 0,
          srsStage: 9,
          srsName: 'mastered' as SRSStage,
        }))
      ];

      const allItems = [...kanaItems, ...dashboardItems];
      setItems(allItems);

      // Update online status and last sync time
      setIsOnline(studyService.getOnlineStatus());
      setLastSync(studyService.getLastSyncTime());
    } catch (error) {
      console.error('Error loading dashboard items:', error);
      setError(error instanceof Error ? error.message : 'Failed to load study items. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const filterItems = async () => {
    let filtered = items;

    // Filter by search query with search filter
    if (searchQuery.trim() !== '') {
      const searchLower = searchQuery.toLowerCase();
      filtered = filtered.filter(item => {
        const character = item.character.toLowerCase();
        const meanings = item.meaning.join(' ').toLowerCase();
        const readings = item.reading?.join(' ').toLowerCase() || '';

        switch (searchFilter) {
          case 'characters':
            return character.includes(searchLower);
          case 'meanings':
            return meanings.includes(searchLower);
          case 'readings':
            return readings.includes(searchLower);
          case 'all':
          default:
            return character.includes(searchLower) ||
                   meanings.includes(searchLower) ||
                   readings.includes(searchLower);
        }
      });

      // Handle external search based on searchScope
      if (searchScope === 'external') {
        try {
          const external = await dictionaryService.searchExternal(searchQuery);

          // Filter out items that the user has already learned
          const learnedItemIds = new Set(items.map(item => item.id));
          const nonLearnedExternal = external.filter(extItem => {
            return !learnedItemIds.has(extItem.id);
          });

          const externalDashboard: ExternalDashboardItem[] = nonLearnedExternal.map(item => ({
            ...item,
            srsName: 'new' as SRSStage
          }));
          setExternalItems(externalDashboard);
          filtered = externalDashboard; // Only show external items
        } catch (error) {
          console.warn('External search failed:', error);
          setExternalItems([]);
        }
      } else {
        setExternalItems([]);
        // filtered already contains learned items
      }
    } else {
      setExternalItems([]);
    }

    // Filter by level
    if (!selectedLevels.includes('all')) {
      filtered = filtered.filter(item => selectedLevels.includes(item.level));
    }

    // Filter by SRS stage
    if (!selectedSRS.includes('all')) {
      filtered = filtered.filter(item => selectedSRS.includes(item.srsName));
    }

    // Filter by type
    if (!selectedTypes.includes('all')) {
      filtered = filtered.filter(item => {
        if (selectedTypes.includes('kana') && item.level === 0) return true;
        if (item.level > 0) {
          const studyItem = item as StudyItem;
          return selectedTypes.includes(studyItem.type as ItemType);
        }
        return false;
      });
    }

    setFilteredItems(filtered);
  };

  const getAvailableLevels = (): number[] => {
    const levels = [...new Set(items.map(item => item.level))].sort((a, b) => a - b);
    return levels;
  };

  const renderLevelFilter = () => {
    const levels = getAvailableLevels();

    const handleLevelToggle = (level: number | 'all') => {
      if (level === 'all') {
        setSelectedLevels(['all']);
      } else {
        setSelectedLevels(prev => {
          const newSelection = prev.includes(level)
            ? prev.filter(l => l !== level)
            : [...prev.filter(l => l !== 'all'), level];

          return newSelection.length === 0 ? ['all'] : newSelection;
        });
      }
    };

    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
        <TouchableOpacity
          style={[
            styles.filterButton,
            {
              backgroundColor: selectedLevels.includes('all') ? colors.primary : colors.surface,
              borderColor: colors.border
            }
          ]}
          onPress={() => handleLevelToggle('all')}
        >
          <Text style={[
            styles.filterButtonText,
            { color: selectedLevels.includes('all') ? '#ffffff' : colors.text }
          ]}>
            All
          </Text>
        </TouchableOpacity>

        {levels.map(level => {
          const isSelected = selectedLevels.includes(level);
          return (
            <TouchableOpacity
              key={level}
              style={[
                styles.filterButton,
                {
                  backgroundColor: isSelected ? colors.primary : colors.surface,
                  borderColor: colors.border
                }
              ]}
              onPress={() => handleLevelToggle(level)}
            >
              <Text style={[
                styles.filterButtonText,
                { color: isSelected ? '#ffffff' : colors.text }
              ]}>
                {level === 0 ? 'Kana' : `Level ${level}`}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    );
  };

  const renderSRSFilter = () => {
    const srsStages: (SRSStage | 'all')[] = ['all', 'new', 'learning', 'practicing', 'familiar', 'known', 'mastered'];

    const handleSRSToggle = (stage: SRSStage | 'all') => {
      if (stage === 'all') {
        setSelectedSRS(['all']);
      } else {
        setSelectedSRS(prev => {
          const newSelection = prev.includes(stage)
            ? prev.filter(s => s !== stage)
            : [...prev.filter(s => s !== 'all'), stage];

          return newSelection.length === 0 ? ['all'] : newSelection;
        });
      }
    };

    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
        {srsStages.map(stage => {
          const isSelected = selectedSRS.includes(stage);
          return (
            <TouchableOpacity
              key={stage}
              style={[
                styles.filterButton,
                {
                  backgroundColor: isSelected ?
                    (stage === 'all' ? colors.primary : getSRSColor(stage as SRSStage)) :
                    colors.surface,
                  borderColor: colors.border
                }
              ]}
              onPress={() => handleSRSToggle(stage)}
            >
              <Text style={[
                styles.filterButtonText,
                { color: isSelected ? '#ffffff' : colors.text }
              ]}>
                {stage === 'all' ? 'All Levels' : stage.charAt(0).toUpperCase() + stage.slice(1)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    );
  };

  const renderTypeFilter = () => {
    const types: ItemType[] = ['all', 'kana', 'radical', 'kanji', 'vocabulary'];

    const handleTypeToggle = (type: ItemType) => {
      if (type === 'all') {
        setSelectedTypes(['all']);
      } else {
        setSelectedTypes(prev => {
          const newSelection = prev.includes(type)
            ? prev.filter(t => t !== type)
            : [...prev.filter(t => t !== 'all'), type];

          return newSelection.length === 0 ? ['all'] : newSelection;
        });
      }
    };

    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
        {types.map(type => {
          const isSelected = selectedTypes.includes(type);
          return (
            <TouchableOpacity
              key={type}
              style={[
                styles.filterButton,
                {
                  backgroundColor: isSelected ? colors.primary : colors.surface,
                  borderColor: colors.border
                }
              ]}
              onPress={() => handleTypeToggle(type)}
            >
              <Text style={[
                styles.filterButtonText,
                { color: isSelected ? '#ffffff' : colors.text }
              ]}>
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    );
  };

  const handleItemPress = (item: DashboardItem | KanaItem | ExternalDashboardItem) => {
    // Add current item to navigation stack if modal is already open and showing item content
    if (isModalVisible && selectedItem && modalContentType === 'item') {
      setNavigationStack(prev => [...prev, selectedItem]);
    }

    // Convert external items to StudyItem format for the modal
    if ('isExternal' in item) {
      const convertedItem = dictionaryService.convertToStudyItem(item);
      const dashboardItem: DashboardItem = {
        ...convertedItem,
        srsName: 'new' as SRSStage
      };
      setSelectedItem(dashboardItem);
    } else {
      setSelectedItem(item);
    }

    setModalContentType('item');
    setIsModalVisible(true);
  };

  const handleModalClose = () => {
    setIsModalVisible(false);
    setSelectedItem(null);
    setNavigationStack([]);
    setSelectedReading('');
    setModalContentType('item');
  };

  const handleModalBack = () => {
    if (navigationStack.length > 0) {
      const previousItem = navigationStack[navigationStack.length - 1];
      setNavigationStack(prev => prev.slice(0, -1));
      setSelectedItem(previousItem);
    } else {
      handleModalClose();
    }
  };

  const buildCharacterLookupCache = () => {
    const cache = new Map<string, DashboardItem | KanaItem>();

    // Group items by character
    const characterGroups = new Map<string, (DashboardItem | KanaItem)[]>();
    items.forEach(item => {
      const char = item.character;
      if (!characterGroups.has(char)) {
        characterGroups.set(char, []);
      }
      characterGroups.get(char)!.push(item);
    });

    // For each character, select the best item with priority
    characterGroups.forEach((itemsForChar, char) => {
      if (itemsForChar.length === 1) {
        cache.set(char, itemsForChar[0]);
      } else {
        // Priority: vocabulary > kanji > radical > kana
        const vocabulary = itemsForChar.find(item => item.type === 'vocabulary');
        if (vocabulary) {
          cache.set(char, vocabulary);
          return;
        }

        const kanji = itemsForChar.find(item => item.type === 'kanji');
        if (kanji) {
          cache.set(char, kanji);
          return;
        }

        const radical = itemsForChar.find(item => item.type === 'radical');
        if (radical) {
          cache.set(char, radical);
          return;
        }

        cache.set(char, itemsForChar[0]); // Fallback to first item
      }
    });

    setCharacterLookupCache(cache);
  };

  const findItemByCharacter = (character: string): DashboardItem | KanaItem | null => {
    return characterLookupCache.get(character) || null;
  };

  const findItemById = (id: number): DashboardItem | KanaItem | null => {
    return items.find(item => item.id === id) || null;
  };

  const findItemsUsingThis = (itemId: number): (DashboardItem | KanaItem)[] => {
    return items.filter(item => {
      if (item.level === 0) return false; // Skip kana items as they don't have component_subject_ids
      const studyItem = item as StudyItem;
      return studyItem.component_subject_ids && studyItem.component_subject_ids.includes(itemId);
    });
  };

  const handleCharacterPress = (character: string) => {
    const item = findItemByCharacter(character);
    if (item) {
      handleItemPress(item);
    }
  };

  const handleComponentPress = (component: StudyItem | KanaItem) => {
    // Convert StudyItem to DashboardItem if needed
    if ('srsStage' in component && !('srsName' in component)) {
      const dashboardItem: DashboardItem = {
        ...component,
        srsName: getSRSName(component.srsStage)
      };
      handleItemPress(dashboardItem);
    } else {
      handleItemPress(component as DashboardItem | KanaItem);
    }
  };

  const handleReadingPress = (reading: string) => {
    setSelectedReading(reading);
    setModalContentType('reading');
    // Modal stays open, just changes content type
  };

  const handleReadingModalClose = () => {
    setSelectedReading('');
    setModalContentType('item');
  };

  const getStudyItems = (): StudyItem[] => {
    return items.filter(item => item.level > 0) as StudyItem[];
  };

  const getItemsWithReading = (reading: string): StudyItem[] => {
    return items.filter(item =>
      item.level > 0 &&
      item.reading &&
      item.reading.includes(reading)
    ) as StudyItem[];
  };

  const handleRetry = () => {
    setError(null);
    loadItems();
  };

  const handleSearch = () => {
    setSearchQuery(searchText.trim());
  };

  const renderItem = ({ item }: { item: DashboardItem | KanaItem | ExternalDashboardItem }) => {
    const isKana = item.level === 0;
    const isExternal = 'isExternal' in item;

    return (
      <TouchableOpacity
        style={[styles.itemCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
        onPress={() => handleItemPress(item)}
        activeOpacity={0.7}
      >
        <View style={styles.itemHeader}>
          <Text style={[styles.itemCharacter, { color: colors.text, fontFamily: 'System' }]}>
            {item.character}
          </Text>
          <View style={[styles.srsIndicator, { backgroundColor: isExternal ? '#666666' : getSRSColor(item.srsName) }]}>
            <Text style={styles.srsText}>
              {isExternal ? '🌐' : item.srsName.charAt(0).toUpperCase()}
            </Text>
          </View>
        </View>

        <Text style={[styles.itemMeaning, { color: colors.textSecondary }]}>
          {item.meaning[0]}
        </Text>

        {item.reading && item.reading.length > 0 && !isKana && (
          <Text style={[styles.itemReading, { color: colors.text, fontFamily: 'System' }]}>
            {item.reading[0]}
          </Text>
        )}

        <View style={styles.itemFooter}>
          <Text style={[styles.itemType, { color: colors.textSecondary }]}>
            {isExternal ? `${(item as ExternalDashboardItem).type} (External)` :
             isKana ? (item as KanaItem).type : (item as StudyItem).type}
          </Text>
          <Text style={[styles.itemLevel, { color: colors.primary }]}>
            {item.level === 0 ? 'Kana' : `Lv.${item.level}`}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          Loading dictionary...
        </Text>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <Text style={[styles.errorText, { color: colors.text }]}>⚠️</Text>
        <Text style={[styles.errorTitle, { color: colors.text }]}>Something went wrong</Text>
        <Text style={[styles.errorMessage, { color: colors.textSecondary }]}>{error}</Text>
        <TouchableOpacity
          style={[styles.retryButton, { backgroundColor: colors.primary }]}
          onPress={handleRetry}
        >
          <Text style={styles.retryButtonText}>Try Again</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Dictionary</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {filteredItems.length} items
        </Text>

        {/* Offline Indicator */}
        {!isOnline && (
          <View style={[styles.offlineIndicator, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={styles.offlineIcon}>📴</Text>
            <View>
              <Text style={[styles.offlineText, { color: colors.text }]}>Offline Mode</Text>
              {lastSync && (
                <Text style={[styles.lastSyncText, { color: colors.textSecondary }]}>
                  Last sync: {lastSync.toLocaleDateString()} {lastSync.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
              )}
            </View>
          </View>
        )}
      </View>

      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="Type and press Enter to search..."
          placeholderTextColor={colors.textSecondary}
          value={searchText}
          onChangeText={setSearchText}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
          enablesReturnKeyAutomatically={true}
        />

        {/* Search Scope Selection */}
        {searchQuery.trim() !== '' && (
          <View style={styles.searchScopeContainer}>
            {([
              { key: 'learned', icon: '🎓', label: 'Learned' },
              { key: 'external', icon: '🌐', label: 'External' }
            ] as Array<{key: SearchScope, icon: string, label: string}>).map(scope => (
              <TouchableOpacity
                key={scope.key}
                style={[
                  styles.scopeButton,
                  {
                    backgroundColor: searchScope === scope.key ? colors.primary : colors.background,
                    borderColor: searchScope === scope.key ? colors.primary : colors.border,
                  }
                ]}
                onPress={() => setSearchScope(scope.key)}
              >
                <Text style={[
                  styles.scopeIcon,
                  { color: searchScope === scope.key ? '#ffffff' : colors.text }
                ]}>
                  {scope.icon}
                </Text>
                <Text style={[
                  styles.scopeText,
                  { color: searchScope === scope.key ? '#ffffff' : colors.text }
                ]}>
                  {scope.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {/* Filters */}
      <View style={styles.filtersContainer}>
        <TouchableOpacity
          style={styles.filtersHeader}
          onPress={() => setFiltersExpanded(!filtersExpanded)}
        >
          <Text style={[styles.filtersTitle, { color: colors.text }]}>
            Filters
          </Text>
          <Text style={[styles.filtersToggle, { color: colors.textSecondary }]}>
            {filtersExpanded ? '▼' : '▶'}
          </Text>
        </TouchableOpacity>

        {filtersExpanded && (
          <View style={styles.filtersContent}>
            <Text style={[styles.filterLabel, { color: colors.text }]}>Level:</Text>
            {renderLevelFilter()}

            <Text style={[styles.filterLabel, { color: colors.text }]}>Learning Level:</Text>
            {renderSRSFilter()}

            <Text style={[styles.filterLabel, { color: colors.text }]}>Type:</Text>
            {renderTypeFilter()}
          </View>
        )}
      </View>

      {/* Items Grid */}
      <FlatList
        data={filteredItems}
        renderItem={renderItem}
        keyExtractor={(item) => item.id.toString()}
        numColumns={2}
        contentContainerStyle={styles.itemsContainer}
        showsVerticalScrollIndicator={false}
        columnWrapperStyle={styles.row}
      />

      {/* Unified Detail Modal */}
      <ItemDetailModal
        item={selectedItem}
        visible={isModalVisible}
        onClose={handleModalClose}
        onBack={handleModalBack}
        onCharacterPress={handleCharacterPress}
        onReadingPress={handleReadingPress}
        canGoBack={navigationStack.length > 0}
        findItemById={findItemById}
        onComponentPress={handleComponentPress}
        findItemsUsingThis={findItemsUsingThis}
        contentType={modalContentType}
        selectedReading={selectedReading}
        relatedItems={modalContentType === 'reading' ? getItemsWithReading(selectedReading) : []}
        onReadingModalClose={handleReadingModalClose}
        findItemByCharacter={findItemByCharacter}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    marginBottom: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
  },
  offlineIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  offlineIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  offlineText: {
    fontSize: 14,
    fontWeight: '600',
  },
  lastSyncText: {
    fontSize: 12,
    marginTop: 2,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  errorText: {
    fontSize: 48,
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 32,
    lineHeight: 20,
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  searchContainer: {
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 20,
    paddingHorizontal: 15,
  },
  searchInput: {
    paddingVertical: 12,
    fontSize: 16,
  },
  searchScopeContainer: {
    flexDirection: 'row',
    marginTop: 10,
    marginBottom: 5,
    gap: 8,
  },
  scopeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  scopeIcon: {
    fontSize: 16,
  },
  scopeText: {
    fontSize: 14,
    fontWeight: '500',
  },
  filtersContainer: {
    marginBottom: 20,
  },
  filtersHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  filtersTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  filtersToggle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  filtersContent: {
    paddingTop: 10,
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 10,
  },
  filterScroll: {
    marginBottom: 10,
  },
  filterButton: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  itemsContainer: {
    paddingBottom: 20,
  },
  row: {
    justifyContent: 'space-between',
  },
  itemCard: {
    flex: 1,
    margin: 5,
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 120,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  itemCharacter: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  itemCharacterContainer: {
    flex: 1,
  },
  srsIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  srsText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  itemMeaning: {
    fontSize: 14,
    marginBottom: 4,
  },
  itemReading: {
    fontSize: 16,
    marginBottom: 8,
  },
  itemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 'auto',
  },
  itemType: {
    fontSize: 12,
    textTransform: 'capitalize',
  },
  itemLevel: {
    fontSize: 12,
    fontWeight: '600',
  },
});