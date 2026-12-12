import { h } from 'vue';
import 'vuetify/styles';
import { createVuetify } from 'vuetify';
import { aliases, mdi as mdiSvg } from 'vuetify/iconsets/mdi-svg';
import { ar } from 'vuetify/locale';
import { MDI_ICON_PATHS } from '@/utils/icons';

const athkarLight = {
  dark: false,
  colors: {
    background: '#F5F1E6',
    surface: '#FFFDF9',
    'surface-variant': '#EBF2EC',
    'on-surface': '#13261B',
    'on-background': '#13261B',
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
    'on-surface': '#EEF5F0',
    'on-background': '#EEF5F0',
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

const athkarSepia = {
  dark: false,
  colors: {
    background: '#EFE4CE',
    surface: '#FAF3E3',
    'surface-variant': '#E6D7BC',
    'on-surface': '#2A2015',
    'on-background': '#2A2015',
    'on-surface-variant': '#4C3B27',
    primary: '#1F5E3B',
    'on-primary': '#FAF3E3',
    'primary-darken-1': '#15442A',
    secondary: '#8F5B14',
    'on-secondary': '#FAF3E3',
    'secondary-darken-1': '#6D430B',
    accent: '#2D7A4F',
    error: '#B33A2E',
    info: '#1C6758',
    success: '#236D40',
    'on-success': '#FAF3E3',
    warning: '#A6630C',
    'on-warning': '#FAF3E3',
  },
};

const athkarOled = {
  dark: true,
  colors: {
    background: '#000000',
    surface: '#0A0D0B',
    'surface-variant': '#121915',
    'on-surface': '#EAEFEA',
    'on-background': '#EAEFEA',
    'on-surface-variant': '#B9CFC2',
    primary: '#4DC689',
    'on-primary': '#04140B',
    'primary-darken-1': '#34A26B',
    secondary: '#D4AF5A',
    'on-secondary': '#140F03',
    'secondary-darken-1': '#B5903D',
    accent: '#6EDB9F',
    error: '#EB6B68',
    info: '#4DB6AC',
    'on-info': '#04140B',
    success: '#4DC689',
    'on-success': '#04140B',
    warning: '#E8B44B',
    'on-warning': '#140F03',
  },
};

const TreeShakenMdiSvg = {
  props: {
    icon: { type: [String, Array, Object, Function], default: '' },
    tag: { type: [String, Object, Function], default: 'i' },
  },
  setup(props, { attrs }) {
    return () => {
      const name = typeof props.icon === 'string' ? props.icon.trim() : '';
      const resolvedPath = MDI_ICON_PATHS[name] || props.icon;
      return h(mdiSvg.component, {
        ...attrs,
        tag: props.tag,
        icon: resolvedPath,
      });
    };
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
  icons: {
    defaultSet: 'mdi',
    aliases,
    sets: {
      mdi: { component: TreeShakenMdiSvg },
    },
  },
  theme: {
    defaultTheme: 'athkarLight',
    themes: {
      athkarLight,
      athkarDark,
      athkarSepia,
      athkarOled,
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
