import { StyleSheet, View, Text, TouchableOpacity, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useEffect } from 'react';
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withTiming, Easing, withSpring } from 'react-native-reanimated';

const { width } = Dimensions.get('window');

function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return m + ":" + s;
}

export default function RecordScreen() {
  const { isRecording, recordingDuration, startRecording, stopRecording } = useAudioRecorder();
  const pulseScale = useSharedValue(1);

  useEffect(() => {
    if (isRecording) {
      pulseScale.value = withRepeat(
        withTiming(1.3, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
        -1,
        true
      );
    } else {
      pulseScale.value = withSpring(1);
    }
  }, [isRecording, pulseScale]);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: pulseScale.value }],
    };
  });

  return (
    <LinearGradient colors={['#0F2027', '#203A43', '#2C5364']} style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>VoiceNotes AI</Text>
        <Text style={styles.subtitle}>
          {isRecording ? "Listening intently..." : "Tap to capture your thoughts."}
        </Text>
      </View>

      <View style={styles.centerContainer}>
        <View style={styles.buttonWrapper}>
          {isRecording && (
            <Animated.View style={[styles.pulseRing, animatedStyle]} />
          )}
          <TouchableOpacity 
            activeOpacity={0.8}
            onPress={isRecording ? stopRecording : startRecording}
            style={[styles.recordButton, isRecording && styles.recordingActive]}
          >
            <IconSymbol 
              name={isRecording ? "stop.fill" : "mic.fill"} 
              size={56} 
              color={isRecording ? "#0F2027" : "#FFFFFF"} 
            />
          </TouchableOpacity>
        </View>
        
        <View style={styles.timerContainer}>
          <Text style={[styles.timeText, { opacity: isRecording ? 1 : 0 }]}>
            {formatDuration(recordingDuration)}
          </Text>
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 80,
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 100,
  },
  title: {
    fontSize: 42,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.7)',
    fontWeight: '500',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
    top: '40%',
  },
  buttonWrapper: {
    width: 120,
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pulseRing: {
    position: 'absolute',
    top: -30,
    left: -30,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(64, 224, 208, 0.2)', // Turquoise glow
  },
  recordButton: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    shadowColor: '#40E0D0',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
  },
  recordingActive: {
    backgroundColor: '#40E0D0', // Bright turquoise
    borderColor: '#40E0D0',
  },
  timerContainer: {
    height: 40,
    marginTop: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timeText: {
    fontSize: 32,
    fontWeight: '300',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
});
