import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  getFirestore,
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  doc,
  getDoc,
} from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { useThemeContext } from '../contexts/ThemeContext';

const ChatList = () => {
  const { user } = useAuth();
  const [chats, setChats] = useState([]);
  const navigation = useNavigation();
  const db = getFirestore();
  const { theme } = useThemeContext();
  const isDark = theme === 'dark';

  useEffect(() => {
    if (!user?.uid) return;

    const chatsQuery = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', user.uid),
      where('requestStatus', '==', 'accepted'),
      orderBy('lastUpdated', 'desc')
    );

    const unsubscribe = onSnapshot(chatsQuery, async (snapshot) => {

      const chatsData = await Promise.all(
        snapshot.docs.map(async (docSnap) => {
          const chat = docSnap.data();
          const chatId = docSnap.id;
          const otherUserId = chat.participants.find((id) => id !== user.uid);

          let otherUserData = null;
          if (otherUserId) {
            const otherUserDoc = await getDoc(doc(db, 'users', otherUserId));
            if (otherUserDoc.exists()) {
              otherUserData = otherUserDoc.data();
              
            }else {
            console.warn('[ChatList] otherUserId kullanıcı bulunamadı');
          }
          }

          const unreadCount = chat.unreadCounts?.[user.uid] ?? 0;

          return {
            id: chatId,
            lastMessage: chat.lastMessage || '',
            lastUpdated: chat.lastUpdated ? chat.lastUpdated.toDate() : new Date(),
            otherUserId,
            otherUserName: otherUserData
              ? `${otherUserData.name} ${otherUserData.surname}`
              : 'Unknown',
            otherUserProfilePicture: otherUserData?.profilePicture || null,
            unreadCount,
          };
        })
      );
      setChats(chatsData);
    });

    return () => unsubscribe();
  }, [user]);

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={[styles.chatItem, { backgroundColor: isDark ? '#1e1e1e' : '#fff' }]}
      onPress={() =>
        navigation.navigate('ChatsScreen', {
          chatId: item.id,
          otherUserId: item.otherUserId,
        })
      }
    >
      <View style={styles.avatarContainer}>
        {item.otherUserProfilePicture ? (
          <Image source={{ uri: item.otherUserProfilePicture }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Text style={[styles.avatarText , { color: isDark ? '#000' : '#fff', fontWeight: 'bold' }]}>
              {item.otherUserName.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
      </View>

      <View style={[styles.chatContent, { backgroundColor: isDark ? '#1a1a1a' : '#fff' }]}>
  <View style={styles.chatHeader}>
    <Text style={[styles.name, { color: isDark ? '#fff' : '#000' }]} numberOfLines={1}>
      {item.otherUserName}
    </Text>

    {item.unreadCount > 0 && (
      <View style={styles.unreadBadge}>
        <Text style={styles.unreadBadgeText}>{item.unreadCount}</Text>
      </View>
    )}

    <Text style={[styles.date, { color: isDark ? '#aaa' : '#555' }]}>
      {item.lastUpdated.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })}
    </Text>
  </View>

  <Text style={[styles.lastMessage, { color: isDark ? '#ccc' : '#666' }]} numberOfLines={1}>
    {item.lastMessage || 'No messages yet'}
  </Text>
</View>
    </TouchableOpacity>
  );

  if (!user) {
  return (
    <View style={[styles.container, { backgroundColor: isDark ? '#121212' : '#fff' }]}>
      <Text style={{ color: isDark ? '#fff' : '#000' }}>You need to log in.</Text>
    </View>
  );
}

return (
  <View style={{ flex: 1, backgroundColor: isDark ? '#121212' : '#fff' }}>
    <View style={[styles.header, { backgroundColor: isDark ? '#1f1f1f' : '#f5f5f5' }]}>
      <Text style={[styles.headerTitle, { color: isDark ? '#fff' : '#000' }]}>Chats</Text>
    </View>

    {chats.length === 0 ? (
      <View style={[styles.container, { backgroundColor: isDark ? '#121212' : '#fff' }]}>
        <Text style={{ color: isDark ? '#ccc' : '#666' }}>No chats yet.</Text>
      </View>
    ) : (
      <FlatList
        data={chats}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        style={{ backgroundColor: isDark ? '#121212' : '#fff' }}
      />
    )}
  </View>
);
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { flex: 1, backgroundColor: '#f9f9f9' },
  header: {
  flexDirection: 'row',
  justifyContent: 'flex-start',
  alignItems: 'center',
  paddingTop: 50,
  paddingBottom: 20,
  paddingHorizontal: 24,
  backgroundColor: '#fff',
  borderBottomWidth: 1,
  borderBottomColor: 'rgba(0,0,0,0.05)',
  elevation: 3,
  shadowColor: '#000',
  shadowOpacity: 0.08,
  shadowOffset: { width: 0, height: 3 },
  shadowRadius: 8,
},
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#333',
    letterSpacing: 0.5,
  },
  chatItem: {
    flexDirection: 'row',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
    backgroundColor: '#fff',
  },
  avatarContainer: {
    marginRight: 14,
  },
  avatarPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFA726',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#FFA726',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  avatarText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 22,
    letterSpacing: 0.5,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  chatContent: {
    flex: 1,
    justifyContent: 'center',
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    marginBottom: 6,
  },
  name: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111',
    flexShrink: 1,
    marginRight: 6,
    letterSpacing: 0.3,
  },
  date: {
    fontSize: 13,
    color: '#999',
    marginLeft: 'auto',
    letterSpacing: 0.2,
  },
  lastMessage: {
    fontSize: 15,
    color: '#666',
    letterSpacing: 0.2,
  },
  unreadBadge: {
    backgroundColor: '#FF3B30',
    borderRadius: 12,
    minWidth: 24,
    paddingHorizontal: 8,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
    shadowColor: '#FF3B30',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 3,
  },
  unreadBadgeText: {
    color: 'white',
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 0.3,
  },
});

export default ChatList;
