import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { studyService } from '../services/studyService';
import { StudySessionCard } from '../components/learning/StudySessionCard';
import { KanaPracticeCard } from '../components/learning/KanaPracticeCard';
import { LessonCard } from '../components/learning/LessonCard';
import { StudyItem } from '../types';
import { ThemedAlert } from '../components/common/ThemedAlert';
import { useThemedAlert } from '../hooks/useThemedAlert';
import { hiraganaData, katakanaData, KanaItem } from '../data/kanaData';

export const StudyScreen: React.FC = () => {
  const { colors } = useTheme();
  const { alertState, showAlert, hideAlert } = useThemedAlert();
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState({
    totalItems: 0,
    reviewItems: 0,
    lessonItems: 0,
    burnedItems: 0,
  });
  const [studyItems, setStudyItems] = useState<StudyItem[]>([]);
  const [currentItemIndex, setCurrentItemIndex] = useState(0);
  const [sessionMode, setSessionMode] = useState<'menu' | 'lessons' | 'reviews' | 'session' | 'kana' | 'lesson-teaching' | 'lesson-quiz'>('menu');
  const [currentMode, setCurrentMode] = useState<'meaning' | 'reading'>('meaning');
  const [showAnswer, setShowAnswer] = useState(false);
  const [sessionResults, setSessionResults] = useState<{ correct: boolean; item: StudyItem | KanaItem }[]>([]);
  const [inputMode, setInputMode] = useState(false);
  const [kanaItems, setKanaItems] = useState<KanaItem[]>([]);
  const [kanaType, setKanaType] = useState<'hiragana' | 'katakana'>('hiragana');
  const [lessonItems, setLessonItems] = useState<StudyItem[]>([]);
  const [currentLessonIndex, setCurrentLessonIndex] = useState(0);
  const [taughtItems, setTaughtItems] = useState<Set<number>>(new Set());

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async (forceSync: boolean = false) => {
    try {
      setIsLoading(true);
      // Check network and attempt to connect/load data
      await studyService.checkNetworkStatus();
      const isOnline = studyService.getOnlineStatus();

      // If forcing sync or if we failed before, try to load with sync
      if (forceSync || isOnline) {
        await studyService.loadStudyItems(forceSync);
      }

      const statsData = await studyService.getStats();
      setStats(statsData);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load study data.';
      showAlert({
        title: 'Error',
        message: errorMessage,
        buttons: [
          { text: 'Retry', onPress: () => loadData(true) },
          { text: 'Cancel' }
        ]
      });
    } finally {
      setIsLoading(false);
    }
  };

  const startLessons = async () => {
    try {
      setIsLoading(true);
      const items = await studyService.getItemsForLessons();
      if (items.length === 0) {
        showAlert({
          title: 'No Lessons Available',
          message: 'You have no new lessons available at this time.',
          buttons: [{ text: 'OK' }]
        });
        return;
      }
      setLessonItems(items);
      setCurrentLessonIndex(0);
      setTaughtItems(new Set());
      setSessionMode('lesson-teaching');
      setSessionResults([]);
    } catch (error) {
      showAlert({
        title: 'Error',
        message: 'Failed to load lessons.',
        buttons: [{ text: 'OK' }]
      });
    } finally {
      setIsLoading(false);
    }
  };

  const startReviews = async () => {
    try {
      setIsLoading(true);
      const items = await studyService.getItemsForReview();
      if (items.length === 0) {
        showAlert({
          title: 'No Reviews Available',
          message: 'You have no reviews available at this time.',
          buttons: [{ text: 'OK' }]
        });
        return;
      }
      setStudyItems(items.slice(0, 10)); // Limit to 10 items per session
      setCurrentItemIndex(0);
      setSessionMode('session');
      setSessionResults([]);
    } catch (error) {
      showAlert({
        title: 'Error',
        message: 'Failed to load reviews.',
        buttons: [{ text: 'OK' }]
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnswer = (correct: boolean) => {
    const currentItem = studyItems[currentItemIndex];
    setSessionResults(prev => [...prev, { correct, item: currentItem }]);

    setShowAnswer(true);
    setTimeout(() => {
      if (currentItemIndex < studyItems.length - 1) {
        setCurrentItemIndex(prev => prev + 1);
        setCurrentMode(currentMode === 'meaning' ? 'reading' : 'meaning');
        setShowAnswer(false);
      } else {
        finishSession();
      }
    }, 2000);
  };

  const finishSession = () => {
    const correctAnswers = sessionResults.filter(r => r.correct).length;
    const accuracy = Math.round((correctAnswers / sessionResults.length) * 100);

    showAlert({
      title: 'Session Complete!',
      message: `You got ${correctAnswers}/${sessionResults.length} correct (${accuracy}%)`,
      buttons: [{ text: 'Continue', onPress: () => setSessionMode('menu') }]
    });
  };

  const startHiraganaPractice = () => {
    setKanaType('hiragana');
    setKanaItems(hiraganaData.sort(() => Math.random() - 0.5).slice(0, 10));
    setCurrentItemIndex(0);
    setSessionMode('kana');
    setSessionResults([]);
  };

  const startKatakanaPractice = () => {
    setKanaType('katakana');
    setKanaItems(katakanaData.sort(() => Math.random() - 0.5).slice(0, 10));
    setCurrentItemIndex(0);
    setSessionMode('kana');
    setSessionResults([]);
  };

  const handleKanaAnswer = (correct: boolean) => {
    const currentItem = kanaItems[currentItemIndex];
    setSessionResults(prev => [...prev, { correct, item: currentItem }]);

    setShowAnswer(true);
    setTimeout(() => {
      if (currentItemIndex < kanaItems.length - 1) {
        setCurrentItemIndex(prev => prev + 1);
        setShowAnswer(false);
      } else {
        finishKanaSession();
      }
    }, 2000);
  };

  const finishKanaSession = () => {
    const correctAnswers = sessionResults.filter(r => r.correct).length;
    const accuracy = Math.round((correctAnswers / sessionResults.length) * 100);

    showAlert({
      title: 'Practice Complete!',
      message: `You got ${correctAnswers}/${sessionResults.length} correct (${accuracy}%)`,
      buttons: [{ text: 'Continue', onPress: () => setSessionMode('menu') }]
    });
  };

  const handleLessonComplete = () => {
    const currentItem = lessonItems[currentLessonIndex];
    const newTaughtItems = new Set(taughtItems);
    newTaughtItems.add(currentItem.id);
    setTaughtItems(newTaughtItems);

    // Check if all items have been taught
    if (newTaughtItems.size === lessonItems.length) {
      // All items taught, start quiz phase
      setStudyItems(lessonItems);
      setCurrentItemIndex(0);
      setSessionMode('lesson-quiz');
      setSessionResults([]);
    } else {
      // Move to next lesson
      setCurrentLessonIndex(prev => prev + 1);
    }
  };

  const handleLessonPrevious = () => {
    if (currentLessonIndex > 0) {
      setCurrentLessonIndex(prev => prev - 1);
    }
  };

  const finishLessonQuiz = () => {
    const correctAnswers = sessionResults.filter(r => r.correct).length;
    const accuracy = Math.round((correctAnswers / sessionResults.length) * 100);

    showAlert({
      title: 'Lesson Complete!',
      message: `You completed ${lessonItems.length} lessons and got ${correctAnswers}/${sessionResults.length} correct in the quiz (${accuracy}%)`,
      buttons: [{ text: 'Continue', onPress: () => setSessionMode('menu') }]
    });
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          Loading study data...
        </Text>
      </SafeAreaView>
    );
  }

  if (sessionMode === 'kana' && kanaItems.length > 0) {
    const currentItem = kanaItems[currentItemIndex];
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <Text style={[styles.progress, { color: colors.textSecondary }]}>
            {currentItemIndex + 1} / {kanaItems.length}
          </Text>
          <View style={styles.headerControls}>
            <Text style={[styles.modeToggleText, { color: colors.text }]}>
              {kanaType === 'hiragana' ? 'ひらがな' : 'カタカナ'} Practice
            </Text>
            <TouchableOpacity
              style={[styles.exitButton, { borderColor: colors.border }]}
              onPress={() => setSessionMode('menu')}
            >
              <Text style={[styles.exitButtonText, { color: colors.textSecondary }]}>
                Exit
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.sessionContent}>
          <KanaPracticeCard
            item={currentItem}
            onAnswer={handleKanaAnswer}
            showAnswer={showAnswer}
          />
        </ScrollView>

        <ThemedAlert
          visible={alertState.visible}
          title={alertState.title}
          message={alertState.message}
          buttons={alertState.buttons}
          onRequestClose={hideAlert}
        />
      </SafeAreaView>
    );
  }

  if (sessionMode === 'lesson-teaching' && lessonItems.length > 0) {
    const currentItem = lessonItems[currentLessonIndex];
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <Text style={[styles.progress, { color: colors.textSecondary }]}>
            Lesson {currentLessonIndex + 1} / {lessonItems.length}
          </Text>
          <TouchableOpacity
            style={[styles.exitButton, { borderColor: colors.border }]}
            onPress={() => setSessionMode('menu')}
          >
            <Text style={[styles.exitButtonText, { color: colors.textSecondary }]}>
              Exit
            </Text>
          </TouchableOpacity>
        </View>

        <LessonCard
          item={currentItem}
          onComplete={handleLessonComplete}
          isLastItem={currentLessonIndex === lessonItems.length - 1}
          isFirstItem={currentLessonIndex === 0}
          onPrevious={handleLessonPrevious}
          key={currentItem.id}
        />

        <ThemedAlert
          visible={alertState.visible}
          title={alertState.title}
          message={alertState.message}
          buttons={alertState.buttons}
          onRequestClose={hideAlert}
        />
      </SafeAreaView>
    );
  }

  if (sessionMode === 'lesson-quiz' && studyItems.length > 0) {
    const currentItem = studyItems[currentItemIndex];
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <Text style={[styles.progress, { color: colors.textSecondary }]}>
            Quiz {currentItemIndex + 1} / {studyItems.length}
          </Text>
          <View style={styles.headerControls}>
            <TouchableOpacity
              style={[styles.modeToggle, { borderColor: colors.border }]}
              onPress={() => setInputMode(!inputMode)}
            >
              <Text style={[styles.modeToggleText, { color: colors.textSecondary }]}>
                {inputMode ? 'Multiple Choice' : 'Text Input'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.exitButton, { borderColor: colors.border }]}
              onPress={() => setSessionMode('menu')}
            >
              <Text style={[styles.exitButtonText, { color: colors.textSecondary }]}>
                Exit
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.sessionContent}>
          <StudySessionCard
            item={currentItem}
            mode={currentMode}
            onAnswer={(correct) => {
              setSessionResults(prev => [...prev, { correct, item: currentItem }]);
              setShowAnswer(true);
              setTimeout(() => {
                if (currentItemIndex < studyItems.length - 1) {
                  setCurrentItemIndex(prev => prev + 1);
                  setCurrentMode(currentMode === 'meaning' ? 'reading' : 'meaning');
                  setShowAnswer(false);
                } else {
                  finishLessonQuiz();
                }
              }, 2000);
            }}
            showAnswer={showAnswer}
            inputMode={inputMode}
          />
        </ScrollView>

        <ThemedAlert
          visible={alertState.visible}
          title={alertState.title}
          message={alertState.message}
          buttons={alertState.buttons}
          onRequestClose={hideAlert}
        />
      </SafeAreaView>
    );
  }

  if (sessionMode === 'session' && studyItems.length > 0) {
    const currentItem = studyItems[currentItemIndex];
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <Text style={[styles.progress, { color: colors.textSecondary }]}>
            {currentItemIndex + 1} / {studyItems.length}
          </Text>
          <View style={styles.headerControls}>
            <TouchableOpacity
              style={[styles.modeToggle, { borderColor: colors.border }]}
              onPress={() => setInputMode(!inputMode)}
            >
              <Text style={[styles.modeToggleText, { color: colors.textSecondary }]}>
                {inputMode ? 'Multiple Choice' : 'Text Input'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.exitButton, { borderColor: colors.border }]}
              onPress={() => setSessionMode('menu')}
            >
              <Text style={[styles.exitButtonText, { color: colors.textSecondary }]}>
                Exit
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.sessionContent}>
          <StudySessionCard
            item={currentItem}
            mode={currentMode}
            onAnswer={handleAnswer}
            showAnswer={showAnswer}
            inputMode={inputMode}
          />
        </ScrollView>

        <ThemedAlert
          visible={alertState.visible}
          title={alertState.title}
          message={alertState.message}
          buttons={alertState.buttons}
          onRequestClose={hideAlert}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.titleContainer}>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Study</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Learn new characters and vocabulary
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.reloadButton, { borderColor: colors.border }]}
            onPress={() => loadData(true)}
          >
            <Text style={[styles.reloadButtonText, { color: colors.textSecondary }]}>
              🔄
            </Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.statsContainer, { backgroundColor: colors.surface }]}>
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: colors.primary }]}>
              {stats.lessonItems}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Lessons
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: colors.primary }]}>
              {stats.reviewItems}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Reviews
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: colors.success }]}>
              {stats.burnedItems}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Burned
            </Text>
          </View>
        </View>

        <View style={styles.buttonsContainer}>
          <TouchableOpacity
            style={[styles.studyButton, { backgroundColor: colors.primary }]}
            onPress={startLessons}
            disabled={stats.lessonItems === 0}
          >
            <Text style={styles.buttonText}>
              Start Lessons ({stats.lessonItems})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.studyButton, { backgroundColor: colors.primary }]}
            onPress={startReviews}
            disabled={stats.reviewItems === 0}
          >
            <Text style={styles.buttonText}>
              Start Reviews ({stats.reviewItems})
            </Text>
          </TouchableOpacity>

          <View style={styles.practiceSection}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Practice Characters
            </Text>
            <View style={styles.practiceButtons}>
              <TouchableOpacity
                style={[styles.practiceButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={startHiraganaPractice}
              >
                <Text style={[styles.practiceButtonText, { color: colors.text }]}>
                  ひらがな
                </Text>
                <Text style={[styles.practiceButtonLabel, { color: colors.textSecondary }]}>
                  Hiragana
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.practiceButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={startKatakanaPractice}
              >
                <Text style={[styles.practiceButtonText, { color: colors.text }]}>
                  カタカナ
                </Text>
                <Text style={[styles.practiceButtonLabel, { color: colors.textSecondary }]}>
                  Katakana
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <ThemedAlert
          visible={alertState.visible}
          title={alertState.title}
          message={alertState.message}
          buttons={alertState.buttons}
          onRequestClose={hideAlert}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 20,
    borderRadius: 12,
    marginBottom: 30,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 14,
  },
  buttonsContainer: {
    gap: 15,
  },
  studyButton: {
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 20,
  },
  progress: {
    fontSize: 16,
    fontWeight: '500',
  },
  headerControls: {
    flexDirection: 'row',
    gap: 10,
  },
  modeToggle: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  modeToggleText: {
    fontSize: 12,
    fontWeight: '500',
  },
  exitButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  exitButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  reloadButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  reloadButtonText: {
    fontSize: 16,
  },
  sessionContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 20,
  },
  practiceSection: {
    marginTop: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 15,
    textAlign: 'center',
  },
  practiceButtons: {
    flexDirection: 'row',
    gap: 15,
  },
  practiceButton: {
    flex: 1,
    padding: 20,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
  },
  practiceButtonText: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  practiceButtonLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
});