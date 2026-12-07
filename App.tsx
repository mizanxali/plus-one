import { useEffect } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  DarkTheme,
  NavigationContainer,
  useNavigation,
  type Theme,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  createBottomTabNavigator,
  type BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import { useFrameClockDriver } from './src/clock';
import { Backdrop } from './src/graphics/Backdrop';
import { useCalm } from './src/motion';
import { boot } from './src/boot';
import { useMyProfile } from './src/me';
import { useNewMatches } from './src/likes';
import { TabBar } from './src/TabBar';
import type { RootParams, TabParams } from './src/nav';
import { C, F } from './src/theme';
import { Onboarding } from './src/screens/Onboarding';
import { Nearby } from './src/screens/Nearby';
import { Matches } from './src/screens/Matches';
import { Paths } from './src/screens/Paths';
import { Me } from './src/screens/Me';
import { Person } from './src/screens/Person';
import { MatchMoment } from './src/screens/MatchMoment';
import { Chat } from './src/screens/Chat';
import { Finder } from './src/screens/Finder';
import { EditProfile } from './src/screens/EditProfile';
import { Contacts } from './src/screens/Contacts';
import { Kit } from './src/screens/Kit';

const Stack = createNativeStackNavigator<RootParams>();
const Tabs = createBottomTabNavigator<TabParams>();

// Every screen is transparent: the one Backdrop behind the navigator shows
// through, so the gradient never restarts between screens.
const theme: Theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: 'transparent',
    card: 'transparent',
    border: 'transparent',
    primary: C.ink,
    text: C.ink,
  },
  fonts: {
    regular: { fontFamily: F.regular, fontWeight: 'normal' },
    medium: { fontFamily: F.medium, fontWeight: 'normal' },
    bold: { fontFamily: F.semibold, fontWeight: 'normal' },
    heavy: { fontFamily: F.semibold, fontWeight: 'normal' },
  },
};

const renderTabBar = (props: BottomTabBarProps) => <TabBar {...props} />;

function Main() {
  return (
    <Tabs.Navigator
      tabBar={renderTabBar}
      screenOptions={{
        headerShown: false,
        sceneStyle: styles.transparent,
        animation: 'fade',
        freezeOnBlur: true,
      }}
    >
      <Tabs.Screen name="Nearby" component={Nearby} />
      <Tabs.Screen name="Matches" component={Matches} />
      <Tabs.Screen name="Paths" component={Paths} />
      <Tabs.Screen name="Me" component={Me} />
    </Tabs.Navigator>
  );
}

/** Opens the "it’s a match" moment whenever a new match lands. */
function MatchWatcher() {
  const queue = useNewMatches();
  const nav = useNavigation();
  const next = queue[0];
  useEffect(() => {
    if (next) nav.navigate('Match', { id: next });
  }, [next, nav]);
  return null;
}

export default function App() {
  useFrameClockDriver(useCalm());
  const profile = useMyProfile();
  useEffect(() => {
    void boot();
  }, []);

  return (
    <GestureHandlerRootView style={styles.fill}>
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" />
        <View style={styles.fill}>
          <Backdrop />
          <NavigationContainer theme={theme}>
            {profile ? <MatchWatcher /> : null}
            <Stack.Navigator
              screenOptions={{
                headerShown: false,
                contentStyle: styles.transparent,
                animation: 'fade',
              }}
            >
              {profile ? (
                <>
                  <Stack.Screen name="Main" component={Main} />
                  <Stack.Screen name="Chat" component={Chat} />
                  <Stack.Group
                    screenOptions={{
                      presentation: 'transparentModal',
                      animation: 'fade_from_bottom',
                    }}
                  >
                    <Stack.Screen name="Person" component={Person} />
                    <Stack.Screen name="EditProfile" component={EditProfile} />
                    <Stack.Screen name="Contacts" component={Contacts} />
                    <Stack.Screen name="Kit" component={Kit} />
                  </Stack.Group>
                  <Stack.Group
                    screenOptions={{
                      presentation: 'transparentModal',
                      animation: 'fade',
                      gestureEnabled: false,
                    }}
                  >
                    <Stack.Screen name="Match" component={MatchMoment} />
                    <Stack.Screen name="Finder" component={Finder} />
                  </Stack.Group>
                </>
              ) : (
                <Stack.Screen name="Onboarding" component={Onboarding} />
              )}
            </Stack.Navigator>
          </NavigationContainer>
        </View>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.night },
  transparent: { backgroundColor: 'transparent' },
});
