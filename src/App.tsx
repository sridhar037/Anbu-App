import React from 'react';
import { AnbuProvider, useAnbu } from './context/AnbuContext.tsx';
import { AppShell } from './components/AppShell.tsx';
import {
  SplashScreen,
  LanguageSelectionScreen,
  WelcomeOnboardingScreen,
  AuthScreen,
  OtpVerificationScreen,
  AgeConfirmationScreen,
} from './screens/OnboardingScreens.tsx';
import {
  ProfileCreationScreen,
  PhotoUploadScreen,
  RelationshipPreferencesScreen,
  PersonalityQuizScreen,
} from './screens/ProfileSetupScreens.tsx';
import {
  ConnectionPurposeScreen,
  GenderIdentityOnboardingScreen,
  GenderPreferenceOnboardingScreen,
} from './screens/ConnectionOnboardingScreens.tsx';
import { SearchPreferencesScreen } from './screens/SearchPreferencesScreen.tsx';
import { DiscoverScreen, CompatibilityDetailsScreen } from './screens/DiscoverScreens.tsx';
import {
  ConnectionsScreen,
  MessagingScreen,
  MomentsScreen,
} from './screens/ConnectionsChatMomentsScreens.tsx';
import { AiCompanionScreen } from './screens/AiCompanionScreen.tsx';
import { BlogScreen } from './screens/BlogScreen.tsx';
import {
  PremiumPricingScreen,
  PaymentCheckoutScreen,
  PaymentResultScreen,
} from './screens/BillingScreens.tsx';
import {
  ProfileSettingsScreen,
  PrivacySafetyScreen,
  VerificationScreen,
  ReportBlockScreen,
  HelpSupportScreen,
} from './screens/SettingsSafetyScreens.tsx';
import { AdminDashboardScreen } from './screens/AdminDashboardScreen.tsx';

const GlobalToastHost: React.FC = () => {
  const { toasts } = useAnbu();
  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed right-4 top-16 z-50 flex flex-col gap-2">
      {toasts.map((item) => (
        <div
          key={item.id}
          role="status"
          className={`pointer-events-auto max-w-sm rounded-2xl px-4 py-3 text-xs font-medium shadow-lg ${
            item.tone === 'error'
              ? 'bg-rose-600 text-white'
              : item.tone === 'success'
              ? 'bg-[#381B45] text-[#FFF9F7] dark:bg-[#E9B96E] dark:text-[#14091B]'
              : 'bg-white text-[#23102B] border border-[#381B45]/15 dark:bg-[#1F1029] dark:text-[#F8EFFB]'
          }`}
        >
          {item.text}
        </div>
      ))}
    </div>
  );
};

const AnbuRouter: React.FC = () => {
  const { screen, firebaseUser, authLoading, hasPendingOtp } = useAnbu();

  const renderRoute = () => {
    if (authLoading && screen === 'splash') {
      return <SplashScreen />;
    }

    // Pre-auth & onboarding screens without AppShell chrome
    if (screen === 'splash') return <SplashScreen />;
    if (screen === 'language') return <LanguageSelectionScreen />;
    if (screen === 'welcome') return <WelcomeOnboardingScreen />;
    if (screen === 'auth') return <AuthScreen />;
    if (screen === 'otp') {
      return hasPendingOtp ? <OtpVerificationScreen /> : <AuthScreen />;
    }

    if (!firebaseUser) {
      return <AuthScreen />;
    }

    if (screen === 'age_confirm') {
      return <AgeConfirmationScreen />;
    }

    if (screen === 'connection_purpose' || screen === 'gender_identity' || screen === 'gender_preference') {
      return (
        <div className="min-h-screen bg-[#FFF9F7] px-5 py-8 text-[#23102B] dark:bg-[#14091B] dark:text-[#F8EFFB]">
          {screen === 'connection_purpose' && <ConnectionPurposeScreen />}
          {screen === 'gender_identity' && <GenderIdentityOnboardingScreen />}
          {screen === 'gender_preference' && <GenderPreferenceOnboardingScreen />}
        </div>
      );
    }

    const renderInner = () => {
      switch (screen) {
        case 'profile_create':
          return <ProfileCreationScreen />;
        case 'photo_upload':
          return <PhotoUploadScreen />;
        case 'preferences':
          return <RelationshipPreferencesScreen />;
        case 'search_preferences':
          return <SearchPreferencesScreen />;
        case 'personality_quiz':
          return <PersonalityQuizScreen />;
        case 'discover':
          return <DiscoverScreen />;
        case 'compatibility_detail':
          return <CompatibilityDetailsScreen />;
        case 'likes_received':
          return <ConnectionsScreen initialTab="likes" />;
        case 'connections':
          return <ConnectionsScreen initialTab="matches" />;
        case 'messages':
          return <MessagingScreen />;
        case 'moments':
          return <MomentsScreen />;
        case 'ai_chat':
          return <AiCompanionScreen />;
        case 'blog':
          return <BlogScreen />;
        case 'premium_pricing':
          return <PremiumPricingScreen />;
        case 'checkout':
          return <PaymentCheckoutScreen />;
        case 'payment_result':
          return <PaymentResultScreen />;
        case 'profile_settings':
          return <ProfileSettingsScreen />;
        case 'privacy_safety':
          return <PrivacySafetyScreen />;
        case 'verification':
          return <VerificationScreen />;
        case 'report_block':
          return <ReportBlockScreen />;
        case 'help_support':
          return <HelpSupportScreen />;
        case 'admin':
          return <AdminDashboardScreen />;
        default:
          return <DiscoverScreen />;
      }
    };

    return <AppShell>{renderInner()}</AppShell>;
  };

  return (
    <>
      {renderRoute()}
      <GlobalToastHost />
    </>
  );
};

export default function App() {
  return (
    <AnbuProvider>
      <AnbuRouter />
    </AnbuProvider>
  );
}
