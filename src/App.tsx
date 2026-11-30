import AboutScreen from './components/AboutScreen';
import ApplicationsScreen from './components/ApplicationsScreen';
import CheckScreen from './components/CheckScreen';
import FormsScreen from './components/FormsScreen';
import LanguageWelcomeScreen from './components/LanguageWelcomeScreen';
import PreviewScreen from './components/PreviewScreen';
import SaathiShell from './components/SaathiShell';
import SchemesScreen from './components/SchemesScreen';
import SettingsScreen from './components/SettingsScreen';
import TakeWithMeScreen from './components/TakeWithMeScreen';
import TalkScreen from './components/TalkScreen';
import { AppProvider, useAppStore } from './state/store';

function VoiceSchemeSaathiRouter() {
  const { state } = useAppStore();

  return (
    <SaathiShell>
      {state.screen === 'welcome' && <LanguageWelcomeScreen />}
      {state.screen === 'talk' && <TalkScreen />}
      {state.screen === 'schemes' && <SchemesScreen />}
      {state.screen === 'forms' && <FormsScreen />}
      {state.screen === 'check' && <CheckScreen />}
      {state.screen === 'preview' && <PreviewScreen />}
      {state.screen === 'take' && <TakeWithMeScreen />}
      {state.screen === 'applications' && <ApplicationsScreen />}
      {state.screen === 'settings' && <SettingsScreen />}
      {state.screen === 'about' && <AboutScreen />}
    </SaathiShell>
  );
}

export default function App() {
  return (
    <AppProvider>
      <VoiceSchemeSaathiRouter />
    </AppProvider>
  );
}
