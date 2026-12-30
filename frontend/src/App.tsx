import { MotionConfig } from 'framer-motion';
import { AuthProvider } from '@/context/AuthContext';
import { GoogleDriveProvider } from '@/context/GoogleDriveContext';
import { LearnQuestStoreProvider } from '@/context/LearnQuestStore';
import { ThemeProvider } from '@/context/ThemeContext';
import { AppRouter } from '@/routes/AppRouter';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <GoogleDriveProvider>
            <LearnQuestStoreProvider>
              <AppRouter />
            </LearnQuestStoreProvider>
          </GoogleDriveProvider>
        </AuthProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}

export default App;
