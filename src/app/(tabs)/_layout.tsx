import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Image, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MiniPlayerBar } from '@/components/MiniPlayerBar';
import { useAuth } from '@/context/AuthContext';
import { Colors } from '@/theme/colors';

export default function TabsLayout() {
  const { unreadCount, unreadInboxCount, profile, myArtist } = useAuth();
  const avatarUri = myArtist?.avatar_url || profile?.avatar_url || null;
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 10);
  const tabHeight = 58 + bottomPad;

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <Tabs
        screenOptions={{
          headerStyle: { backgroundColor: Colors.background },
          headerTintColor: Colors.textBright,
          headerShadowVisible: false,
          tabBarStyle: {
            backgroundColor: Colors.surface,
            borderTopColor: Colors.borderSubtle,
            height: tabHeight,
            paddingBottom: bottomPad,
            paddingTop: 6,
          },
          tabBarActiveTintColor: Colors.primary,
          tabBarInactiveTintColor: Colors.textMuted,
          tabBarLabelStyle: { fontSize: 9.5, fontWeight: '800' },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Home',
            headerShown: false,
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons
                name={focused ? 'home' : 'home-outline'}
                size={size}
                color={String(color)}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="stages"
          options={{
            title: 'Stages',
            headerShown: false,
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons
                name={focused ? 'mic' : 'mic-outline'}
                size={size}
                color={String(color)}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="bookings"
          options={{
            title: 'Activity',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? 'calendar' : 'calendar-outline'}
                size={21}
                color={String(color)}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="messages"
          options={{
            title: 'Messages',
            tabBarBadge: unreadInboxCount > 0 ? unreadInboxCount : undefined,
            tabBarBadgeStyle: {
              backgroundColor: Colors.primary,
              color: Colors.black,
              fontSize: 10,
              fontWeight: '900',
            },
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? 'paper-plane' : 'paper-plane-outline'}
                size={21}
                color={String(color)}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="alerts"
          options={{
            title: 'Alerts',
            tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
            tabBarBadgeStyle: {
              backgroundColor: Colors.primary,
              color: Colors.black,
              fontSize: 10,
              fontWeight: '900',
            },
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? 'notifications' : 'notifications-outline'}
                size={21}
                color={String(color)}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="studio"
          options={{
            title: 'Journey',
            tabBarIcon: ({ color, size, focused }) => (
              <View
                style={{
                  width: size + 4,
                  height: size + 2,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {avatarUri ? (
                  <Image
                    source={{ uri: avatarUri }}
                    style={{
                      width: size + 2,
                      height: size + 2,
                      borderRadius: (size + 2) / 2,
                      borderWidth: focused ? 1.75 : 1,
                      borderColor: focused ? Colors.primary : Colors.border,
                    }}
                  />
                ) : (
                  <Ionicons
                    name={focused ? 'person-circle' : 'person-circle-outline'}
                    size={size}
                    color={String(color)}
                  />
                )}
                <View
                  style={{
                    position: 'absolute',
                    right: -4,
                    bottom: -2,
                    width: 12,
                    height: 12,
                    borderRadius: 6,
                    backgroundColor: Colors.surface,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="star" size={8} color={Colors.primary} />
                </View>
              </View>
            ),
          }}
        />
      </Tabs>
      <MiniPlayerBar bottomOffset={tabHeight} />
    </View>
  );
}
