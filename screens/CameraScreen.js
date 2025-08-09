import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Dimensions,
  Platform,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { Camera } from 'expo-camera';
import { Video } from 'expo-av';
import * as MediaLibrary from 'expo-media-library';
import { Ionicons, MaterialIcons, FontAwesome5 } from '@expo/vector-icons';
import * as VideoThumbnails from 'expo-video-thumbnails';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export default function CameraScreen({ navigation }) {
  const [hasCameraPermission, setHasCameraPermission] = useState(null);
  const [hasAudioPermission, setHasAudioPermission] = useState(null);
  const [hasMediaLibraryPermission, setHasMediaLibraryPermission] = useState(null);
  const [cameraType, setCameraType] = useState('back');
  const [isRecording, setIsRecording] = useState(false);
  const [recordedVideo, setRecordedVideo] = useState(null);
  const [isFlashOn, setIsFlashOn] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [selectedSpeed, setSelectedSpeed] = useState('1x');
  const [selectedTimer, setSelectedTimer] = useState('off');
  const [selectedFilter, setSelectedFilter] = useState('normal');
  const [showSpeedOptions, setShowSpeedOptions] = useState(false);
  const [showTimerOptions, setShowTimerOptions] = useState(false);
  const [showMoreOptions, setShowMoreOptions] = useState(false);

  const cameraRef = useRef(null);
  const recordingTimerRef = useRef(null);

  const speedOptions = ['0.3x', '0.5x', '1x', '2x', '3x'];
  const timerOptions = ['off', '3s', '10s'];
  const filterOptions = ['normal', 'beauty', 'smooth', 'food'];

  useEffect(() => {
    (async () => {
      const { status: cameraStatus } = await Camera.requestCameraPermissionsAsync();
      setHasCameraPermission(cameraStatus === 'granted');

      const { status: audioStatus } = await Camera.requestMicrophonePermissionsAsync();
      setHasAudioPermission(audioStatus === 'granted');

      const { status: mediaLibraryStatus } = await MediaLibrary.requestPermissionsAsync();
      setHasMediaLibraryPermission(mediaLibraryStatus === 'granted');
    })();
  }, []);

  useEffect(() => {
    if (isRecording) {
      recordingTimerRef.current = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);
    } else {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
      setRecordingDuration(0);
    }

    return () => {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
    };
  }, [isRecording]);

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const toggleCameraType = () => {
    setCameraType(current => 
      current === 'back' ? 'front' : 'back'
    );
  };

  const toggleFlash = () => {
    setIsFlashOn(prev => !prev);
  };

  const startRecording = async () => {
    if (cameraRef.current) {
      try {
        setIsRecording(true);
        setShowControls(false);
        const video = await cameraRef.current.recordAsync({
          maxDuration: 60, // 60 seconds max
        });
        setRecordedVideo(video.uri);
        navigation.navigate('Upload', { videoUri: video.uri });
      } catch (error) {
        console.error('Error recording video:', error);
        Alert.alert('Recording Error', 'Failed to record video');
        setIsRecording(false);
        setShowControls(true);
      }
    }
  };

  const stopRecording = () => {
    if (cameraRef.current && isRecording) {
      cameraRef.current.stopRecording();
      setIsRecording(false);
      setShowControls(true);
    }
  };

  const takePicture = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.9,
          skipProcessing: false,
        });
        
        if (hasMediaLibraryPermission) {
          await MediaLibrary.saveToLibraryAsync(photo.uri);
          Alert.alert('Success', 'Photo saved to gallery!');
        }
        
        navigation.navigate('Upload', { photoUri: photo.uri });
      } catch (error) {
        console.error('Error taking picture:', error);
        Alert.alert('Error', 'Failed to take picture');
      }
    }
  };

  const openGallery = () => {
    navigation.navigate('Upload'); // Navigate back to upload screen for gallery selection
  };

  if (hasCameraPermission === null || hasAudioPermission === null) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#00BFFF" />
      </View>
    );
  }

  if (hasCameraPermission === false || hasAudioPermission === false) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={styles.permissionText}>
          Camera and microphone permissions are required
        </Text>
        <TouchableOpacity
          style={styles.permissionButton}
          onPress={async () => {
            const { status: camStatus } = await Camera.requestCameraPermissionsAsync();
            setHasCameraPermission(camStatus === 'granted');
            const { status: audioStatus } = await Camera.requestMicrophonePermissionsAsync();
            setHasAudioPermission(audioStatus === 'granted');
          }}
        >
          <Text style={styles.permissionButtonText}>Grant Permissions</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Camera
        ref={cameraRef}
        style={styles.camera}
        facing={cameraType}
        flash={isFlashOn ? 'on' : 'off'}
      >
        {/* Top Controls */}
        {showControls && (
          <View style={styles.topControls}>
            <TouchableOpacity
              style={styles.topButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="close" size={30} color="white" />
            </TouchableOpacity>

            <View style={styles.topCenterControls}>
              <TouchableOpacity
                style={styles.topButton}
                onPress={() => Alert.alert('Sounds', 'Sound library coming soon!')}
              >
                <Ionicons name="musical-notes" size={24} color="white" />
                <Text style={styles.topButtonText}>Sounds</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.topRightControls}>
              <TouchableOpacity
                style={styles.topButton}
                onPress={toggleFlash}
              >
                <Ionicons 
                  name={isFlashOn ? "flash" : "flash-off"} 
                  size={24} 
                  color="white" 
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.topButton}
                onPress={toggleCameraType}
              >
                <Ionicons name="camera-reverse" size={28} color="white" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Recording Timer */}
        {isRecording && (
          <View style={styles.recordingIndicator}>
            <View style={styles.recordingDot} />
            <Text style={styles.recordingTime}>{formatDuration(recordingDuration)}</Text>
          </View>
        )}

        {/* Side Controls */}
        {showControls && (
          <View style={styles.sideControls}>
            <TouchableOpacity
              style={styles.sideButton}
              onPress={() => setShowSpeedOptions(!showSpeedOptions)}
            >
              <MaterialIcons name="speed" size={24} color="white" />
              <Text style={styles.sideButtonText}>Speed</Text>
              {selectedSpeed !== '1x' && (
                <Text style={styles.selectedOption}>{selectedSpeed}</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sideButton}
              onPress={() => Alert.alert('Beauty', 'Beauty filters coming soon!')}
            >
              <MaterialIcons name="face-retouching-natural" size={24} color="white" />
              <Text style={styles.sideButtonText}>Beauty</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sideButton}
              onPress={() => Alert.alert('Filters', 'Filters coming soon!')}
            >
              <Ionicons name="color-filter" size={24} color="white" />
              <Text style={styles.sideButtonText}>Filters</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sideButton}
              onPress={() => setShowTimerOptions(!showTimerOptions)}
            >
              <Ionicons name="timer" size={24} color="white" />
              <Text style={styles.sideButtonText}>Timer</Text>
              {selectedTimer !== 'off' && (
                <Text style={styles.selectedOption}>{selectedTimer}</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sideButton}
              onPress={() => Alert.alert('Flash', 'Advanced flash options coming soon!')}
            >
              <Ionicons name="flash" size={24} color="white" />
              <Text style={styles.sideButtonText}>Flash</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Speed Options Popup */}
        {showSpeedOptions && (
          <View style={styles.optionsPopup}>
            {speedOptions.map((speed) => (
              <TouchableOpacity
                key={speed}
                style={[
                  styles.optionButton,
                  selectedSpeed === speed && styles.selectedOptionButton
                ]}
                onPress={() => {
                  setSelectedSpeed(speed);
                  setShowSpeedOptions(false);
                }}
              >
                <Text style={[
                  styles.optionText,
                  selectedSpeed === speed && styles.selectedOptionText
                ]}>
                  {speed}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Timer Options Popup */}
        {showTimerOptions && (
          <View style={styles.optionsPopup}>
            {timerOptions.map((timer) => (
              <TouchableOpacity
                key={timer}
                style={[
                  styles.optionButton,
                  selectedTimer === timer && styles.selectedOptionButton
                ]}
                onPress={() => {
                  setSelectedTimer(timer);
                  setShowTimerOptions(false);
                }}
              >
                <Text style={[
                  styles.optionText,
                  selectedTimer === timer && styles.selectedOptionText
                ]}>
                  {timer}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Bottom Controls */}
        {showControls && (
          <View style={styles.bottomControls}>
            <View style={styles.bottomButtonsContainer}>
              {/* Effects Button */}
              <TouchableOpacity
                style={styles.effectButton}
                onPress={() => Alert.alert('Effects', 'Effects library coming soon!')}
              >
                <MaterialIcons name="auto-awesome" size={28} color="white" />
                <Text style={styles.effectButtonText}>Effects</Text>
              </TouchableOpacity>

              {/* Record/Capture Button */}
              <TouchableOpacity
                style={styles.recordButtonContainer}
                onPress={isRecording ? stopRecording : startRecording}
                onLongPress={takePicture}
                delayLongPress={200}
              >
                <View style={[
                  styles.recordButton,
                  isRecording && styles.recordingButton
                ]}>
                  {isRecording && (
                    <View style={styles.stopButton} />
                  )}
                </View>
                <View style={styles.recordButtonRing} />
              </TouchableOpacity>

              {/* Upload Button */}
              <TouchableOpacity
                style={styles.uploadButton}
                onPress={openGallery}
              >
                <MaterialIcons name="photo-library" size={28} color="white" />
                <Text style={styles.uploadButtonText}>Upload</Text>
              </TouchableOpacity>
            </View>

            {/* Mode Selector */}
            <View style={styles.modeSelector}>
              <TouchableOpacity style={styles.modeButton}>
                <Text style={styles.modeText}>Photo</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modeButton, styles.activeModeButton]}>
                <Text style={[styles.modeText, styles.activeModeText]}>Video</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modeButton}>
                <Text style={styles.modeText}>Live</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </Camera>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  permissionText: {
    color: 'white',
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 20,
  },
  permissionButton: {
    backgroundColor: '#00BFFF',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
  },
  permissionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  topControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingTop: Platform.OS === 'ios' ? 10 : 40,
    paddingHorizontal: 15,
  },
  topButton: {
    padding: 10,
    alignItems: 'center',
  },
  topButtonText: {
    color: 'white',
    fontSize: 12,
    marginTop: 2,
  },
  topCenterControls: {
    flexDirection: 'row',
    gap: 20,
  },
  topRightControls: {
    flexDirection: 'row',
    gap: 10,
  },
  recordingIndicator: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 90,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 0, 0, 0.8)',
    paddingHorizontal: 15,
    paddingVertical: 5,
    borderRadius: 20,
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'white',
    marginRight: 8,
  },
  recordingTime: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  sideControls: {
    position: 'absolute',
    right: 15,
    top: '25%',
    gap: 25,
  },
  sideButton: {
    alignItems: 'center',
    padding: 5,
  },
  sideButtonText: {
    color: 'white',
    fontSize: 11,
    marginTop: 4,
  },
  selectedOption: {
    color: '#00BFFF',
    fontSize: 10,
    marginTop: 2,
    fontWeight: 'bold',
  },
  optionsPopup: {
    position: 'absolute',
    right: 80,
    top: '30%',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderRadius: 10,
    padding: 10,
  },
  optionButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 5,
  },
  selectedOptionButton: {
    backgroundColor: 'rgba(0, 191, 255, 0.3)',
  },
  optionText: {
    color: 'white',
    fontSize: 14,
  },
  selectedOptionText: {
    color: '#00BFFF',
    fontWeight: 'bold',
  },
  bottomControls: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    paddingBottom: Platform.OS === 'ios' ? 30 : 20,
  },
  bottomButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 40,
    marginBottom: 20,
  },
  effectButton: {
    alignItems: 'center',
  },
  effectButtonText: {
    color: 'white',
    fontSize: 12,
    marginTop: 4,
  },
  recordButtonContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recordButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#FF0000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recordingButton: {
    backgroundColor: '#FF0000',
  },
  stopButton: {
    width: 30,
    height: 30,
    backgroundColor: 'white',
    borderRadius: 5,
  },
  recordButtonRing: {
    position: 'absolute',
    width: 85,
    height: 85,
    borderRadius: 42.5,
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.6)',
  },
  uploadButton: {
    alignItems: 'center',
  },
  uploadButtonText: {
    color: 'white',
    fontSize: 12,
    marginTop: 4,
  },
  modeSelector: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 30,
  },
  modeButton: {
    paddingVertical: 5,
    paddingHorizontal: 15,
  },
  activeModeButton: {
    borderBottomWidth: 2,
    borderBottomColor: '#00BFFF',
  },
  modeText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 14,
  },
  activeModeText: {
    color: 'white',
    fontWeight: 'bold',
  },
});