import * as simpleIcons from 'simple-icons';

const SLUG_MAP = {
  'Flutter': 'siFlutter',
  'Dart': 'siDart',
  'Swift': 'siSwift',
  'C#': 'siSharp',
  '.NET': 'siDotnet',
  'Python': 'siPython',
  'JavaScript': 'siJavascript',
  'Node.js': 'siNodedotjs',
  'MongoDB': 'siMongodb',
  'PostgreSQL': 'siPostgresql',
  'Firebase': 'siFirebase',
  'Supabase': 'siSupabase',
  'Redis': 'siRedis',
  'Docker': 'siDocker',
  'Git': 'siGit',
  'GitHub Actions': 'siGithubactions',
  'github': 'siGithub',
  'instagram': 'siInstagram',
  'linkedin': 'siLinkedin',
};

const FALLBACK_PATHS = {
  mail: '<rect x="2" y="4" width="20" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2 6l10 7 10-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  csharp: '<path d="M12 2l8.66 5v10L12 22l-8.66-5V7L12 2z" fill="none" stroke="currentColor" stroke-width="2"/><text x="12" y="15.5" text-anchor="middle" font-size="9" font-weight="700" fill="currentColor">C#</text>',
  linkedin: '<rect x="2" y="2" width="20" height="20" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 10v7M7 7v.01M11 17v-4a2 2 0 0 1 4 0v4M11 10v7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  default: '<rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
};

export function getIconSvg(name, color) {
  const key = SLUG_MAP[name];
  if (key && simpleIcons[key]) {
    const icon = simpleIcons[key];
    return `<g color="${color}"><svg viewBox="0 0 24 24" width="24" height="24" fill="${color}"><path d="${icon.path}"/></svg></g>`;
  }
  if (name === 'C#') {
    return `<g color="${color}"><svg viewBox="0 0 24 24" width="24" height="24">${FALLBACK_PATHS.csharp}</svg></g>`;
  }
  if (name === 'linkedin') {
    return `<g color="${color}"><svg viewBox="0 0 24 24" width="24" height="24">${FALLBACK_PATHS.linkedin}</svg></g>`;
  }
  const inner = FALLBACK_PATHS[name] || FALLBACK_PATHS.default;
  return `<g color="${color}"><svg viewBox="0 0 24 24" width="24" height="24">${inner}</svg></g>`;
}
