import { useState } from 'react';
import { useApp } from '@/store/AppStore';
import { useTheme } from '@/hooks/useTheme';
import { BottomNav } from '@/components/BottomNav';
import { Onboarding } from '@/screens/Onboarding';
import { HomeScreen } from '@/screens/Home';
import { CalendarScreen } from '@/screens/Calendar';
import { ProgressScreen } from '@/screens/Progress';
import { FreeMealsScreen } from '@/screens/FreeMeals';
import { SettingsScreen } from '@/screens/Settings';

export type Screen = 'home' | 'calendar' | 'progress' | 'free' | 'settings';

export default function App() {
  const { ready, settings } = useApp();
  const [screen, setScreen] = useState<Screen>('home');
  const [dateFocus, setDateFocus] = useState<string | undefined>();
  useTheme(settings.theme);

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-bg text-muted">
        <span className="animate-pulse font-display text-xl">Equilibrio</span>
      </div>
    );
  }

  if (!settings.onboarded) {
    return <Onboarding />;
  }

  const goToDate = (date: string) => {
    setDateFocus(date);
    setScreen('calendar');
  };

  return (
    <div className="mx-auto min-h-dvh max-w-md bg-bg">
      <main className="px-4 pb-28 pt-6 safe-top">
        {screen === 'home' && <HomeScreen onOpenDate={goToDate} onNavigate={setScreen} />}
        {screen === 'calendar' && <CalendarScreen focusDate={dateFocus} onClearFocus={() => setDateFocus(undefined)} />}
        {screen === 'progress' && <ProgressScreen />}
        {screen === 'free' && <FreeMealsScreen />}
        {screen === 'settings' && <SettingsScreen />}
      </main>
      <BottomNav current={screen} onNavigate={setScreen} />
    </div>
  );
}
