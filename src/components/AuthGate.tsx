import React, { useEffect } from 'react';
import { Lock } from 'lucide-react';
import LoadingScreen from './LoadingScreen';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import { checkAuth } from '../api/auth';
import { sessionExpired } from '../redux/slices/AuthSlice';
import { LoginScreen, SetupScreen, UnreachableScreen } from '../screens/auth/AuthScreens';
import { t } from '../i18n';

/** Shows the app only to a signed-in user; otherwise setup or sign-in. */
const AuthGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const dispatch = useAppDispatch();
  const { status, error } = useAppSelector((s) => s.auth);

  useEffect(() => {
    dispatch(checkAuth());
    // main process: the server rejected our session
    return window.api.onAuthExpired(() => dispatch(sessionExpired()));
  }, [dispatch]);

  switch (status) {
    case 'checking':
      return <LoadingScreen Icon={Lock} title={t('Connecting…')} />;
    case 'unreachable':
      return <UnreachableScreen message={error} onRetry={() => dispatch(checkAuth())} />;
    case 'needsSetup':
      return <SetupScreen />;
    case 'signedOut':
      return <LoginScreen />;
    case 'signedIn':
      return <>{children}</>;
  }
};

export default AuthGate;
