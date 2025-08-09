import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  Dimensions,
  ScrollView,
  Animated,
} from 'react-native';
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import { Ionicons, MaterialIcons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import * as MediaLibrary from 'expo-media-library';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export default function InstagramCameraScreen({ navigation }) {
  const [facing, setFacing] = useState('back');
  const [isRecording, setIsRecording] = useState(false);
  const [flashMode, setFlashMode] = useState('off');
  const [recordingTime, setRecordingTime] = useState(0);
  const [selectedMode, setSelectedMode] = useState('REEL');
  const [showGrid, setShowGrid] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(0);
  
  const cameraRef = useRef(null);
  const recordingTimer = useRef(null);
  const recordButtonScale = useRef(new Animated.Value(1)).current;
  const modeScrollRef = useRef(null);
  
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [microphonePermission, requestMicrophonePermission] = useMicrophonePermissions();
  const [mediaLibraryPermission, requestMediaLibraryPermission] = MediaLibrary.usePermissions();

  const modes = ['POST', 'STORY', 'REEL'];
  
  useEffect(() => {
    let animationLoop = null;
    
    if (isRecording) {
      recordingTimer.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
      
      // Pulse animation for recording
      animationLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(recordButtonScale, {
            toValue: 1.1,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(recordButtonScale, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      );
      animationLoop.start();
    } else {
      if (recordingTimer.current) {
        clearInterval(recordingTimer.current);
        recordingTimer.current = null;
      }
      setRecordingTime(0);
      recordButtonScale.setValue(1);
    }
    
    return () => {
      if (recordingTimer.current) {
        clearInterval(recordingTimer.current);
        recordingTimer.current = null;
      }
      if (animationLoop) {
        animationLoop.stop();
      }
      setRecordingTime(0);
      recordButtonScale.setValue(1);
    };
  }, [isRecording, recordButtonScale]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!cameraPermission || !microphonePermission) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="white" />
      </View>
    );
  }

  if (!cameraPermission.granted || !microphonePermission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.permissionText}>
          Camera and microphone access needed
        </Text>
        <TouchableOpacity
          style={styles.permissionButton}
          onPress={() => {
            requestCameraPermission();
            requestMicrophonePermission();
            requestMediaLibraryPermission();
          }}
        >
          <Text style={styles.permissionButtonText}>Allow Access</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const toggleCameraFacing = () => {
    setFacing(current => (current === 'back' ? 'front' : 'back'));
  };

  const toggleFlash = () => {
    setFlashMode(current => {
      if (current === 'off') return 'on';
      if (current === 'on') return 'auto';
      return 'off';
    });
  };

  const getFlashIcon = () => {
    if (flashMode === 'off') return 'flash-off';
    if (flashMode === 'on') return 'flash';
    return 'flash-auto';
  };

  const startRecording = async () => {
    if (cameraRef.current) {
      try {
        setIsRecording(true);
        const video = await cameraRef.current.recordAsync({
          maxDuration: selectedMode === 'STORY' ? 15 : 60,
        });
        console.log('Video recorded:', video);
        // Handle video - navigate to preview
        navigation.navigate('Upload', { videoUri: video.uri });
      } catch (error) {
        console.error('Error recording:', error);
        setIsRecording(false);
      }
    }
  };

  const stopRecording = () => {
    if (cameraRef.current && isRecording) {
      cameraRef.current.stopRecording();
      setIsRecording(false);
    }
  };

  const takePicture = async () => {
    if (cameraRef.current && !isRecording) {
      try {
        const photo = await cameraRef.current.takePictureAsync();
        console.log('Photo taken:', photo);
        
        if (mediaLibraryPermission?.granted) {
          try {
            await MediaLibrary.saveToLibraryAsync(photo.uri);
          } catch (error) {
            console.error('Error saving to gallery:', error);
          }
        }
        
        navigation.navigate('Upload', { photoUri: photo.uri });
      } catch (error) {
        console.error('Error taking picture:', error);
      }
    }
  };

  const openGallery = () => {
    navigation.navigate('Upload');
  };

  return (
    <SafeAreaView style={styles.container}>
      <CameraView
        style={styles.camera}
        facing={facing}
        flash={flashMode}
        ref={cameraRef}
        zoom={zoomLevel}
      >
        {/* Top Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="close" size={30} color="white" />
          </TouchableOpacity>

          {isRecording && (
            <View style={styles.recordingIndicator}>
              <View style={styles.recordingDot} />
              <Text style={styles.recordingTime}>{formatTime(recordingTime)}</Text>
            </View>
          )}

          <View style={{ width: 30 }} />
        </View>

        {/* Side Controls */}
        <View style={styles.sideControls}>
          <TouchableOpacity style={styles.sideButton} onPress={toggleFlash}>
            <Ionicons name={getFlashIcon()} size={24} color="white" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.sideButton} onPress={toggleCameraFacing}>
            <MaterialIcons name="flip-camera-ios" size={26} color="white" />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.sideButton}
            onPress={() => setShowGrid(!showGrid)}
          >
            <MaterialCommunityIcons 
              name={showGrid ? "grid" : "grid-off"} 
              size={24} 
              color="white" 
            />
          </TouchableOpacity>

          <TouchableOpacity style={styles.sideButton}>
            <Ionicons name="timer-outline" size={24} color="white" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.sideButton}>
            <MaterialIcons name="music-note" size={24} color="white" />
          </TouchableOpacity>
        </View>

        {/* Grid Overlay */}
        {showGrid && (
          <View style={styles.gridOverlay} pointerEvents="none">
            <View style={styles.gridRow}>
              <View style={styles.gridCell} />
              <View style={[styles.gridCell, styles.gridCellMiddle]} />
              <View style={styles.gridCell} />
            </View>
            <View style={styles.gridRow}>
              <View style={styles.gridCell} />
              <View style={[styles.gridCell, styles.gridCellMiddle]} />
              <View style={styles.gridCell} />
            </View>
            <View style={styles.gridRow}>
              <View style={styles.gridCell} />
              <View style={[styles.gridCell, styles.gridCellMiddle]} />
              <View style={styles.gridCell} />
            </View>
          </View>
        )}

        {/* Bottom Controls */}
        <View style={styles.bottomContainer}>
          {/* Zoom Slider */}
          <View style={styles.zoomContainer}>
            <View style={styles.zoomButtons}>
              <TouchableOpacity 
                style={[styles.zoomButton, zoomLevel === 0 && styles.activeZoom]}
                onPress={() => setZoomLevel(0)}
              >
                <Text style={styles.zoomText}>.5</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.zoomButton, zoomLevel === 0.5 && styles.activeZoom]}
                onPress={() => setZoomLevel(0.5)}
              >
                <Text style={styles.zoomText}>1x</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.zoomButton, zoomLevel === 1 && styles.activeZoom]}
                onPress={() => setZoomLevel(1)}
              >
                <Text style={styles.zoomText}>2</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Capture Controls */}
          <View style={styles.captureContainer}>
            {/* Gallery Button */}
            <TouchableOpacity style={styles.galleryButton} onPress={openGallery}>
              <View style={styles.galleryIcon}>
                <Ionicons name="images" size={28} color="white" />
              </View>
            </TouchableOpacity>

            {/* Capture Button */}
            <TouchableOpacity
              onPress={isRecording ? stopRecording : (selectedMode === 'REEL' ? startRecording : takePicture)}
              onLongPress={selectedMode !== 'REEL' ? startRecording : undefined}
              delayLongPress={200}
            >
              <Animated.View 
                style={[
                  styles.captureButton,
                  { transform: [{ scale: recordButtonScale }] }
                ]}
              >
                {isRecording ? (
                  <View style={styles.stopButton} />
                ) : (
                  <View style={[
                    styles.innerCircle,
                    selectedMode === 'REEL' && styles.reelInnerCircle
                  ]} />
                )}
              </Animated.View>
            </TouchableOpacity>

            {/* Filters Button */}
            <TouchableOpacity style={styles.effectsButton}>
              <Ionicons name="color-filter-outline" size={28} color="white" />
            </TouchableOpacity>
          </View>

          {/* Mode Selector */}
          <ScrollView
            ref={modeScrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.modesContainer}
            style={styles.modesScroll}
          >
            {modes.map((mode) => (
              <TouchableOpacity
                key={mode}
                style={styles.modeButton}
                onPress={() => setSelectedMode(mode)}
              >
                <Text style={[
                  styles.modeText,
                  selectedMode === mode && styles.activeModeText
                ]}>
                  {mode}
                </Text>
                {selectedMode === mode && <View style={styles.modeIndicator} />}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </CameraView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
  },
  camera: {
    flex: 1,
  },
  permissionText: {
    color: 'white',
    fontSize: 18,
    marginBottom: 20,
    textAlign: 'center',
  },
  permissionButton: {
    backgroundColor: '#3897f0',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 8,
  },
  permissionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingTop: 10,
    height: 60,
  },
  headerButton: {
    padding: 8,
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 0, 0, 0.8)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  recordingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'white',
    marginRight: 6,
  },
  recordingTime: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  sideControls: {
    position: 'absolute',
    right: 15,
    top: '20%',
    gap: 20,
  },
  sideButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  gridOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'column',
  },
  gridRow: {
    flex: 1,
    flexDirection: 'row',
  },
  gridCell: {
    flex: 1,
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  gridCellMiddle: {
    borderLeftWidth: 0.5,
    borderRightWidth: 0.5,
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    paddingBottom: 30,
  },
  zoomContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  zoomButtons: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 20,
    padding: 4,
  },
  zoomButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  activeZoom: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  zoomText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  captureContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    marginBottom: 20,
  },
  galleryButton: {
    position: 'absolute',
    left: 40,
  },
  galleryIcon: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 4,
    borderColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
  },
  innerCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'white',
  },
  reelInnerCircle: {
    backgroundColor: '#ff0033',
  },
  stopButton: {
    width: 30,
    height: 30,
    backgroundColor: '#ff0033',
    borderRadius: 4,
  },
  effectsButton: {
    position: 'absolute',
    right: 40,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modesScroll: {
    maxHeight: 40,
  },
  modesContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeButton: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    alignItems: 'center',
  },
  modeText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  activeModeText: {
    color: 'white',
  },
  modeIndicator: {
    position: 'absolute',
    bottom: 0,
    width: 30,
    height: 2,
    backgroundColor: 'white',
    borderRadius: 1,
  },
});