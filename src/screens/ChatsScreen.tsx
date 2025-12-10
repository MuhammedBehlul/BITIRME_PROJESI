import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  Image,
  TouchableOpacity
} from 'react-native';
import { GiftedChat } from 'react-native-gifted-chat';
import { useRoute } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import {
  getFirestore,
  collection,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
  where,
  doc,
  getDoc,
  updateDoc,
  increment
} from 'firebase/firestore';
import { useThemeContext } from '../contexts/ThemeContext';

const ChatScreen = () => {
  const [messages, setMessages] = useState([]);
  const [otherUserData, setOtherUserData] = useState(null);
  const [profileModalVisible, setProfileModalVisible] = useState(false);

  const { user } = useAuth();
  const route = useRoute();
  const params = route.params || {};
  const db = getFirestore();
  const defaultImage = 'https://www.w3schools.com/howto/img_avatar.png';

  const { theme } = useThemeContext();
  const isDark = theme === 'dark';

  const { chatId, otherUserId } = params;

  const getValidAvatar = (url) => {
    return url && typeof url === 'string' && url.trim().length > 5 ? url : defaultImage;
  };

  if (!chatId || !otherUserId) {
    return (
      <View style={styles.centered}>
        <Text style={{ color: 'red', fontSize: 16 }}>
          Sohbet bilgisi eksik. Lütfen geri dönüp tekrar deneyin.
        </Text>
      </View>
    );
  }

  useEffect(() => {
    if (!chatId || !otherUserId) return;

    const fetchOtherUser = async () => {
      try {
        const docRef = doc(db, 'users', otherUserId);
        const userDoc = await getDoc(docRef);
        if (userDoc.exists()) {
          setOtherUserData(userDoc.data());
        }
      } catch (err) {
        // Hata yakalandı, ama console log kaldırıldı
      }
    };
    fetchOtherUser();
  }, [db, otherUserId]);

  useEffect(() => {
    if (!otherUserData) return;
    const q = query(
      collection(db, 'messages'),
      where('chatId', '==', chatId),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs
        .map(doc => {
          const data = doc.data();
          if (!data.createdAt) {
            return null;
          }
          return {
            _id: doc.id,
            text: data.text,
            createdAt: data.createdAt.toDate(),
            user: {
              _id: data.from,
              name: data.from === user.uid ? 'Sen' : otherUserData?.name || 'Diğer',
              avatar: data.from === user.uid ? user.photoURL : getValidAvatar(otherUserData?.profilePicture),
            },
          };
        })
        .filter(m => m !== null);

      setMessages(msgs);

      // Kullanıcının unread sayısını sıfırla
      const chatRef = doc(db, 'chats', chatId);
      updateDoc(chatRef, {
        [`unreadCounts.${user.uid}`]: 0
      }).catch(() => {
        // Hata yakalandı, console log kaldırıldı
      });
    });

    return () => {
      unsubscribe();
    };
  }, [chatId, db, user.uid, otherUserId, otherUserData]);

  const onSend = useCallback(async (newMessages = []) => {
    if (newMessages.length === 0) return;

    const { text } = newMessages[0];

    // Mesajı anlık olarak ekle
    setMessages(previousMessages =>
      GiftedChat.append(previousMessages, [
        {
          _id: new Date().getTime().toString(),
          text,
          createdAt: new Date(),
          user: {
            _id: user.uid,
            name: 'Sen',
            avatar: user.photoURL,
          },
        },
      ])
    );

    try {
      await addDoc(collection(db, 'messages'), {
        text,
        from: user.uid,
        to: otherUserId,
        chatId,
        createdAt: serverTimestamp(),
      });

      await updateDoc(doc(db, 'chats', chatId), {
        lastUpdated: serverTimestamp(),
        lastMessage: text,
        [`unreadCounts.${otherUserId}`]: increment(1),
      });
    } catch {
      // Hata yakalandı, console log kaldırıldı
    }
  }, [db, chatId, otherUserId, user.uid]);

  const ProfileModal = () => (
    <Modal
      visible={profileModalVisible}
      animationType="slide"
      onRequestClose={() => setProfileModalVisible(false)}
    >
      <ScrollView contentContainerStyle={styles.modalContainer}>
        {otherUserData?.profilePicture ? (
          <Image source={{ uri: getValidAvatar(otherUserData?.profilePicture) }} style={styles.miniAvatar} />
        ) : (
          <View style={[styles.profileImage, styles.placeholderImage]}>
            <Text style={{ fontSize: 40, color: '#888' }}>
              {otherUserData?.name?.[0]}{otherUserData?.surname?.[0]}
            </Text>
          </View>
        )}
        <Text style={styles.profileName}>{otherUserData?.name} {otherUserData?.surname}</Text>
        <Text style={styles.profileDetail}>Yaş: {otherUserData?.age}</Text>
        <Text style={styles.profileDetail}>Şehir: {otherUserData?.city}</Text>
        <Text style={styles.profileDetail}>Cinsiyet: {otherUserData?.gender}</Text>
        <Text style={styles.profileDetail}>Hobiler: {otherUserData?.hobbies?.join(', ')}</Text>
        <Text style={styles.profileIntroduction}>{otherUserData?.introduction}</Text>
        <TouchableOpacity
          style={styles.closeButton}
          onPress={() => setProfileModalVisible(false)}
        >
          <Text style={styles.closeButtonText}>Close</Text>
        </TouchableOpacity>
      </ScrollView>
    </Modal>
  );

  return (
    <>
      {otherUserData && (
        <TouchableOpacity
          style={[
            styles.profileHeader,
            { backgroundColor: isDark ? '#1a1a1a' : '#f2f2f2' } // Dark/light mode rengi
          ]}
          onPress={() => setProfileModalVisible(true)}
        >
          <Image
            source={{ uri: getValidAvatar(otherUserData?.profilePicture) }}
            style={styles.miniAvatar}
            onError={(e) => console.log('Image load error:', e.nativeEvent.error)}
          />

          <Text style={[styles.miniName, { color: isDark ? '#fff' : '#000' }]}>
            {otherUserData.name}
          </Text>
        </TouchableOpacity>

      )}

      <GiftedChat
        messages={messages}
        onSend={messages => onSend(messages)}
        user={{ _id: user.uid, name: 'Sen', avatar: user.photoURL }}
        placeholder="Mesaj yaz..."
        showUserAvatar
        showAvatarForEveryMessage
        scrollToBottom
        alwaysShowSend
      />
      <ProfileModal />
    </>
  );
};

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#121212',
    borderBottomWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  miniAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 14,
    backgroundColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  miniName: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  modalContainer: { padding: 28, alignItems: 'center' },
  profileImage: {
    width: 160,
    height: 160,
    borderRadius: 80,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  placeholderImage: {
    backgroundColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileName: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  profileDetail: {
    fontSize: 17,
    marginBottom: 8,
    letterSpacing: 0.3,
  },
  profileIntroduction: {
    fontStyle: 'italic',
    marginTop: 16,
    textAlign: 'center',
    fontSize: 16,
    color: '#555',
    lineHeight: 24,
    letterSpacing: 0.2,
  },
  closeButton: {
    marginTop: 32,
    backgroundColor: '#FF6F00',
    paddingHorizontal: 36,
    paddingVertical: 16,
    borderRadius: 16,
    shadowColor: '#FF6F00',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  closeButtonText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 17,
    letterSpacing: 0.5,
  },
});

export default ChatScreen;
