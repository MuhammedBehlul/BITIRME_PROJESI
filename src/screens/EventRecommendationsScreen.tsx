// src/screens/EventRecommendationsScreen.tsx
import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, Dimensions } from 'react-native';
import axios from 'axios';
import { useThemeContext } from '../contexts/ThemeContext'; // yolunu kontrol et
import { Ionicons } from '@expo/vector-icons';

const screenWidth = Dimensions.get('window').width;

const EventRecommendationsScreen = ({ route }: any) => {
  const { userIds } = route.params; // örn: ["uid1", "uid2"]
  const { theme } = useThemeContext();
  const isDark = theme === 'dark';

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const response = await axios.get(
          `http://10.0.2.2:8000/recommendations?user_ids=${userIds.join(',')}`
        );
        setEvents(response.data.recommendations);
      } catch (error) {
        console.error("Etkinlikler alınamadı:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, []);

  const renderItem = ({ item }: any) => (
    <View
      style={[
        styles.card,
        { backgroundColor: isDark ? '#333' : '#f9f9f9', shadowColor: isDark ? '#000' : '#aaa' },
      ]}
    >
      <Text style={[styles.title, { color: isDark ? '#FFA726' : '#FF6F00' }]}>{item.title}</Text>
      <Text style={[styles.location, { color: isDark ? '#ccc' : '#555' }]}>
        📍 {item.location}
      </Text>
      <View style={styles.scoreContainer}>
        <Ionicons name="trending-up" size={16} color={isDark ? '#FFA726' : '#FF6F00'} />
        <Text style={[styles.scoreText, { color: isDark ? '#FFA726' : '#FF6F00' }]}>
          {item.score.toFixed(2)}
        </Text>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: isDark ? '#121212' : '#fff' }]}>
        <ActivityIndicator size="large" color={isDark ? '#FFA726' : '#FF6F00'} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: isDark ? '#121212' : '#fff' }]}>
      <Text style={[styles.header, { color: isDark ? '#FFA726' : '#FF6F00' }]}>
        Suggested Events
      </Text>
      <FlatList
        data={events}
        renderItem={renderItem}
        keyExtractor={(item, index) => `${item.title}-${index}`}
        contentContainerStyle={{ paddingBottom: 20 }}
      />
    </View>
  );
};

export default EventRecommendationsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  header: {
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 28,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  card: {
    width: screenWidth * 0.9,
    borderRadius: 20,
    padding: 24,
    marginBottom: 20,
    alignSelf: 'center',
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 16,
    elevation: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 12,
    letterSpacing: 0.3,
  },
  location: {
    fontSize: 16,
    marginBottom: 14,
    letterSpacing: 0.2,
  },
  scoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scoreText: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
