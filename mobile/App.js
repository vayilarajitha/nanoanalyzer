import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Image, ActivityIndicator } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from './src/constants/theme';
import Header from './src/components/Header';
import SidebarDrawer from './src/components/SidebarDrawer';
import ErrorBoundary from './src/components/ErrorBoundary';
import { FloatingChatbotWidget } from './src/components/WebUI';
import {
  hydrateStore,
  syncPublicStats,
  syncAllFromPhpBackend,
  getCurrentUser,
  getNotifications,
  logoutAccount,
  subscribeToStore,
} from './src/services/storage';
import { pingBackend } from './src/services/backend';

import LandingScreen from './src/screens/LandingScreen';
import LoginScreen from './src/screens/LoginScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import PredictScreen from './src/screens/PredictScreen';
import AnalyticsScreen from './src/screens/AnalyticsScreen';
import ResultsScreen from './src/screens/ResultsScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import LabHubScreen from './src/screens/LabHubScreen';
import DatasetsScreen from './src/screens/DatasetsScreen';
import ExperimentsScreen from './src/screens/ExperimentsScreen';
import ReportsScreen from './src/screens/ReportsScreen';
import ChatbotScreen from './src/screens/ChatbotScreen';
import NotificationsScreen from './src/screens/NotificationsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import ContactScreen from './src/screens/ContactScreen';
import AdminScreen from './src/screens/AdminScreen';

const AuthStack = createNativeStackNavigator();
const MainStack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const AppDrawer = createDrawerNavigator();

const TAB_ROUTES = new Set(['dashboard', 'predict', 'analytics', 'history', 'labhub']);

const NAV_THEME = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: COLORS.cyan,
    background: COLORS.background,
    card: COLORS.sidebarBg,
    text: '#ffffff',
    border: COLORS.surfaceBorder,
    notification: COLORS.danger,
  },
};

function navigateUnified(navigation, target, params) {
  if (TAB_ROUTES.has(target)) {
    navigation.navigate('MainTabs', { screen: target, params });
  } else {
    navigation.navigate(target, params);
  }
}

