import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Modal,
  ScrollView,
  Image,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import {
  getFirestore,
  doc,
  getDoc,
  updateDoc,
  collection,
  query,
  where,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { useThemeContext } from '../contexts/ThemeContext';

const { width } = Dimensions.get('window');

const RequestsScreen = () => {
  const [requests, setRequests] = useState([]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [profileModalVisible, setProfileModalVisible] = useState(false);
  const [usersData, setUsersData] = useState({});
  const [loadingProfile, setLoadingProfile] = useState(false);
  const db = getFirestore();
  const { user } = useAuth();
  const { theme } = useThemeContext();
  const isDark = theme === 'dark';


  useEffect(() => {
    const q = query(
      collection(db, 'chats'),
      where('requestStatus', '==', 'pending'),
      where('participants', 'array-contains', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const pendingRequests = snapshot.docs
        .map((doc) => ({
          chatId: doc.id,
          ...doc.data(),
        }))
        .filter((r) => r.participants.find((uid) => uid !== user.uid));

      setRequests(pendingRequests);
    });

    return () => unsubscribe();
  }, [db, user.uid]);

  const fetchUserData = async (userId) => {
    if (usersData[userId]) return;
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (userDoc.exists()) {
        setUsersData((prev) => ({ ...prev, [userId]: userDoc.data() }));
      }
    } catch (e) {
      console.log('Failed to fetch user data:', e);
    }
  };

  useEffect(() => {
    requests.forEach((req) => {
      const otherUserId = req.participants.find((uid) => uid !== user.uid);
      fetchUserData(otherUserId);
    });
  }, [requests]);

  const onRequestPress = (request) => {
    const otherUserId = request.participants.find((uid) => uid !== user.uid);
    setSelectedRequest(request);
    setLoadingProfile(true);

    if (!usersData[otherUserId]) {
      getDoc(doc(db, 'users', otherUserId))
        .then((docSnap) => {
          if (docSnap.exists()) {
            setUsersData((prev) => ({ ...prev, [otherUserId]: docSnap.data() }));
          } else {
            Alert.alert('Error', 'User data could not be loaded.');
          }
        })
        .catch(() => Alert.alert('Error', 'User data could not be loaded.'))
        .finally(() => {
          setLoadingProfile(false);
          setProfileModalVisible(true);
        });
    } else {
      setLoadingProfile(false);
      setProfileModalVisible(true);
    }
  };

  const handleAccept = async () => {
    if (!selectedRequest) return;
    try {
      await updateDoc(doc(db, 'chats', selectedRequest.chatId), {
        requestStatus: 'accepted',
        lastUpdated: serverTimestamp(),
      });
      Alert.alert('Success', 'Chat request accepted.');
      setProfileModalVisible(false);
    } catch {
      Alert.alert('Error', 'Failed to accept the request.');
    }
  };

  const handleReject = async () => {
    if (!selectedRequest) return;
    try {
      await updateDoc(doc(db, 'chats', selectedRequest.chatId), {
        requestStatus: 'rejected',
        lastUpdated: serverTimestamp(),
      });
      Alert.alert('Info', 'Chat request rejected.');
      setProfileModalVisible(false);
    } catch {
      Alert.alert('Error', 'Failed to reject the request.');
    }
  };

  const ProfileModal = () => {
    if (!selectedRequest) return null;
    const otherUserId = selectedRequest.participants.find((uid) => uid !== user.uid);
    const otherUserData = usersData[otherUserId];

    return (
      <Modal
      visible={profileModalVisible}
      animationType="slide"
      onRequestClose={() => setProfileModalVisible(false)}
      transparent
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: isDark ? '#1c1c1c' : '#fff' }]}>
          {loadingProfile ? (
            <ActivityIndicator size="large" color="#FF6F00" style={{ marginTop: 100 }} />
          ) : (
            <>
              <View style={styles.headerImageContainer}>
                {otherUserData?.profilePicture ? (
                  <Image source={{ uri: otherUserData.profilePicture }} style={styles.profileImage} />
                ) : (
                  <View style={[styles.profileImage, styles.placeholderImageOrange]}>
                    <Text style={styles.placeholderText}>
                      {otherUserData?.name?.[0]}{otherUserData?.surname?.[0]}
                    </Text>
                  </View>
                )}
                <View style={styles.onlineBadge} />
              </View>

              <Text style={[styles.profileName, { color: isDark ? '#FFA726' : '#FF6F00' }]}>
                {otherUserData?.name} {otherUserData?.surname},{' '}
                <Text style={[styles.ageText, { color: isDark ? '#ddd' : '#333' }]}>{otherUserData?.age}</Text>
              </Text>

              <Text style={[styles.locationText, { color: isDark ? '#bbb' : '#666' }]}>{otherUserData?.city}</Text>

              <View style={styles.hobbiesContainer}>
                {(otherUserData?.hobbies || []).map((hobby, i) => (
                  <View
                    key={i}
                    style={[styles.hobbyBadge, { backgroundColor: isDark ? '#333' : '#FFE0B2' }]}
                  >
                    <Text style={[styles.hobbyText, { color: '#FF6F00' }]}>{hobby}</Text>
                  </View>
                ))}
              </View>

              <ScrollView
                style={styles.introContainer}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 20 }}
              >
                <Text style={{ color: isDark ? '#fff' : '#333', fontSize: 16, lineHeight: 22 }}>
                  {otherUserData?.introduction || 'No introduction provided.'}
                </Text>
              </ScrollView>

              <View style={styles.buttonsRow}>
                <TouchableOpacity
                  style={[styles.button, styles.acceptButton]}
                  onPress={handleAccept}
                >
                  <Text style={styles.buttonText}>Accept</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.button, styles.rejectButton]}
                  onPress={handleReject}
                >
                  <Text style={styles.buttonText}>Reject</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setProfileModalVisible(false)}
              >
                <Text style={styles.closeButtonText}>Close</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </Modal>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: isDark ? '#121212' : '#f5f5f5' }]}>
      <View style={[styles.headerContainer, { backgroundColor: isDark ? '#121212' : '#f5f5f5' } ]}>
        <Text style={[styles.headerTitle, { color: isDark ? '#FFA726' : '#FF6F00' }]}>Requests</Text>
      </View>

      <FlatList
        data={requests}
        keyExtractor={(item) => item.chatId}
        contentContainerStyle={{ paddingVertical: 12 }}
        renderItem={({ item }) => {
          const otherUserId = item.participants.find((uid) => uid !== user.uid);
          const otherUserData = usersData[otherUserId];

          return (
            <TouchableOpacity
              style={[styles.requestItem, { backgroundColor: isDark ? '#1e1e1e' : '#fff' }]}
              onPress={() => onRequestPress(item)}
              activeOpacity={0.8}
            >
              <View style={styles.listItemRow}>
                {otherUserData?.profilePicture ? (
                  <Image source={{ uri: otherUserData.profilePicture }} style={styles.listProfileImage} />
                ) : (
                  <View style={[styles.listProfileImage, styles.placeholderImageOrange]}>
                    <Text style={styles.placeholderText}>
                      {otherUserData?.name?.[0]}{otherUserData?.surname?.[0]}
                    </Text>
                  </View>
                )}
                <View style={styles.listTextContainer}>
                  <Text style={{ color: isDark ? '#fff' : '#000', fontWeight: 'bold', fontSize: 16 }}>
                    {otherUserData ? `${otherUserData.name} ${otherUserData.surname}` : 'Loading...'}
                  </Text>
                  <Text style={{ color: isDark ? '#ccc' : '#666' }}>
                    Status: {item.requestStatus}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={() => (
          <View style={styles.emptyContainer}>
            <Text style={{ color: isDark ? '#aaa' : '#888' }}>No pending chat requests.</Text>
          </View>
        )}
      />

      {profileModalVisible && <ProfileModal />}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  headerContainer: {
  paddingTop: 20,
  paddingBottom: 12,
  paddingHorizontal: 24,
  backgroundColor: '#FFFFFF',
  borderBottomWidth: 1,
  borderBottomColor: 'rgba(0,0,0,0.05)',
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.05,
  shadowRadius: 6,
  elevation: 2,
},

headerTitle: {
  fontSize: 28,
  fontWeight: '800',
  color: '#FF6F00',
  letterSpacing: 0.5,
},
  requestItem: {
    backgroundColor: '#F9F9F9',
    marginHorizontal: 20,
    marginVertical: 10,
    padding: 18,
    borderRadius: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  listItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  requestText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#222222',
    letterSpacing: 0.3,
  },
  statusText: {
    fontSize: 15,
    color: '#666666',
    marginTop: 4,
    letterSpacing: 0.2,
  },
  listProfileImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  placeholderImageOrange: {
    backgroundColor: '#FF6F00',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#FF6F00',
    shadowOpacity: 0.3,
  },
  placeholderText: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  listTextContainer: {
    marginLeft: 18,
    justifyContent: 'center',
  },

  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContent: {
    width: '100%',
    maxHeight: '90%',
    backgroundColor: '#FAFAFA',
    borderRadius: 24,
    padding: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 16,
  },
  headerImageContainer: {
    alignSelf: 'center',
    marginBottom: 24,
    position: 'relative',
  },
  profileImage: {
    width: width * 0.4,
    height: width * 0.4,
    borderRadius: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  onlineBadge: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    width: 18,
    height: 18,
    backgroundColor: '#34C759',
    borderRadius: 9,
    borderWidth: 3,
    borderColor: '#FAFAFA',
    shadowColor: '#34C759',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 3,
  },
  profileName: {
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
    color: '#222222',
    letterSpacing: 0.5,
  },
  ageText: {
    fontWeight: '600',
    color: '#888888',
  },
  locationText: {
    textAlign: 'center',
    fontSize: 17,
    color: '#555555',
    marginVertical: 8,
    letterSpacing: 0.3,
  },
  hobbiesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginVertical: 16,
  },
  hobbyBadge: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 24,
    margin: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  hobbyText: {
    fontSize: 14,
    color: '#1976D2',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  introContainer: {
    maxHeight: 140,
    marginVertical: 14,
  },
  profileIntroduction: {
    fontSize: 18,
    fontWeight: '700',
    color: '#444444',
    lineHeight: 26,
    letterSpacing: 0.3,
  },
  buttonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  button: {
    flex: 1,
    paddingVertical: 16,
    marginHorizontal: 8,
    borderRadius: 28,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  acceptButton: {
    backgroundColor: '#4CAF50',
    shadowColor: '#4CAF50',
  },
  rejectButton: {
    backgroundColor: '#E53935',
    shadowColor: '#E53935',
  },
  buttonText: {
    color: '#FAFAFA',
    fontWeight: '800',
    fontSize: 16,
    letterSpacing: 0.5,
  },
  closeButton: {
    marginTop: 24,
    alignSelf: 'center',
  },
  closeButtonText: {
    fontSize: 17,
    color: '#FF6F00',
    fontWeight: '700',
    letterSpacing: 0.3,
  },

  // Empty list
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    marginTop: 80,
  },
  emptyText: {
    fontSize: 18,
    color: '#888888',
    letterSpacing: 0.3,
  },
});

export default RequestsScreen;
