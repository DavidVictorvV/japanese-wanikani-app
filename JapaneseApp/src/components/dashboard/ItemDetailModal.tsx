import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { StudyItem } from '../../types';
import { ClickableText } from './ClickableText';

interface KanaItem {
  id: number;
  character: string;
  type: 'hiragana' | 'katakana';
  meaning: string[];
  reading?: string[];
  level: number;
  srsStage: number;
  srsName: string;
}

interface ItemDetailModalProps {
  item: StudyItem | KanaItem | null;
  visible: boolean;
  onClose: () => void;
  onBack?: () => void;
  onCharacterPress?: (character: string) => void;
  onReadingPress?: (reading: string) => void;
  canGoBack?: boolean;
  findItemById?: (id: number) => StudyItem | KanaItem | null;
  onComponentPress?: (component: StudyItem | KanaItem) => void;
  findItemsUsingThis?: (itemId: number) => (StudyItem | KanaItem)[];
  contentType?: 'item' | 'reading';
  selectedReading?: string;
  relatedItems?: StudyItem[];
  onReadingModalClose?: () => void;
  findItemByCharacter?: (character: string) => StudyItem | KanaItem | null;
}

export const ItemDetailModal: React.FC<ItemDetailModalProps> = ({
  item,
  visible,
  onClose,
  onBack,
  onCharacterPress,
  onReadingPress,
  canGoBack = false,
  findItemById,
  onComponentPress,
  findItemsUsingThis,
  contentType = 'item',
  selectedReading,
  relatedItems = [],
  onReadingModalClose,
  findItemByCharacter,
}) => {
  const { colors } = useTheme();

  if (!item) return null;

  const isKana = item.level === 0;
  const studyItem = item as StudyItem;

  // Helper function to get SRS name from stage
  const getSRSName = (stage: number): string => {
    if (stage === 0) return 'new';
    if (stage >= 1 && stage <= 3) return 'learning';
    if (stage >= 4 && stage <= 5) return 'practicing';
    if (stage >= 6 && stage <= 7) return 'familiar';
    if (stage === 8) return 'known';
    if (stage === 9) return 'mastered';
    return 'new';
  };

  // Get srsName - either from item directly or compute it
  const srsName = 'srsName' in item ? item.srsName : getSRSName(item.srsStage);

  const getSRSColor = (srsNameValue: string): string => {
    switch (srsNameValue) {
      case 'new': return '#666666';
      case 'learning': return '#ff006e';
      case 'practicing': return '#882d9e';
      case 'familiar': return '#294ddb';
      case 'known': return '#0093d0';
      case 'mastered': return '#00a651';
      default: return '#666666';
    }
  };

  const getSRSDescription = (srsName: string): string => {
    switch (srsName) {
      case 'new': return 'Just starting out';
      case 'learning': return 'Learning - appears frequently';
      case 'practicing': return 'Getting it - appears less often';
      case 'familiar': return 'Getting familiar - appears rarely';
      case 'known': return 'Well known - appears very rarely';
      case 'mastered': return 'Fully mastered - no more reviews';
      default: return 'Unknown status';
    }
  };

  const getSRSLevel = (srsName: string): number => {
    switch (srsName) {
      case 'new': return 1;
      case 'learning': return 2;
      case 'practicing': return 3;
      case 'familiar': return 4;
      case 'known': return 5;
      case 'mastered': return 6;
      default: return 1;
    }
  };

  const renderSRSBars = (currentLevel: number, color: string) => {
    const totalBars = 6;
    return (
      <View style={styles.srsBarsContainer}>
        {Array.from({ length: totalBars }, (_, index) => (
          <View
            key={index}
            style={[
              styles.srsBar,
              {
                height: 4 + (index * 2), // Increasing height like WiFi bars
                backgroundColor: index < currentLevel ? color : '#e0e0e0',
              }
            ]}
          />
        ))}
      </View>
    );
  };

  const cleanMnemonicText = (text: string): string => {
    return text
      // Remove HTML tags like <vocabulary>, <kanji>, <radical>, etc.
      .replace(/<[^>]*>/g, '')
      // Clean up any double spaces that might result
      .replace(/\s+/g, ' ')
      // Trim whitespace
      .trim();
  };

  const renderReadingContent = () => {
    if (!selectedReading) return null;

    return (
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Reading Display */}
        <View style={[styles.characterSection, { backgroundColor: colors.surface }]}>
          <Text style={[styles.character, { color: colors.text, fontFamily: 'System' }]}>
            {selectedReading}
          </Text>
          <View style={styles.characterMeta}>
            <Text style={[styles.itemType, { color: colors.textSecondary }]}>
              Reading
            </Text>
          </View>
        </View>

        {/* Related Items */}
        {relatedItems.length > 0 && (
          <View style={[styles.section, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Items with this reading
            </Text>
            <View style={styles.componentsContainer}>
              {relatedItems.map((relatedItem) => (
                <TouchableOpacity
                  key={relatedItem.id}
                  style={[styles.componentItem, { backgroundColor: colors.background, borderColor: colors.border }]}
                  onPress={() => {
                    if (onComponentPress) {
                      onComponentPress(relatedItem);
                    } else {
                      onCharacterPress?.(relatedItem.character);
                    }
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.componentCharacter, { color: colors.text, fontFamily: 'System' }]}>
                    {relatedItem.character}
                  </Text>
                  <Text style={[styles.componentMeaning, { color: colors.textSecondary }]}>
                    {relatedItem.meaning[0]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <View style={styles.headerLeft}>
            {canGoBack && onBack && (
              <TouchableOpacity
                style={[styles.backButton, { backgroundColor: colors.surface }]}
                onPress={onBack}
              >
                <Text style={[styles.backButtonText, { color: colors.text }]}>‹</Text>
              </TouchableOpacity>
            )}
            {contentType === 'reading' && onReadingModalClose && (
              <TouchableOpacity
                style={[styles.backButton, { backgroundColor: colors.surface }]}
                onPress={onReadingModalClose}
              >
                <Text style={[styles.backButtonText, { color: colors.text }]}>‹</Text>
              </TouchableOpacity>
            )}
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              {contentType === 'reading' ? 'Reading Details' : 'Item Details'}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.closeButton, { backgroundColor: colors.surface }]}
            onPress={onClose}
          >
            <Text style={[styles.closeButtonText, { color: colors.text }]}>✕</Text>
          </TouchableOpacity>
        </View>

        {contentType === 'reading' ? renderReadingContent() : (
          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Character Display */}
            <View style={[styles.characterSection, { backgroundColor: colors.surface }]}>
              <ClickableText
                text={item.character}
                onCharacterPress={onCharacterPress}
                style={[styles.character, { color: colors.text, fontFamily: 'System' }]}
                containerStyle={styles.characterContainer}
                currentCharacter={item.character}
              />
              <View style={styles.characterMeta}>
                <View style={[styles.srsIndicator, { backgroundColor: getSRSColor(srsName) }]}>
                  <Text style={styles.srsText}>
                    {srsName.charAt(0).toUpperCase() + srsName.slice(1)}
                  </Text>
                </View>
                <Text style={[styles.itemType, { color: colors.textSecondary }]}>
                  {isKana ? (item as KanaItem).type : studyItem.type} • Level {item.level === 0 ? 'Kana' : item.level}
                </Text>
              </View>
            </View>

          {/* Characters Used (for vocabulary) */}
          {!isKana && item.type === 'vocabulary' && (
            <View style={[styles.section, { backgroundColor: colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Characters Used
              </Text>
              <View style={styles.componentsContainer}>
                {item.character.split('').map((char, index) => {
                  // Check if character is Japanese (hiragana, katakana, kanji)
                  const isJapaneseChar = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/.test(char);
                  if (!isJapaneseChar) return null;

                  // Find the character using optimized lookup
                  const matchingItems = findItemByCharacter ? findItemByCharacter(char) : null;

                  return (
                    <TouchableOpacity
                      key={index}
                      style={[styles.componentItem, { backgroundColor: colors.background, borderColor: colors.border }]}
                      onPress={() => {
                        if (matchingItems && onComponentPress) {
                          onComponentPress(matchingItems);
                        } else {
                          onCharacterPress?.(char);
                        }
                      }}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.componentCharacter, { color: colors.text, fontFamily: 'System' }]}>
                        {char}
                      </Text>
                      <Text style={[styles.componentMeaning, { color: colors.textSecondary }]}>
                        {matchingItems ? matchingItems.meaning[0] : char}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {/* Radicals Used (for kanji) */}
          {!isKana && item.type === 'kanji' && studyItem.component_subject_ids && studyItem.component_subject_ids.length > 0 && findItemById && (
            <View style={[styles.section, { backgroundColor: colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Radicals Used
              </Text>
              <View style={styles.componentsContainer}>
                {studyItem.component_subject_ids.map((componentId) => {
                  const component = findItemById(componentId);
                  if (!component) return null;
                  return (
                    <TouchableOpacity
                      key={componentId}
                      style={[styles.componentItem, { backgroundColor: colors.background, borderColor: colors.border }]}
                      onPress={() => {
                        if (onComponentPress) {
                          onComponentPress(component);
                        } else {
                          onCharacterPress?.(component.character);
                        }
                      }}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.componentCharacter, { color: colors.text, fontFamily: 'System' }]}>
                        {component.character}
                      </Text>
                      <Text style={[styles.componentMeaning, { color: colors.textSecondary }]}>
                        {component.meaning[0]}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {/* Used In Kanji (for radicals) */}
          {!isKana && item.type === 'radical' && ((studyItem.amalgamation_subject_ids?.length ?? 0) > 0 || (findItemsUsingThis && findItemsUsingThis(item.id).length > 0)) && (
            <View style={[styles.section, { backgroundColor: colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Used In Kanji
              </Text>
              <View style={styles.componentsContainer}>
                {/* First try to use WaniKani's amalgamation_subject_ids */}
                {studyItem.amalgamation_subject_ids && studyItem.amalgamation_subject_ids.length > 0 ? (
                  studyItem.amalgamation_subject_ids.slice(0, 10).map((kanjiId) => {
                    const kanjiItem = findItemById ? findItemById(kanjiId) : null;
                    if (!kanjiItem || kanjiItem.type !== 'kanji') return null;
                    return (
                      <TouchableOpacity
                        key={kanjiId}
                        style={[styles.componentItem, { backgroundColor: colors.background, borderColor: colors.border }]}
                        onPress={() => {
                          if (onComponentPress) {
                            onComponentPress(kanjiItem);
                          } else {
                            onCharacterPress?.(kanjiItem.character);
                          }
                        }}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.componentCharacter, { color: colors.text, fontFamily: 'System' }]}>
                          {kanjiItem.character}
                        </Text>
                        <Text style={[styles.componentMeaning, { color: colors.textSecondary }]}>
                          {kanjiItem.meaning[0]}
                        </Text>
                      </TouchableOpacity>
                    );
                  })
                ) : (
                  /* Fallback to custom search function for local items */
                  findItemsUsingThis && findItemsUsingThis(item.id)
                    .filter(usedItem => usedItem.type === 'kanji')
                    .slice(0, 10)
                    .map((usedItem) => (
                      <TouchableOpacity
                        key={usedItem.id}
                        style={[styles.componentItem, { backgroundColor: colors.background, borderColor: colors.border }]}
                        onPress={() => {
                          if (onComponentPress) {
                            onComponentPress(usedItem);
                          } else {
                            onCharacterPress?.(usedItem.character);
                          }
                        }}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.componentCharacter, { color: colors.text, fontFamily: 'System' }]}>
                          {usedItem.character}
                        </Text>
                        <Text style={[styles.componentMeaning, { color: colors.textSecondary }]}>
                          {usedItem.meaning[0]}
                        </Text>
                      </TouchableOpacity>
                    ))
                )}
              </View>
            </View>
          )}

          {/* Used In Vocabulary (for kanji) */}
          {!isKana && item.type === 'kanji' && ((studyItem.amalgamation_subject_ids?.length ?? 0) > 0 || (findItemsUsingThis && findItemsUsingThis(item.id).length > 0)) && (
            <View style={[styles.section, { backgroundColor: colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Used In Vocabulary
              </Text>
              <View style={styles.componentsContainer}>
                {/* First try to use WaniKani's amalgamation_subject_ids */}
                {studyItem.amalgamation_subject_ids && studyItem.amalgamation_subject_ids.length > 0 ? (
                  studyItem.amalgamation_subject_ids.slice(0, 10).map((vocabId) => {
                    const vocabItem = findItemById ? findItemById(vocabId) : null;
                    if (!vocabItem || vocabItem.type !== 'vocabulary') return null;
                    return (
                      <TouchableOpacity
                        key={vocabId}
                        style={[styles.componentItem, { backgroundColor: colors.background, borderColor: colors.border }]}
                        onPress={() => {
                          if (onComponentPress) {
                            onComponentPress(vocabItem);
                          } else {
                            onCharacterPress?.(vocabItem.character);
                          }
                        }}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.componentCharacter, { color: colors.text, fontFamily: 'System' }]}>
                          {vocabItem.character}
                        </Text>
                        <Text style={[styles.componentMeaning, { color: colors.textSecondary }]}>
                          {vocabItem.meaning[0]}
                        </Text>
                      </TouchableOpacity>
                    );
                  })
                ) : (
                  /* Fallback to custom search function for local items */
                  findItemsUsingThis && findItemsUsingThis(item.id)
                    .filter(usedItem => usedItem.type === 'vocabulary')
                    .slice(0, 10)
                    .map((usedItem) => (
                      <TouchableOpacity
                        key={usedItem.id}
                        style={[styles.componentItem, { backgroundColor: colors.background, borderColor: colors.border }]}
                        onPress={() => {
                          if (onComponentPress) {
                            onComponentPress(usedItem);
                          } else {
                            onCharacterPress?.(usedItem.character);
                          }
                        }}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.componentCharacter, { color: colors.text, fontFamily: 'System' }]}>
                          {usedItem.character}
                        </Text>
                        <Text style={[styles.componentMeaning, { color: colors.textSecondary }]}>
                          {usedItem.meaning[0]}
                        </Text>
                      </TouchableOpacity>
                    ))
                )}
              </View>
            </View>
          )}

          {/* Learning Progress */}
          <View style={[styles.section, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Learning Progress
            </Text>
            <View style={styles.srsProgress}>
              <View style={styles.srsHeader}>
                <Text style={[styles.srsStatus, { color: getSRSColor(srsName) }]}>
                  {srsName.charAt(0).toUpperCase() + srsName.slice(1)}
                </Text>
                {renderSRSBars(getSRSLevel(srsName), getSRSColor(srsName))}
              </View>
              <Text style={[styles.srsDescription, { color: colors.textSecondary }]}>
                {getSRSDescription(srsName)}
              </Text>
            </View>
          </View>

          {/* Meanings */}
          <View style={[styles.section, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Meaning{item.meaning.length > 1 ? 's' : ''}
            </Text>
            <View style={styles.meaningsContainer}>
              {item.meaning.map((meaning, index) => (
                <View
                  key={index}
                  style={[
                    styles.meaningTag,
                    {
                      backgroundColor: index === 0 ? colors.primary + '20' : colors.background,
                      borderColor: index === 0 ? colors.primary : colors.border,
                    }
                  ]}
                >
                  <Text style={[
                    styles.meaningText,
                    { color: index === 0 ? colors.primary : colors.text }
                  ]}>
                    {meaning}
                    {index === 0 && ' (primary)'}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Readings (if not kana) */}
          {!isKana && item.reading && item.reading.length > 0 && (
            <View style={[styles.section, { backgroundColor: colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Reading{item.reading.length > 1 ? 's' : ''}
              </Text>
              <View style={styles.readingsContainer}>
                {item.reading.map((reading, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.readingTag,
                      {
                        backgroundColor: index === 0 ? colors.success + '20' : colors.background,
                        borderColor: index === 0 ? colors.success : colors.border,
                      }
                    ]}
                    onPress={() => onReadingPress?.(reading)}
                    activeOpacity={0.7}
                  >
                    <Text style={[
                      styles.readingText,
                      {
                        color: index === 0 ? colors.success : colors.text,
                        fontFamily: 'System'
                      }
                    ]}>
                      {reading}
                      {index === 0 && ' (primary)'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Mnemonics */}
          {!isKana && studyItem.meaning_mnemonic && (
            <View style={[styles.section, { backgroundColor: colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Meaning Mnemonic
              </Text>
              <Text style={[styles.mnemonicText, { color: colors.text }]}>
                {cleanMnemonicText(studyItem.meaning_mnemonic)}
              </Text>
            </View>
          )}

          {!isKana && studyItem.reading_mnemonic && (
            <View style={[styles.section, { backgroundColor: colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Reading Mnemonic
              </Text>
              <Text style={[styles.mnemonicText, { color: colors.text }]}>
                {cleanMnemonicText(studyItem.reading_mnemonic)}
              </Text>
            </View>
          )}

          {/* Parts of Speech */}
          {!isKana && studyItem.parts_of_speech && studyItem.parts_of_speech.length > 0 && (
            <View style={[styles.section, { backgroundColor: colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Parts of Speech
              </Text>
              <View style={styles.partsOfSpeechContainer}>
                {studyItem.parts_of_speech.map((part, index) => (
                  <View
                    key={index}
                    style={[styles.partOfSpeechTag, { backgroundColor: colors.background, borderColor: colors.border }]}
                  >
                    <Text style={[styles.partOfSpeechText, { color: colors.text }]}>
                      {part}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Context Sentences */}
          {!isKana && studyItem.context_sentences && studyItem.context_sentences.length > 0 && (
            <View style={[styles.section, { backgroundColor: colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Example Sentences
              </Text>
              {studyItem.context_sentences.slice(0, 3).map((sentence, index) => (
                <View key={index} style={styles.sentenceContainer}>
                  <ClickableText
                    text={sentence.ja}
                    onCharacterPress={onCharacterPress}
                    style={[styles.sentenceJapanese, { color: colors.text, fontFamily: 'System' }]}
                    currentCharacter={item.character}
                  />
                  <Text style={[styles.sentenceEnglish, { color: colors.textSecondary }]}>
                    {sentence.en}
                  </Text>
                </View>
              ))}
            </View>
          )}
          </ScrollView>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  backButtonText: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  characterSection: {
    padding: 25,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  character: {
    fontSize: 70,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  characterContainer: {
    justifyContent: 'center',
  },
  characterMeta: {
    alignItems: 'center',
    gap: 10,
  },
  srsIndicator: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  srsText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  itemType: {
    fontSize: 16,
    textTransform: 'capitalize',
  },
  section: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  srsProgress: {
    alignItems: 'center',
  },
  srsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 8,
  },
  srsStatus: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  srsDescription: {
    fontSize: 14,
    textAlign: 'center',
  },
  srsBarsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
  },
  srsBar: {
    width: 4,
    borderRadius: 1,
  },
  meaningsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  meaningTag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    borderWidth: 1,
  },
  meaningText: {
    fontSize: 14,
    fontWeight: '500',
  },
  readingsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  readingTag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    borderWidth: 1,
  },
  readingText: {
    fontSize: 16,
    fontWeight: '500',
  },
  mnemonicText: {
    fontSize: 16,
    lineHeight: 24,
  },
  partsOfSpeechContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  partOfSpeechTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  partOfSpeechText: {
    fontSize: 12,
    fontWeight: '500',
  },
  componentsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  componentItem: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    minWidth: 60,
  },
  componentCharacter: {
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'center',
  },
  componentMeaning: {
    fontSize: 10,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 2,
  },
  allKanjiText: {
    fontSize: 24,
    fontWeight: '600',
  },
  individualKanji: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginHorizontal: 2,
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 24,
    fontWeight: '600',
  },
  sentenceContainer: {
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  sentenceJapanese: {
    fontSize: 18,
    marginBottom: 6,
    lineHeight: 26,
  },
  sentenceEnglish: {
    fontSize: 15,
    lineHeight: 20,
    fontStyle: 'italic',
  },
});