function MainTabsNavigator({ navigation: drawerNav, appProps }) {
  const { unreadCount, backendConnected, onSelectResult, onLogout } = appProps;

  return (
    <Tab.Navigator
      initialRouteName="dashboard"
      screenOptions={({ route, navigation }) => ({
        headerShown: true,
        header: () => (
          <Header
            routeName={route.name}
            showBack={false}
            onOpenMenu={() => drawerNav.toggleDrawer()}
            onNavigate={(target, params) => navigateUnified(navigation, target, params)}
            unreadCount={unreadCount}
            backendConnected={backendConnected}
          />
        ),
        tabBarStyle: {
          backgroundColor: COLORS.sidebarBg,
          borderTopWidth: 1,
          borderTopColor: COLORS.surfaceBorder,
          height: 66,
          paddingBottom: 9,
          paddingTop: 6,
        },
        tabBarActiveTintColor: COLORS.cyan,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarIcon: ({ focused, color }) => {
          const icons = {
            dashboard: focused ? 'grid' : 'grid-outline',
            predict: focused ? 'hardware-chip' : 'hardware-chip-outline',
            analytics: focused ? 'bar-chart' : 'bar-chart-outline',
            history: focused ? 'time' : 'time-outline',
            labhub: focused ? 'apps' : 'apps-outline',
          };
          return <Ionicons name={icons[route.name] || 'ellipse'} size={21} color={color} />;
        },
      })}
    >
      <Tab.Screen name="dashboard" options={{ tabBarLabel: 'Home' }}>
        {({ navigation }) => (
          <DashboardScreen
            onNavigate={(target, params) => navigateUnified(navigation, target, params)}
            onViewResult={(item) => onSelectResult(navigation, item)}
          />
        )}
      </Tab.Screen>

      <Tab.Screen name="predict" options={{ tabBarLabel: 'Predict' }}>
        {({ navigation }) => (
          <PredictScreen
            onNavigate={(target, params) => navigateUnified(navigation, target, params)}
            onViewResult={(item) => onSelectResult(navigation, item)}
          />
        )}
      </Tab.Screen>

      <Tab.Screen name="analytics" component={AnalyticsScreen} options={{ tabBarLabel: 'Analytics' }} />

      <Tab.Screen name="history" options={{ tabBarLabel: 'History' }}>
        {({ navigation }) => (
          <HistoryScreen
            onNavigate={(target, params) => navigateUnified(navigation, target, params)}
            onViewResult={(item) => onSelectResult(navigation, item)}
          />
        )}
      </Tab.Screen>

      <Tab.Screen name="labhub" options={{ tabBarLabel: 'Lab Hub' }}>
        {({ navigation }) => (
          <LabHubScreen
            onNavigate={(target, params) => navigateUnified(navigation, target, params)}
            onLogout={onLogout}
          />
        )}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

function MainStackNavigator({ navigation: drawerNav, appProps }) {
  const { user, selectedResult, unreadCount, backendConnected, setBackendConnected, onSelectResult } = appProps;

  return (
    <MainStack.Navigator
      initialRouteName="MainTabs"
      screenOptions={({ route, navigation }) => ({
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: COLORS.background },
        headerShown: true,
        header: () => (
          <Header
            routeName={route.name}
            showBack={true}
            onGoBack={() => navigation.goBack()}
            onNavigate={(target, params) => navigateUnified(navigation, target, params)}
            unreadCount={unreadCount}
            backendConnected={backendConnected}
          />
        ),
      })}
    >
      <MainStack.Screen name="MainTabs" options={{ headerShown: false }}>
        {() => <MainTabsNavigator navigation={drawerNav} appProps={appProps} />}
      </MainStack.Screen>

      <MainStack.Screen name="results">
        {({ navigation, route }) => (
          <ResultsScreen
            resultItem={route.params?.resultItem || selectedResult}
            onNavigate={(target, params) => navigateUnified(navigation, target, params)}
          />
        )}
      </MainStack.Screen>

      <MainStack.Screen name="datasets" component={DatasetsScreen} />
      <MainStack.Screen name="experiments" component={ExperimentsScreen} />

      <MainStack.Screen name="reports">
        {({ navigation }) => (
          <ReportsScreen onViewResult={(item) => onSelectResult(navigation, item)} />
        )}
      </MainStack.Screen>

      <MainStack.Screen name="chatbot" component={ChatbotScreen} />
      <MainStack.Screen name="notifications" component={NotificationsScreen} />
      <MainStack.Screen name="profile" component={ProfileScreen} />

      <MainStack.Screen name="settings">
        {() => <SettingsScreen onBackendChange={setBackendConnected} />}
      </MainStack.Screen>

      <MainStack.Screen name="contact" component={ContactScreen} />

      {user?.role === 'admin' && (
        <MainStack.Screen name="admin" component={AdminScreen} />
      )}
    </MainStack.Navigator>
  );
}

export default function App() {
  const [hydrated, setHydrated] = useState(false);
  const [user, setUser] = useState(getCurrentUser());
  const [selectedResult, setSelectedResult] = useState(null);
  const [backendConnected, setBackendConnected] = useState(false);
  const [currentRouteName, setCurrentRouteName] = useState('Landing');
  const [unreadCount, setUnreadCount] = useState(
    getNotifications().filter((n) => !n.is_read).length
  );
  const navigationRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      await hydrateStore();
      if (!mounted) return;
      setUser(getCurrentUser());
      setUnreadCount(getNotifications().filter((n) => !n.is_read).length);
      setHydrated(true);
      const res = await pingBackend();
      if (mounted) setBackendConnected(Boolean(res.ok));
      if (getCurrentUser()) {
        await syncAllFromPhpBackend();
      } else {
        await syncPublicStats();
      }
    })();

    const unsub = subscribeToStore(() => {
      setUser(getCurrentUser());
      setUnreadCount(getNotifications().filter((n) => !n.is_read).length);
    });
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  const handleSelectResult = (navigation, item) => {
    setSelectedResult(item);
    navigation.navigate('results', { resultItem: item });
  };

  const handleLogout = async () => {
    await logoutAccount();
    setSelectedResult(null);
  };

  if (!hydrated) {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.splashSafe} edges={['top', 'bottom']}>
          <ExpoStatusBar style="light" backgroundColor={COLORS.background} />
          <Image source={require('./assets/icon.png')} style={styles.splashLogo} />
          <ActivityIndicator size="large" color={COLORS.cyan} style={{ marginTop: 18 }} />
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  const appProps = {
    user,
    selectedResult,
    unreadCount,
    backendConnected,
    setBackendConnected,
    onSelectResult: handleSelectResult,
    onLogout: handleLogout,
  };

  const fabBottomOffset = user && TAB_ROUTES.has(currentRouteName) ? 78 : 22;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.safeArea, !user && styles.safeAreaPublic]} edges={['top', 'bottom']}>
        <ExpoStatusBar style="light" backgroundColor={user ? COLORS.sidebarBg : COLORS.background} />

        <ErrorBoundary>
          <NavigationContainer
            ref={navigationRef}
            theme={NAV_THEME}
            onReady={() => {
              setCurrentRouteName(navigationRef.current?.getCurrentRoute()?.name || (user ? 'dashboard' : 'Landing'));
            }}
            onStateChange={() => {
              const name = navigationRef.current?.getCurrentRoute()?.name;
              if (name) setCurrentRouteName(name);
            }}
          >
            {!user ? (
              <AuthStack.Navigator
                initialRouteName="Landing"
                screenOptions={{
                  headerShown: false,
                  animation: 'slide_from_right',
                  contentStyle: { backgroundColor: COLORS.background },
                }}
              >
                <AuthStack.Screen name="Landing">
                  {({ navigation }) => (
                    <LandingScreen
                      onGoLogin={() => navigation.navigate('Login', { initialMode: 'login' })}
                      onGoRegister={() => navigation.navigate('Login', { initialMode: 'register' })}
                      onGoDashboard={() => {}}
                      onGoContact={() => navigation.navigate('ContactPublic')}
                    />
                  )}
                </AuthStack.Screen>

                <AuthStack.Screen
                  name="Login"
                  options={{
                    headerShown: true,
                    title: 'Account Access',
                    headerStyle: { backgroundColor: COLORS.sidebarBg },
                    headerTintColor: COLORS.cyan,
                    headerTitleStyle: { color: '#ffffff', fontWeight: '700', fontSize: 16 },
                  }}
                >
                  {({ navigation, route }) => (
                    <LoginScreen
                      initialMode={route.params?.initialMode || 'login'}
                      onSuccess={() => {}}
                      onBackHome={() => navigation.navigate('Landing')}
                    />
                  )}
                </AuthStack.Screen>

                <AuthStack.Screen
                  name="ContactPublic"
                  options={{
                    headerShown: true,
                    title: 'Support & Contact',
                    headerStyle: { backgroundColor: COLORS.sidebarBg },
                    headerTintColor: COLORS.cyan,
                    headerTitleStyle: { color: '#ffffff', fontWeight: '700', fontSize: 16 },
                  }}
                >
                  {() => <ContactScreen />}
                </AuthStack.Screen>
              </AuthStack.Navigator>
            ) : (
              <AppDrawer.Navigator
                initialRouteName="MainStack"
                drawerContent={(props) => (
                  <SidebarDrawer
                    {...props}
                    userRole={user?.role}
                    onLogout={handleLogout}
                  />
                )}
                screenOptions={{
                  drawerStyle: { backgroundColor: COLORS.sidebarBg, width: 260 },
                  drawerType: 'front',
                  swipeEnabled: true,
                  overlayColor: 'rgba(0, 0, 0, 0.6)',
                  headerShown: false,
                }}
              >
                <AppDrawer.Screen name="MainStack">
                  {({ navigation }) => (
                    <MainStackNavigator navigation={navigation} appProps={appProps} />
                  )}
                </AppDrawer.Screen>
              </AppDrawer.Navigator>
            )}
          </NavigationContainer>

          {(!user || currentRouteName !== 'chatbot') && (
            <FloatingChatbotWidget bottomOffset={fabBottomOffset} />
          )}
        </ErrorBoundary>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.sidebarBg },
  safeAreaPublic: { backgroundColor: COLORS.background },
  splashSafe: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashLogo: {
    width: 72,
    height: 72,
    borderRadius: 16,
  },
});
