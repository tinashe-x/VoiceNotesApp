import { StyleSheet, View, Text, FlatList, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState, useEffect } from 'react';
import { ActivityIndicator } from 'react-native';
import { Audio } from 'expo-av';
import { getAllRecordings, updateRecordingTranscript, RecordingItem } from '@/services/database';
import { transcribeAudio, generateSummary } from '@/services/ai';
import { IconSymbol } from '@/components/ui/icon-symbol';

const RecordingCard = ({ item }: { item: RecordingItem }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState(item.transcript);
  const [summary, setSummary] = useState(item.summary);

  const date = new Date(item.timestamp).toLocaleString();
  const durationMins = Math.floor(item.duration / 60);
  const durationSecs = item.duration % 60;

  useEffect(() => {
    return () => {
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, [sound]);

  const togglePlayPause = async () => {
    if (!sound) {
      await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });
      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: item.uri },
        { shouldPlay: true },
        (status) => {
          if (status.isLoaded) {
            setIsPlaying(status.isPlaying);
            if (status.didJustFinish) {
              setIsPlaying(false);
              newSound.setPositionAsync(0);
            }
          }
        }
      );
      setSound(newSound);
    } else {
      if (isPlaying) {
        await sound.pauseAsync();
      } else {
        await sound.playAsync();
      }
    }
  };

  const fastForward = async () => {
    if (sound) {
      const status = await sound.getStatusAsync();
      if (status.isLoaded) {
        const newPos = Math.min(status.positionMillis + 10000, status.durationMillis || status.positionMillis + 10000);
        await sound.setPositionAsync(newPos);
      }
    }
  };

  const handleProcessAI = async () => {
    try {
      setIsProcessing(true);
      const newTranscript = await transcribeAudio(item.uri);
      const newSummary = await generateSummary(newTranscript);
      
      await updateRecordingTranscript(item.id, newTranscript, newSummary);
      setTranscript(newTranscript);
      setSummary(newSummary);
    } catch (error) {
      console.error(error);
      alert('Failed to process AI. Check terminal logs, and ensure EXPO_PUBLIC_GROQ_API_KEY is set in your .env file.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <TouchableOpacity 
      style={styles.card} 
      activeOpacity={0.7}
      onPress={() => setIsExpanded(!isExpanded)}
    >
      <View style={styles.cardHeader}>
        <IconSymbol name="waveform" size={24} color="#40E0D0" />
        <Text style={styles.duration}>
          {durationMins}:{durationSecs.toString().padStart(2, '0')}
        </Text>
      </View>
      <Text style={styles.date}>{date}</Text>
      
      {transcript ? (
        <View style={styles.notesContainer}>
          <Text style={styles.sectionTitle}>Summary & Action Items</Text>
          <Text style={[styles.summaryText, isExpanded && { opacity: 1 }]} numberOfLines={isExpanded ? undefined : 3}>
            {summary}
          </Text>
          {isExpanded && (
            <>
              <Text style={[styles.sectionTitle, { marginTop: 16 }]}>Full Transcript</Text>
              <Text style={styles.transcriptPreview}>
                {transcript}
              </Text>
            </>
          )}
        </View>
      ) : (
        <View style={styles.aiPromptContainer}>
          <Text style={styles.transcriptPreview} numberOfLines={2}>
            Pending AI Processing
          </Text>
          {isExpanded && (
            <TouchableOpacity 
              style={styles.processButton} 
              onPress={handleProcessAI}
              disabled={isProcessing}
            >
              {isProcessing ? (
                <ActivityIndicator color="#0F2027" />
              ) : (
                <Text style={styles.processButtonText}>Generate AI Notes ✨</Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      )}
      
      {isExpanded && (
        <View style={styles.playbackControls}>
          <TouchableOpacity style={styles.controlIcon} onPress={togglePlayPause}>
            <IconSymbol name={isPlaying ? "pause.fill" : "play.fill"} size={32} color="#40E0D0" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.controlIcon} onPress={fastForward}>
            <IconSymbol name="goforward.10" size={32} color="#40E0D0" />
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  );
};

export default function LibraryScreen() {
  const [recordings, setRecordings] = useState<RecordingItem[]>([]);

  useFocusEffect(
    useCallback(() => {
      async function fetchRecords() {
        const data = await getAllRecordings();
        setRecordings(data);
      }
      fetchRecords();
    }, [])
  );

  return (
    <LinearGradient colors={['#0F2027', '#203A43', '#2C5364']} style={styles.container}>
      <Text style={styles.headerTitle}>Recordings</Text>
      {recordings.length === 0 ? (
        <View style={styles.emptyState}>
          <IconSymbol name="tray.fill" size={64} color="rgba(255,255,255,0.2)" />
          <Text style={styles.emptyText}>No recordings yet.</Text>
        </View>
      ) : (
        <FlatList
          data={recordings}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => <RecordingCard item={item} />}
          contentContainerStyle={styles.listContent}
        />
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 80,
  },
  headerTitle: {
    fontSize: 34,
    fontWeight: '700',
    color: '#FFF',
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 18,
    marginTop: 16,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  duration: {
    color: '#40E0D0',
    fontWeight: '600',
    fontSize: 16,
  },
  date: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 14,
    marginBottom: 8,
  },
  transcriptPreview: {
    color: '#FFF',
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '400',
    opacity: 0.9,
  },
  playbackControls: {
    flexDirection: 'row',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    gap: 24,
  },
  controlIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(64, 224, 208, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  aiPromptContainer: {
    marginTop: 8,
  },
  processButton: {
    backgroundColor: '#40E0D0',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  processButtonText: {
    color: '#0F2027',
    fontWeight: '700',
    fontSize: 16,
  },
  notesContainer: {
    marginTop: 8,
  },
  sectionTitle: {
    color: '#40E0D0',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryText: {
    color: '#FFF',
    fontSize: 16,
    lineHeight: 24,
    opacity: 0.9,
  },
});
