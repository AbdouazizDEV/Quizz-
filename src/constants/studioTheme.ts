import type { TextStyle, ViewStyle } from 'react-native';

import { bodyText, mutedText, titleText } from '@constants/appText';

/** Jetons visuels alignés sur le web : surface-pages.css et home-premium-card. */
export const Studio = {
  bg: '#F8F8F8',
  card: '#FFFFFF',
  text: '#1A1A2E',
  muted: '#6B6B7B',
  border: '#EEEEEE',
  fieldBorder: '#E6E8F2',
  gold: '#FFD166',
  goldSoft: '#FFF8E8',
  orange: '#E8431A',
  orangeSoft: '#FFF8F6',
  errorBg: '#FFF1EE',
  okBg: '#EEFBF3',
  okText: '#146C36',
  lockedBg: '#F4F4F6',
  chipIdle: '#F3F4F6',
  radius: 18,
  radiusInner: 14,
  shadow: {
    shadowColor: '#1A1A2E',
    shadowOpacity: 0.08,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 10 },
    elevation: 2,
  },
} as const;

export const studioCard: ViewStyle = {
  backgroundColor: Studio.card,
  borderRadius: Studio.radius,
  borderWidth: 1,
  borderColor: Studio.border,
  padding: 16,
  gap: 12,
  ...Studio.shadow,
};

export const studioTitle: TextStyle = {
  fontSize: 18,
  ...titleText,
  color: Studio.text,
};

export const studioLead: TextStyle = {
  fontSize: 15,
  lineHeight: 22,
  ...mutedText,
  color: Studio.muted,
};

export const studioBody: TextStyle = {
  fontSize: 15,
  lineHeight: 22,
  ...bodyText,
  color: Studio.text,
};
