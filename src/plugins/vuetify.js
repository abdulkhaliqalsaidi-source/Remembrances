import 'vuetify/styles';
import '@mdi/font/css/materialdesignicons.css';
import { createVuetify } from 'vuetify';
import { ar } from 'vuetify/locale';

const athkarLight = {
  dark: false,
  colors: {
    background: '#F5F1E6',
    surface: '#FFFDF9',
    'surface-variant': '#EBF2EC',
    'on-surface-variant': '#183926',
    primary: '#0F4D2E',
    'on-primary': '#FFFFFF',
    'primary-darken-1': '#09341E',
    secondary: '#B5831D',
    'on-secondary': '#FFFFFF',
    'secondary-darken-1': '#8D6310',
    accent: '#1F7A4D',
    error: '#C63636',
    info: '#0D6E63',
    success: '#1A7A44',
    'on-success': '#FFFFFF',
    warning: '#B97B0B',
    'on-warning': '#FFFFFF',
  },
};

const athkarDark = {
  dark: true,
  colors: {
    background: '#07100C',
    surface: '#0F1C16',
    'surface-variant': '#162920',
    'on-surface-variant': '#D6EADC',
    primary: '#52C48A',
    'on-primary': '#061B10',
    'primary-darken-1': '#36A36E',
    secondary: '#E6C265',
    'on-secondary': '#1D1403',
    'secondary-darken-1': '#C9A23E',
    accent: '#76DBA5',
    error: '#F06A67',
    info: '#4DB6AC',
    'on-info': '#061D1A',
    success: '#52C48A',
    'on-success': '#061B10',
    warning: '#F4BE4E',
    'on-warning': '#1E1402',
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
