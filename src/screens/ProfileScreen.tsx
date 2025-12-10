// ProfileScreen.tsx
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { getUserData } from '../services/Backend/Firebase/auth';
import { auth } from '../services/Backend/Firebase/firebase';
import * as ImagePicker from 'expo-image-picker';
import { uploadProfilePicture } from '../services/Backend/Firebase/uploadProfilePicture';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../services/Backend/Firebase/firebase';
import { useThemeContext } from '../contexts/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

interface UserProfile {
  name: string;
  surname: string;
  age: string;
  city: string;
  gender: string;
  email: string;
  hobbies: string[];
  introduction: string;
  profilePicture: string | null;
}

const ProfileScreen = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const { theme } = useThemeContext();
  const navigation = useNavigation();
  const isDark = theme === 'dark';

  const handleProfileImageChange = async () => {
  try {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      alert("Access to gallery required!");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled && result.assets.length > 0) {
      const imageUri = result.assets[0].uri;
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      const downloadURL = await uploadProfilePicture(userId, imageUri);

      if (downloadURL) {
        const userDocRef = doc(db, 'users', userId);
        await updateDoc(userDocRef, { profilePicture: downloadURL });

        // Anlık state güncelle
        setUser((prevUser) =>
          prevUser ? { ...prevUser, profilePicture: downloadURL } : prevUser
        );
      }
    }
  } catch (error) {
    console.error('Profil resmi değiştirilirken hata:', error);
  }
};


  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const userId = auth.currentUser?.uid;
        if (userId) {
          const userData = await getUserData(userId);
          setUser(userData as UserProfile);
        }
      } catch (error) {
        console.error('Error fetching user data: ', error);
      } finally {
        setLoading(false);
      }
    };

    if (auth.currentUser) {
      fetchUserData();
    }
  }, []);

  if (loading) return <Text style={{ color: isDark ? '#fff' : '#000' }}>Yükleniyor...</Text>;
  if (!user) return <Text style={{ color: isDark ? '#fff' : '#000' }}>Kullanıcı verisi bulunamadı.</Text>;

  const defaultImage = 'https://www.w3schools.com/howto/img_avatar.png';

  return (
    <ScrollView
      contentContainerStyle={[styles.container, { backgroundColor: isDark ? '#121212' : '#f9f9f9' }]}
    >
      <View style={styles.headerSection}>
        <View style={[styles.imageWrapper, { borderColor: isDark ? '#FFA726' : '#FF6F00' }]}>
          <Image source={{ uri: user.profilePicture || defaultImage }} style={styles.profileImage} />
        </View>

        <TouchableOpacity style={styles.editPhotoButton} onPress={handleProfileImageChange}>
          <Ionicons name="camera" size={20} color="#fff" />
          <Text style={styles.editPhotoText}>Change/Add Photo</Text>
        </TouchableOpacity>

        <Text style={[styles.name, { color: isDark ? '#FFA726' : '#FF6F00' }]}>
          {user.name} {user.surname}, {user.age}
        </Text>
        <Text style={[styles.info, { color: isDark ? '#ccc' : '#666' }]}>
          {user.city} | {user.gender}
        </Text>
        <Text style={[styles.email, { color: isDark ? '#aaa' : '#777' }]}>{user.email}</Text>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: isDark ? '#FFA726' : '#FF6F00' }]}>Hobbies</Text>
        <View style={styles.hobbyList}>
          {user.hobbies.map((hobby, index) => (
            <View key={index} style={[styles.hobbyItem, { backgroundColor: isDark ? '#333' : '#FFE0B2' }]}>
              <Ionicons name="heart" size={14} color="#FF6F00" style={{ marginRight: 6 }} />
              <Text style={{ color: '#FF6F00' }}>{hobby}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: isDark ? '#FFA726' : '#FF6F00' }]}>About</Text>
        <View style={[styles.aboutBox, { backgroundColor: isDark ? '#1f1f1f' : '#fff' }]}>
          <Text style={{ color: isDark ? '#fff' : '#333', fontSize: 16, lineHeight: 22 }}>
            {user.introduction}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.editButton, { backgroundColor: isDark ? '#FFA726' : '#FF6F00' }]}
        onPress={() => navigation.navigate('EditProfile', { user })}
      >
        <Text style={{ color: '#fff', fontWeight: 'bold' }}>Edit Profile</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: 'center',
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  imageWrapper: {
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 4,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  profileImage: {
    width: '100%',
    height: '100%',
  },
  editPhotoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF6F00',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    marginBottom: 16,
    shadowColor: '#FF6F00',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  editPhotoText: {
    color: '#fff',
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  name: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  info: {
    fontSize: 17,
    marginTop: 6,
    letterSpacing: 0.3,
  },
  email: {
    fontSize: 15,
    marginTop: 4,
    letterSpacing: 0.2,
  },
  section: {
    width: '100%',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
    letterSpacing: 0.3,
  },
  hobbyList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  hobbyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 24,
    marginRight: 10,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  aboutBox: {
    padding: 18,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  editButton: {
    marginTop: 32,
    paddingVertical: 16,
    paddingHorizontal: 40,
    borderRadius: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
});

export default ProfileScreen;
