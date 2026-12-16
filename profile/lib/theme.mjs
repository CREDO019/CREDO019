export const THEMES = {
  dark: {
    name: 'dark',
    bg: '#0D1117',
    card: '#161B22',
    tile: '#1C222B',
    border: '#30363D',
    text: '#E6EDF3',
    muted: '#8B949E',
    primary: '#58A6FF',
    secondary: '#A855F7',
    // Contribution levels 0..4 (empty -> electric blue -> purple peak)
    squares: ['#21262D', '#162D50', '#1F539A', '#58A6FF', '#A855F7'],
    // 7 shades for 40x40 portrait: 0=empty bg, 1..6 from dark shadow (hair/eyes) to bright highlight (skin)
    avatarShades: ['#21262D', '#0D1520', '#162B4D', '#224C8A', '#3B7DD8', '#58A6FF', '#A5D6FF'],
    sweep: '#A855F7',
    badgeBg: '#1F2937',
  },
  light: {
    name: 'light',
    bg: '#FFFFFF',
    card: '#FFFFFF',
    tile: '#F6F8FA',
    border: '#D0D7DE',
    text: '#1F2328',
    muted: '#656D76',
    primary: '#0969DA',
    secondary: '#8250DF',
    squares: ['#EBEDF0', '#B6E3FF', '#79C0FF', '#2F81F7', '#8250DF'],
    // 7 shades for 40x40 portrait: 0=empty bg, 1..6 from dark hair/eyes to light skin
    avatarShades: ['#EBEDF0', '#0A2540', '#134074', '#1F6FEB', '#58A6FF', '#8CC8FF', '#CBE7FF'],
    sweep: '#8250DF',
    badgeBg: '#F6F8FA',
  },
};
