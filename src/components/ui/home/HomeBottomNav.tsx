import { Pressable, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Routes } from '@constants/Routes';

interface HomeBottomNavProps {
  height: number;
}

type NavItemId = 'home' | 'play' | 'defis' | 'gains' | 'profile';

interface NavItem {
  id: NavItemId;
  icon: keyof typeof Feather.glyphMap;
  label: string;
}

export const FLOATING_NAV_HEIGHT = 60;
export const FLOATING_NAV_BOTTOM_GAP = 36;

function resolveActiveNavId(pathname: string): NavItemId {
  if (pathname.includes('profile')) return 'profile';
  if (pathname.includes('defis')) return 'defis';
  if (pathname.includes('gains') || pathname.includes('premium')) return 'gains';
  if (pathname.includes('categories') || pathname.includes('/quiz/')) return 'play';
  return 'home';
}

export function HomeBottomNav({ height: _height }: HomeBottomNavProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const activeId = resolveActiveNavId(pathname);

  const items: NavItem[] = [
    { id: 'home', icon: 'home', label: 'Accueil' },
    { id: 'play', icon: 'play-circle', label: 'Jouer' },
    { id: 'defis', icon: 'flag', label: 'Défis' },
    { id: 'gains', icon: 'gift', label: 'Gains' },
    { id: 'profile', icon: 'user', label: 'Profil' },
  ];

  const onTabPress = (id: NavItemId) => {
    if (id === 'home') {
      router.replace(Routes.HOME);
      return;
    }
    if (id === 'play') {
      router.push(Routes.CATEGORIES);
      return;
    }
    if (id === 'defis') {
      router.replace(Routes.DEFIS);
      return;
    }
    if (id === 'gains') {
      router.replace(Routes.GAINS);
      return;
    }
    if (id === 'profile') {
      router.replace(Routes.PROFILE);
    }
  };

  return (
    <View pointerEvents="box-none" style={[styles.dock, { bottom: FLOATING_NAV_BOTTOM_GAP + insets.bottom }]}>
      <View style={styles.pill}>
        {items.map((item) => {
          const active = item.id === activeId;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              accessibilityState={{ selected: active }}
              onPress={() => onTabPress(item.id)}
              style={styles.item}
            >
              <Feather name={item.icon} size={22} color={active ? '#1A1A2E' : '#8D8F9A'} />
              <View style={[styles.mark, active && styles.markOn]} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dock: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  pill: {
    width: 272,
    maxWidth: '86%',
    height: FLOATING_NAV_HEIGHT,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    shadowColor: '#1A1A2E',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  item: {
    flex: 1,
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  mark: {
    width: 16,
    height: 3,
    borderRadius: 999,
    backgroundColor: 'transparent',
  },
  markOn: {
    backgroundColor: '#F5A623',
  },
});
