// screens/ProfileScreen.js
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Ionicons } from '@expo/vector-icons';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Dimensions,
  StyleSheet,
  FlatList,
  Platform,
  ScrollView,
  Alert, // Added Alert for user feedback
} from 'react-native';
import { supabase } from '../utils/supabase';
import { useNavigation, useFocusEffect } from '@react-navigation/native'; // Added useFocusEffect
import { Video } from 'expo-av'; // Only needed for preview thumbnails if not using Image directly

const { width } = Dimensions.get('window');

/**
 * Formats a numeric count into a more human-readable string (e.g., 1234 -> "1.2K").
 * Values under 1k are returned as-is.
 * This is duplicated from VideoCard for now, consider making a shared utility.
 */
const formatCount = (num) => {
  if (num === null || num === undefined) return '0';
  if (num >= 1_000_000) {
    return (num / 1_000_000).toFixed(1).toString() + 'M';
  }
  if (num >= 1_000) {
    return (num / 1_000).toFixed(1).toString() + 'K';
  }
  return num.toString();
};


export default function ProfileScreen() {
  const navigation = useNavigation();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [followers, setFollowers] = useState(0);
  const [following, setFollowing] = useState(0);
  const currentUserIdRef = useRef(null);

  useFocusEffect(
    useCallback(() => {
      const fetchProfileAndPosts = async () => {
        setLoading(true);
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();

        if (sessionError) {
          console.error("Error getting session:", sessionError.message);
          Alert.alert("Error", "Failed to get user session.");
          setLoading(false);
          return;
        }

        if (!session || !session.user) {
          setProfile(null);
          setPosts([]);
          setFollowers(0);
          setFollowing(0);
          setLoading(false);
          return;
        }

        const userId = session.user.id;
        currentUserIdRef.current = userId;

        try {
          const { data: userProfile, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single();

          if (profileError) {
            console.error("Error fetching user profile:", profileError.message);
            Alert.alert("Error", "Could not load profile data.");
          } else {
            setProfile(userProfile);
          }

          const { data: userPosts, error: postsError } = await supabase
            .from('posts')
            .select(`
              id,
              created_at,
              media_url,
              content,
              file_type,
              like_count,
              comment_count,
              view_count,
              author_id,
              profiles (
                username,
                avatar_url
              )
            `)
            .eq('author_id', userId)
            .order('created_at', { ascending: false });

          if (postsError) {
            console.error("Error fetching user posts:", postsError.message);
            Alert.alert("Error", "Could not load posts.");
          } else {
            setPosts(userPosts || []);
          }

          const { count: followersCount, error: followersError } = await supabase
            .from('user_follows')
            .select('*', { count: 'exact', head: true })
            .eq('following_id', userId);

          if (followersError) {
            console.error("Error fetching followers:", followersError.message);
          } else {
            setFollowers(followersCount || 0);
          }

          const { count: followingCount, error: followingError } = await supabase
            .from('user_follows')
            .select('*', { count: 'exact', head: true })
            .eq('follower_id', userId);

          if (followingError) {
            console.error("Error fetching following:", followingError.message);
          } else {
            setFollowing(followingCount || 0);
          }

        } catch (error) {
          console.error("Caught error during profile fetch:", error.message);
          Alert.alert("Error", "An unexpected error occurred while loading profile.");
        } finally {
          setLoading(false);
        }
      };

      fetchProfileAndPosts();

    }, [])
  );

  const renderPost = ({ item, index }) => {
    const isVideo = item.thumbnail_url || (item.media_url && (item.media_url.includes('.mp4') || item.media_url.includes('.mov')));
    
    // Fix URL if it has the double posts/ issue
    let mediaUrl = item.media_url;
    if (mediaUrl && mediaUrl.includes('posts/posts/')) {
      mediaUrl = mediaUrl.replace('posts/posts/', 'posts/');
    }
    
    let thumbnailUrl = item.thumbnail_url;
    if (thumbnailUrl && thumbnailUrl.includes('thumbnails/thumbnails/')) {
      thumbnailUrl = thumbnailUrl.replace('thumbnails/thumbnails/', 'thumbnails/');
    }
    
    console.log('Rendering post:', item.id, 'Fixed Media URL:', mediaUrl);
    
    return (
      <TouchableOpacity
        onPress={() => navigation.navigate('UserPostsFeed', { userId: currentUserIdRef.current, initialPostIndex: index })}
        style={styles.postTile}
      >
        {!isVideo ? (
          <Image 
            source={{ uri: mediaUrl }} 
            style={styles.postImage}
            onError={(e) => console.log('Image load error:', e.nativeEvent.error)}
          />
        ) : (
          thumbnailUrl ? (
            <Image 
              source={{ uri: thumbnailUrl }} 
              style={styles.postImage}
              onError={(e) => console.log('Thumbnail load error:', e.nativeEvent.error)}
            />
          ) : (
            <Video
              source={{ uri: mediaUrl }}
              style={styles.postImage}
              resizeMode="cover"
              shouldPlay={false}
              isLooping={false}
              isMuted
            />
          )
        )}
        {isVideo && (
          <View style={styles.videoIconOverlay}>
            <Ionicons name="play" size={24} color="rgba(255,255,255,0.8)" />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#00BFFF" />
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Profile not found. Please log in.</Text>
        <TouchableOpacity style={styles.loginButton} onPress={() => navigation.navigate('Login')}>
          <Text style={styles.loginButtonText}>Go to Login</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 80 }} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.avatarContainer}>
            <Image source={{ uri: profile.avatar_url || 'https://via.placeholder.com/150' }} style={styles.avatar} />
            <View style={styles.avatarGlow} />
          </View>
          <Text style={styles.username}>@{profile.username || 'Unnamed'}</Text>
          {profile.bio && <Text style={styles.profileBio}>{profile.bio}</Text>}
          <View style={styles.statsRow}>
            <TouchableOpacity style={styles.statBox}>
              <Text style={styles.statNumber}>{formatCount(posts.length)}</Text>
              <Text style={styles.statLabel}>Posts</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.statBox}>
              <Text style={styles.statNumber}>{formatCount(followers)}</Text>
              <Text style={styles.statLabel}>Followers</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.statBox}>
              <Text style={styles.statNumber}>{formatCount(following)}</Text>
              <Text style={styles.statLabel}>Following</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => navigation.navigate('EditProfile')}
            activeOpacity={0.8}
          >
            <Text style={styles.editBtnText}>Edit Profile</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.postsSection}>
          <Text style={styles.postsSectionHeader}>Your Posts</Text>
        {posts.length > 0 ? (
          <FlatList
            data={posts}
            renderItem={renderPost}
            keyExtractor={(item) => item.id}
            numColumns={3}
            scrollEnabled={false} // Disable FlatList's own scrolling
            contentContainerStyle={styles.grid}
          />
        ) : (
          <Text style={styles.noPostsText}>You haven't posted anything yet.</Text>
        )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  errorText: {
    color: '#fff',
    fontSize: 18,
    marginBottom: 20,
  },
  loginButton: {
    backgroundColor: '#00BFFF',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 25,
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  header: {
    alignItems: 'center',
    paddingVertical: 35,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 20,
    backgroundColor: '#0a0a0a',
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 3,
    borderColor: '#00BFFF',
    marginBottom: 15,
    shadowColor: '#00BFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 10,
  },
  username: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  profileBio: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 30,
    lineHeight: 20,
  },
  statsRow: {
    flexDirection: 'row',
    marginTop: 20,
    marginBottom: 5,
    width: '90%',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 15,
    paddingVertical: 15,
  },
  statBox: {
    alignItems: 'center',
  },
  statNumber: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
  },
  statLabel: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 13,
    marginTop: 2,
    fontWeight: '500',
  },
  editBtn: {
    marginTop: 25,
    backgroundColor: 'rgba(0, 191, 255, 0.1)',
    borderWidth: 1.5,
    borderColor: '#00BFFF',
    paddingVertical: 10,
    paddingHorizontal: 40,
    borderRadius: 30,
    shadowColor: '#00BFFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },
  editBtnText: {
    color: '#00BFFF',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  postsSectionHeader: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    marginLeft: 20,
    marginTop: 25,
    marginBottom: 15,
    letterSpacing: 0.5,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  postTile: {
    width: (width - 4) / 3,
    aspectRatio: 1,
    borderWidth: 1,
    borderColor: '#0a0a0a',
    backgroundColor: '#141414',
  },
  postImage: {
    width: '100%',
    height: '100%',
  },
  videoIconOverlay: {
    position: 'absolute',
    top: 5,
    right: 5,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: 5,
    padding: 2,
  },
  noPostsText: {
    color: 'rgba(255, 255, 255, 0.4)',
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    fontStyle: 'italic',
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 5,
  },
  avatarGlow: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#00BFFF',
    opacity: 0.15,
    transform: [{ scale: 1.2 }],
  },
  postsSection: {
    backgroundColor: '#0a0a0a',
    minHeight: 300,
  },
});