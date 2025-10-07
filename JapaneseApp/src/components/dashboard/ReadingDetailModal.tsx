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

interface ReadingDetailModalProps {
  reading: string;
  relatedItems: StudyItem[];
  visible: boolean;
  onClose: () => void;
  onBack?: () => void;
  onCharacterPress?: (character: string) => void;
  canGoBack?: boolean;
}

export const ReadingDetailModal: React.FC<ReadingDetailModalProps> = ({
  reading,
  relatedItems,
  visible,
  onClose,
  onBack,
  onCharacterPress,
  canGoBack = false,
}) => {
  const { colors } = useTheme();

  const getReadingType = (reading: string): string => {
    // Check if it's hiragana (kun reading)
    if (/^[\u3040-\u309F]+$/.test(reading)) {
      return 'Kun Reading (Japanese)';
    }
    // Check if it's katakana (on reading)
    if (/^[\u30A0-\u30FF]+$/.test(reading)) {
      return 'On Reading (Chinese)';
    }
    // Check if it's romaji
    if (/^[a-zA-Z\s]+$/.test(reading)) {
      return 'Romaji';
    }
    return 'Reading';
  };

  const getExampleWords = () => {
    return relatedItems.filter(item =>
      item.reading?.some(r => r.includes(reading)) ||
      item.character.includes(reading)
    ).slice(0, 10);
  };

  const exampleWords = getExampleWords();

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
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              Reading Details
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.closeButton, { backgroundColor: colors.surface }]}
            onPress={onClose}
          >
            <Text style={[styles.closeButtonText, { color: colors.text }]}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Reading Display */}
          <View style={[styles.readingSection, { backgroundColor: colors.surface }]}>
            <ClickableText
              text={reading}
              onCharacterPress={onCharacterPress}
              style={[styles.readingCharacter, { color: colors.text, fontFamily: 'System' }]}
              containerStyle={styles.readingContainer}
            />
            <Text style={[styles.readingType, { color: colors.textSecondary }]}>
              {getReadingType(reading)}
            </Text>
          </View>

          {/* Usage Information */}
          <View style={[styles.section, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Reading Information
            </Text>
            <Text style={[styles.infoText, { color: colors.text }]}>
              This reading appears in {exampleWords.length} item{exampleWords.length !== 1 ? 's' : ''} in your collection.
            </Text>
          </View>

          {/* Example Words */}
          {exampleWords.length > 0 && (
            <View style={[styles.section, { backgroundColor: colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Words using this reading
              </Text>
              <View style={styles.exampleWordsContainer}>
                {exampleWords.map((item, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[styles.exampleWordCard, { backgroundColor: colors.background, borderColor: colors.border }]}
                    onPress={() => onCharacterPress?.(item.character)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.exampleCharacter, { color: colors.text, fontFamily: 'System' }]}>
                      {item.character}
                    </Text>
                    <Text style={[styles.exampleMeaning, { color: colors.textSecondary }]}>
                      {item.meaning[0]}
                    </Text>
                    {item.reading && (
                      <Text style={[styles.exampleReading, { color: colors.text, fontFamily: 'System' }]}>
                        {item.reading[0]}
                      </Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Reading Explanation */}
          <View style={[styles.section, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              About this reading
            </Text>
            <Text style={[styles.explanationText, { color: colors.text }]}>
              {/^[\u3040-\u309F]+$/.test(reading) &&
                "This is a kun reading (訓読み), the native Japanese pronunciation of the character. Kun readings are typically used when the kanji appears alone or in native Japanese compound words."
              }
              {/^[\u30A0-\u30FF]+$/.test(reading) &&
                "This is an on reading (音読み), derived from the original Chinese pronunciation. On readings are typically used in compound words with other kanji."
              }
              {/^[a-zA-Z\s]+$/.test(reading) &&
                "This is the romaji representation of the Japanese characters, showing how they are pronounced using Latin letters."
              }
              {!(/^[\u3040-\u309F]+$/.test(reading) || /^[\u30A0-\u30FF]+$/.test(reading) || /^[a-zA-Z\s]+$/.test(reading)) &&
                "This reading represents the pronunciation of the associated Japanese characters."
              }
            </Text>
          </View>
        </ScrollView>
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
  readingSection: {
    padding: 25,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  readingCharacter: {
    fontSize: 80,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  readingContainer: {
    justifyContent: 'center',
  },
  readingType: {
    fontSize: 16,
    textAlign: 'center',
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
  infoText: {
    fontSize: 16,
    lineHeight: 24,
  },
  explanationText: {
    fontSize: 16,
    lineHeight: 24,
  },
  exampleWordsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  exampleWordCard: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 80,
    alignItems: 'center',
  },
  exampleCharacter: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  exampleMeaning: {
    fontSize: 12,
    marginBottom: 2,
    textAlign: 'center',
  },
  exampleReading: {
    fontSize: 14,
  },
});