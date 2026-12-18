import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { appStore, useApp } from './store/useApp';
import { useUi } from './store/uiStore';
import { useNav, screenKey, type Screen } from './nav/nav';
import { hydrateMediaUrls, setMediaDb } from './lib/media';
import { attachPersistence, getAllMediaBlobs, loadSnapshot, openAppDb, type PersistenceHandle } from './store/persist';
import { hydrateState } from './store/persistHelpers';
import { AuthScreens } from './screens/AuthScreens';
import { HomeScreen } from './screens/HomeScreen';
import { ExploreScreen } from './screens/ExploreScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { SearchScreen } from './screens/SearchScreen';
import { HashtagScreen } from './screens/HashtagScreen';
import { ActivityScreen } from './screens/ActivityScreen';
import { MessagesScreen } from './screens/MessagesScreen';
import { EditProfileScreen } from './screens/EditProfileScreen';
import { FollowersScreen } from './screens/FollowersScreen';
import { SavedScreen } from './screens/SavedScreen';
import { ModalHost } from './components/Sheets';
import { BottomNav } from './components/BottomNav';
import { Icon } from './components/Icon';
import { Spinner, ToastHost } from './components/ui';
import { cn } from './lib/cn';

const ReelsScreen = lazy(() => import('./screens/ReelsScreen').then((m) => ({ default: m.ReelsScreen })));
const CreateScreen = lazy(() => import('./screens/CreateScreen').then((m) => ({ default: m.CreateScreen })));
const ChatScreen = lazy(() => import('./screens/ChatScreen').then((m) => ({ default: m.ChatScreen })));
const PostScreen = lazy(() => import('./screens/PostScreen').then((m) => ({ default: m.PostScreen })));
const SettingsScreen = lazy(() => import('./screens/SettingsScreen').then((m) => ({ default: m.SettingsScreen })));

function Splash() {
  return (
    <div className="app-shell">
      <div className="app-frame" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div className="flex flex-col items-center gap-3">
          <span
            className="wordmark-spark"
            style={{ width: 46, height: 46, borderRadius: 15, animation: 'pulse-soft 1.2s ease infinite' }}
          >
            <Icon name="camera" size={23} />
          </span>
          <span className="wordmark" style={{ fontSize: 40 }}>
            InstaClone
          </span>
          <span className="text-[12px] text-ink3">On this device · works offline</span>
        </div>
      </div>
    </div>
  );
}

function ScreenLoader() {
  return (
    <div className="screen" style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Spinner large />
    </div>
  );
}

function CreateLoader() {
  return (
    <div className="screen" style={{ zIndex: 40, alignItems: 'center', justifyContent: 'center' }}>
      <Spinner large />
    </div>
  );
}

function renderScreen(screen: Screen) {
  switch (screen.name) {
    case 'home':
      return <HomeScreen />;
    case 'explore':
      return <ExploreScreen />;
    case 'reels':
      return (
        <Suspense fallback={<ScreenLoader />}>
          <ReelsScreen />
        </Suspense>
      );
    case 'profile':
      return <ProfileScreen userId={screen.userId} />;
    case 'post':
      return (
        <Suspense fallback={<ScreenLoader />}>
          <PostScreen postId={screen.postId} />
        </Suspense>
      );
    case 'search':
      return <SearchScreen />;
    case 'hashtag':
      return <HashtagScreen tag={screen.tag} />;
    case 'activity':
      return <ActivityScreen />;
    case 'messages':
      return <MessagesScreen />;
    case 'chat':
      return (
        <Suspense fallback={<ScreenLoader />}>
          <ChatScreen chatId={screen.chatId} />
        </Suspense>
      );
    case 'editProfile':
      return <EditProfileScreen />;
    case 'settings':
      return (
        <Suspense fallback={<ScreenLoader />}>
          <SettingsScreen />
        </Suspense>
      );
    case 'followers':
      return <FollowersScreen userId={screen.userId} initialTab={screen.tab} />;
    case 'saved':
      return <SavedScreen />;
    default:
      return <HomeScreen />;
  }
}

function MainApp() {
  const stack = useNav((s) => s.stack);
  const creating = useUi((s) => s.creating);
  const screen = stack[stack.length - 1] ?? ({ name: 'home' } as Screen);
  const key = `${screenKey(screen)}:${stack.length}`;
  const pushed = stack.length > 1;
  const isTabRoot =
    stack.length === 1 &&
    (screen.name === 'home' || screen.name === 'explore' || screen.name === 'reels' || screen.name === 'profile');
  const showNav = isTabRoot && !creating;

  return (
    <div className="app-shell">
      <div className="app-frame">
        <div key={key} className={cn('absolute inset-0', pushed && 'screen-push')}>
          {renderScreen(screen)}
        </div>
        {creating ? (
          <Suspense fallback={<CreateLoader />}>
            <CreateScreen />
          </Suspense>
        ) : null}
        <BottomNav visible={showNav} />
        <ModalHost />
        <ToastHost />
      </div>
    </div>
  );
}

export function App() {
  const [booted, setBooted] = useState(false);
  const currentUserId = useApp((s) => s.currentUserId);
  const settings = useApp((s) => s.settings);
  const persistRef = useRef<PersistenceHandle | null>(null);

  // Boot: open IndexedDB, hydrate the snapshot (or keep the seed), attach persistence.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const db = await openAppDb();
        if (db) {
          setMediaDb(db);
          const blobs = await getAllMediaBlobs(db);
          hydrateMediaUrls(blobs);
          if (cancelled) return;
          const raw = await loadSnapshot(db);
          const data = hydrateState(raw);
          if (cancelled) return;
          if (data) appStore.getState().hydrate(data);
          persistRef.current = attachPersistence(appStore, db);
        }
      } catch {
        // A broken local database must never block the app: keep the in-memory seed.
      }
      if (cancelled) return;
      useNav.getState().init();
      setBooted(true);
      if (Capacitor.isNativePlatform()) {
        try {
          await SplashScreen.hide({ fadeOutDuration: 180 });
        } catch {
          // Splash may already be hidden.
        }
      }
    })();
    return () => {
      cancelled = true;
      persistRef.current?.dispose();
      persistRef.current = null;
    };
  }, []);

  // Theme + reduced motion.
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const dark =
        settings.theme === 'dark' ||
        (settings.theme === 'system' &&
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-color-scheme: dark)').matches);
      root.dataset.theme = dark ? 'dark' : 'light';
      root.dataset.reduceMotion = settings.reduceMotion ? 'true' : 'false';
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', dark ? '#08080a' : '#ffffff');
      if (Capacitor.isNativePlatform()) {
        void StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }).catch(() => {});
      }
    };
    apply();
    if (settings.theme !== 'system' || typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => apply();
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, [settings.theme, settings.reduceMotion]);

  // Android hardware back: close modal → close create → pop screen → go home → exit.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let remove: (() => void) | null = null;
    void CapApp.addListener('backButton', () => {
      const ui = useUi.getState();
      if (ui.modals.length > 0) {
        ui.closeModal();
        return;
      }
      if (ui.creating) {
        ui.closeCreate();
        return;
      }
      const handled = useNav.getState().goBack();
      if (!handled) void CapApp.exitApp();
    }).then((handle) => {
      remove = () => {
        void handle.remove();
      };
    });
    return () => {
      remove?.();
    };
  }, []);

  if (!booted) return <Splash />;

  if (!currentUserId) {
    return (
      <div className="app-shell">
        <div className="app-frame">
          <AuthScreens />
          <ToastHost />
        </div>
      </div>
    );
  }

  return <MainApp />;
}

export default App;
