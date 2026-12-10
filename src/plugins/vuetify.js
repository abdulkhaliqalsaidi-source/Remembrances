import 'vuetify/styles';
import '@mdi/font/css/materialdesignicons.css';
import { createVuetify } from 'vuetify';
import { ar } from 'vuetify/locale';

const athkarLight = {
  dark: false,
  colors: {
    background: '#F6F2E9',
    surface: '#FFFDF8',
    'surface-variant': '#EAF1EC',
    'on-surface-variant': '#1D3E2B',
    primary: '#145333',
    'on-primary': '#FFFFFF',
    'primary-darken-1': '#0D3B24',
    secondary: '#94680E',
    'on-secondary': '#FFFFFF',
    'secondary-darken-1': '#765209',
    accent: '#257A4D',
    error: '#C63636',
    info: '#0E6F64',
    success: '#1E7E48',
    'on-success': '#FFFFFF',
    warning: '#B57A0C',
    'on-warning': '#FFFFFF',
  },
};

const athkarDark = {
  dark: true,
  colors: {
    background: '#0B130F',
    surface: '#13201A',
    'surface-variant': '#1B2D24',
    'on-surface-variant': '#CFE4D5',
    primary: '#4EB883',
    'on-primary': '#071C11',
    'primary-darken-1': '#389B6B',
    secondary: '#E2BD5D',
    'on-secondary': '#1D1504',
    'secondary-darken-1': '#C9A13F',
    accent: '#6FD09D',
    error: '#EF6461',
    info: '#4DB6AC',
    'on-info': '#061D1A',
    success: '#4EB883',
    'on-success': '#071C11',
    warning: '#F2BA49',
    'on-warning': '#1E1502',
  },
};

export default createVuetify({
  locale: {
    locale: 'ar',
    fallback: 'ar',
    messages: { ar },
  },
  rtl: {
    ar: true,
  },
  theme: {
    defaultTheme: 'athkarLight',
    themes: {
      athkarLight,
      athkarDark,
    },
  },
  defaults: {
    VBtn: {
      rounded: 'lg',
    },
    VCard: {
      rounded: 'xl',
      elevation: 0,
    },
    VDialog: {
      rounded: 'xl',
    },
  },
});
