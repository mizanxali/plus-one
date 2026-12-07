// Route names and params.

import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native';

export type TabParams = {
  Nearby: undefined;
  Matches: undefined;
  Paths: undefined;
  Me: undefined;
};

export type RootParams = {
  Onboarding: undefined;
  Main: NavigatorScreenParams<TabParams>;
  Person: { id: string };
  Match: { id: string };
  Chat: { id: string };
  Finder: { id: string };
  EditProfile: undefined;
  Contacts: undefined;
  Kit: undefined;
};

export type RootProps<K extends keyof RootParams> = NativeStackScreenProps<RootParams, K>;

export type TabProps<K extends keyof TabParams> = CompositeScreenProps<
  BottomTabScreenProps<TabParams, K>,
  NativeStackScreenProps<RootParams>
>;

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootParams {}
  }
}
