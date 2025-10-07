import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { StudyItem } from '../../types';
import { studyService } from '../../services/studyService';

interface LessonCardProps {
  item: StudyItem;
  onComplete: () => void;
  isLastItem?: boolean; // Whether this is the last item in the lesson sequence
  isFirstItem?: boolean; // Whether this is the first item in the lesson sequence
  onComponentClick?: (componentId: number) => void; // Handle clicking on components
  onPrevious?: () => void; // Handle going to previous lesson item
  key?: string | number; // Force re-render when item changes
}

const cleanMnemonicText = (text: string): string => {
  return text
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
};

export const LessonCard: React.FC<LessonCardProps> = ({
  item,
  onComplete,
  isLastItem = false,
  isFirstItem = false,
  onComponentClick,
  onPrevious,
}) => {
  const { colors } = useTheme();
  type SectionType = 'components' | 'meaning' | 'reading' | 'context';
  const [currentSection, setCurrentSection] = useState<SectionType>('meaning');
  const [componentItems, setComponentItems] = useState<StudyItem[]>([]);

  // Load component items when item changes
  useEffect(() => {
    const loadComponents = async () => {
      if (item.component_subject_ids && item.component_subject_ids.length > 0) {
        try {
          const allItems = await studyService.loadStudyItems();
          const components = allItems.filter(studyItem =>
            item.component_subject_ids!.includes(studyItem.id)
          );
          setComponentItems(components);
        } catch (error) {
          console.error('Error loading component items:', error);
          setComponentItems([]);
        }
      } else {
        setComponentItems([]);
      }
    };

    loadComponents();
  }, [item.id, item.component_subject_ids]);

  // Reset to first available section when item changes
  useEffect(() => {
    // Always start with the first available section
    const firstSection: SectionType =
      (item.type === 'kanji' && item.component_subject_ids && item.component_subject_ids.length > 0) ? 'components' :
      (item.type === 'vocabulary' && item.component_subject_ids && item.component_subject_ids.length > 0) ? 'components' :
      'meaning';

    setCurrentSection(firstSection);
  }, [item.id, item.component_subject_ids, item.type]);

  const renderComponents = () => (
    <ScrollView contentContainerStyle={styles.sectionContent}>
      <View style={styles.characterContainer}>
        <Text style={[styles.character, { color: colors.text, fontFamily: 'System' }]}>
          {item.character}
        </Text>
        <Text style={[styles.type, { color: colors.textSecondary }]}>
          {item.type}
        </Text>
      </View>

      <View style={[styles.infoBox, { backgroundColor: colors.surface }]}>
        <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>
          {item.type === 'kanji' ? 'Radicals' : 'Kanji'} Used
        </Text>
        <View style={styles.componentGrid}>
          {componentItems.map((component) => (
            <TouchableOpacity
              key={component.id}
              style={[styles.componentItem, { backgroundColor: colors.primary + '20', borderColor: colors.primary }]}
              onPress={() => onComponentClick?.(component.id)}
            >
              <Text style={[styles.componentCharacter, { color: colors.text, fontFamily: 'System' }]}>
                {component.character}
              </Text>
              <Text style={[styles.componentMeaning, { color: colors.textSecondary }]}>
                {component.meaning[0]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </ScrollView>
  );


  const renderMeaning = () => (
    <ScrollView contentContainerStyle={styles.sectionContent}>
      <View style={styles.characterContainer}>
        <Text style={[styles.character, { color: colors.text, fontFamily: 'System' }]}>
          {item.character}
        </Text>
        <Text style={[styles.meaningText, { color: colors.primary }]}>
          {item.meaning[0]}
        </Text>
      </View>

      {item.meaning_mnemonic && (
        <View style={[styles.mnemonicBox, { backgroundColor: colors.surface }]}>
          <Text style={[styles.mnemonicLabel, { color: colors.textSecondary }]}>
            Meaning Mnemonic
          </Text>
          <Text style={[styles.mnemonicText, { color: colors.text }]}>
            {cleanMnemonicText(item.meaning_mnemonic)}
          </Text>
        </View>
      )}

      {item.meaning.length > 1 && (
        <View style={[styles.infoBox, { backgroundColor: colors.surface }]}>
          <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>
            Alternative Meanings
          </Text>
          <Text style={[styles.infoText, { color: colors.text }]}>
            {item.meaning.slice(1).join(', ')}
          </Text>
        </View>
      )}
    </ScrollView>
  );

  const renderReading = () => {
    return (
      <ScrollView contentContainerStyle={styles.sectionContent}>
        <View style={styles.characterContainer}>
          <Text style={[styles.character, { color: colors.text, fontFamily: 'System' }]}>
            {item.character}
          </Text>
          <Text style={[styles.type, { color: colors.textSecondary }]}>
            {item.type}
          </Text>
        </View>

        {item.type === 'radical' || !item.reading || item.reading.length === 0 ? (
          <View style={[styles.infoBox, { backgroundColor: colors.surface }]}>
            <Text style={[styles.noReadingText, { color: colors.textSecondary }]}>
              Radicals don&apos;t have readings.
            </Text>
          </View>
        ) : (
          <>
            <View style={[styles.readingBox, { backgroundColor: colors.success + '20', borderColor: colors.success }]}>
              <Text style={[styles.readingLabel, { color: colors.success }]}>
                Primary Reading
              </Text>
              <Text style={[styles.readingText, { color: colors.text, fontFamily: 'System' }]}>
                {item.reading[0]}
              </Text>
            </View>

            {item.reading_mnemonic && (
              <View style={[styles.mnemonicBox, { backgroundColor: colors.surface }]}>
                <Text style={[styles.mnemonicLabel, { color: colors.textSecondary }]}>
                  Reading Mnemonic
                </Text>
                <Text style={[styles.mnemonicText, { color: colors.text }]}>
                  {cleanMnemonicText(item.reading_mnemonic)}
                </Text>
              </View>
            )}

            {item.reading.length > 1 && (
              <View style={[styles.infoBox, { backgroundColor: colors.surface }]}>
                <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>
                  Alternative Readings
                </Text>
                <Text style={[styles.infoText, { color: colors.text, fontFamily: 'System' }]}>
                  {item.reading.slice(1).join(', ')}
                </Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    );
  };

  const renderContext = () => {
    return (
      <ScrollView contentContainerStyle={styles.sectionContent}>
        <View style={styles.characterContainer}>
          <Text style={[styles.character, { color: colors.text, fontFamily: 'System' }]}>
            {item.character}
          </Text>
          <Text style={[styles.type, { color: colors.textSecondary }]}>
            {item.type}
          </Text>
        </View>

        {item.context_sentences && item.context_sentences.length > 0 ? (
          <>
            <Text style={[styles.examplesTitle, { color: colors.text }]}>
              Context Sentences
            </Text>
            {item.context_sentences.map((sentence, index) => (
              <View key={index} style={[styles.sentenceBox, { backgroundColor: colors.surface }]}>
                <Text style={[styles.sentenceJapanese, { color: colors.text, fontFamily: 'System' }]}>
                  {sentence.ja}
                </Text>
                <Text style={[styles.sentenceEnglish, { color: colors.textSecondary }]}>
                  {sentence.en}
                </Text>
              </View>
            ))}
          </>
        ) : (
          <View style={[styles.infoBox, { backgroundColor: colors.surface }]}>
            <Text style={[styles.noExamplesText, { color: colors.textSecondary }]}>
              No context sentences available.
            </Text>
          </View>
        )}
      </ScrollView>
    );
  };

  const sections = [
    // Show components first for kanji and vocabulary
    ...(item.type === 'kanji' && item.component_subject_ids && item.component_subject_ids.length > 0 ?
        [{ key: 'components', label: 'Radicals' }] : []),
    ...(item.type === 'vocabulary' && item.component_subject_ids && item.component_subject_ids.length > 0 ?
        [{ key: 'components', label: 'Kanji' }] : []),
    { key: 'meaning', label: 'Meaning' },
    { key: 'reading', label: 'Reading' }, // Always show reading tab
    { key: 'context', label: 'Context' }, // Always show context tab
  ];

  const currentIndex = sections.findIndex(s => s.key === currentSection);
  const validIndex = currentIndex >= 0 ? currentIndex : 0; // Fallback to first section if not found
  const isLastSection = validIndex === sections.length - 1;
  const showStartQuiz = isLastItem && isLastSection;


  const handleNext = () => {
    if (isLastSection) {
      onComplete();
    } else if (validIndex + 1 < sections.length) {
      setCurrentSection(sections[validIndex + 1].key as SectionType);
    }
  };

  const handlePrevious = () => {
    if (validIndex > 0) {
      setCurrentSection(sections[validIndex - 1].key as SectionType);
    } else if (!isFirstItem && onPrevious) {
      // Go to previous lesson item if at first section and not first item
      onPrevious();
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Progress indicator */}
      <View style={styles.progressContainer}>
        {sections.map((section, index) => (
          <View
            key={section.key}
            style={[
              styles.progressDot,
              {
                backgroundColor: index <= validIndex ? colors.primary : colors.border
              }
            ]}
          />
        ))}
      </View>

      {/* Section tabs */}
      <View style={styles.tabContainer}>
        {sections.map((section) => (
          <TouchableOpacity
            key={section.key}
            style={[
              styles.tab,
              {
                backgroundColor: section.key === currentSection ? colors.primary : 'transparent',
                borderColor: colors.border
              }
            ]}
            onPress={() => setCurrentSection(section.key as SectionType)}
          >
            <Text style={[
              styles.tabText,
              {
                color: section.key === currentSection ? '#ffffff' : colors.text
              }
            ]}>
              {section.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Content */}
      <View style={styles.contentContainer}>
        {currentSection === 'components' && renderComponents()}
        {currentSection === 'meaning' && renderMeaning()}
        {currentSection === 'reading' && renderReading()}
        {currentSection === 'context' && renderContext()}
      </View>

      {/* Navigation */}
      <View style={styles.navigationContainer}>
        <TouchableOpacity
          style={[
            styles.navButton,
            {
              backgroundColor: (validIndex > 0 || (!isFirstItem && onPrevious)) ? colors.textSecondary : colors.border,
              opacity: (validIndex > 0 || (!isFirstItem && onPrevious)) ? 1 : 0.5
            }
          ]}
          onPress={handlePrevious}
          disabled={validIndex === 0 && (isFirstItem || !onPrevious)}
        >
          <Text style={styles.navButtonText}>Previous</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navButton, { backgroundColor: colors.primary }]}
          onPress={handleNext}
        >
          <Text style={styles.navButtonText}>
            {showStartQuiz ? 'Start Quiz' : 'Next'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 20,
    gap: 8,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  tabContainer: {
    flexDirection: 'row',
    marginBottom: 20,
    borderRadius: 8,
    overflow: 'hidden',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  contentContainer: {
    flex: 1,
  },
  sectionContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  characterContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  character: {
    fontSize: 80,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  type: {
    fontSize: 16,
    textTransform: 'capitalize',
    marginBottom: 5,
  },
  level: {
    fontSize: 14,
    fontWeight: '600',
  },
  meaningBox: {
    padding: 15,
    borderRadius: 8,
    borderWidth: 2,
    marginBottom: 15,
    alignItems: 'center',
  },
  meaningLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 5,
  },
  meaningText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  readingBox: {
    padding: 15,
    borderRadius: 8,
    borderWidth: 2,
    marginBottom: 15,
    alignItems: 'center',
  },
  readingLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 5,
  },
  readingText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  infoBox: {
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 16,
    lineHeight: 22,
  },
  mnemonicBox: {
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
  },
  mnemonicLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  mnemonicText: {
    fontSize: 16,
    lineHeight: 24,
  },
  noReadingText: {
    fontSize: 16,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  noExamplesText: {
    fontSize: 16,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  examplesTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  sentenceBox: {
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
  },
  sentenceJapanese: {
    fontSize: 18,
    marginBottom: 8,
    lineHeight: 26,
  },
  sentenceEnglish: {
    fontSize: 16,
    lineHeight: 22,
    fontStyle: 'italic',
  },
  navigationContainer: {
    flexDirection: 'row',
    gap: 15,
    marginTop: 20,
  },
  navButton: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  navButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  componentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 10,
  },
  componentItem: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
    minWidth: 80,
  },
  componentCharacter: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  componentMeaning: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
});