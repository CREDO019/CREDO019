export function getSampleData(username) {
  // Deterministic 52-week sample contribution calendar
  const weeks = [];
  const today = new Date('2026-12-17T00:00:00Z');
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - 52 * 7 + 1);

  let totalContributions = 0;
  const longestDates = [];
  let longestStart = '';
  let longestEnd = '';

  for (let w = 0; w < 52; w++) {
    const contributionDays = [];
    for (let d = 0; d < 7; d++) {
      const cur = new Date(start);
      cur.setUTCDate(start.getUTCDate() + w * 7 + d);
      const dateStr = cur.toISOString().slice(0, 10);

      // Deterministic pseudo-random activity + a clear 18-day streak around weeks 34-36
      const inStreak = w >= 34 && w <= 36 && (w > 34 || d >= 2) && (w < 36 || d <= 5);
      const hash = ((w * 37 + d * 17 + 13) % 11);
      let count = inStreak ? (hash % 4) + 2 : hash < 4 ? 0 : hash < 7 ? 1 : hash < 9 ? 3 : 6;
      if (cur > today) count = 0;

      totalContributions += count;
      if (inStreak) {
        if (!longestStart) longestStart = dateStr;
        longestEnd = dateStr;
        longestDates.push(dateStr);
      }

      const level =
        count === 0 ? 'NONE'
        : count <= 1 ? 'FIRST_QUARTILE'
        : count <= 3 ? 'SECOND_QUARTILE'
        : count <= 5 ? 'THIRD_QUARTILE'
        : 'FOURTH_QUARTILE';

      contributionDays.push({ date: dateStr, contributionCount: count, contributionLevel: level });
    }
    weeks.push({ contributionDays });
  }

  return {
    fetchedAt: null,
    username,
    followers: 24,
    stats: {
      commits: 412,
      prs: 28,
      issues: 19,
      stars: 14,
      repos: 18,
    },
    streak: {
      totalContributions,
      current: { count: 5, start: '2026-12-13', end: '2026-12-17' },
      longest: {
        count: longestDates.length,
        start: longestStart,
        end: longestEnd,
        dates: longestDates,
      },
      weeks,
    },
    languages: [
      { name: 'Dart', color: '#00B4AB', size: 460000, percent: 46 },
      { name: 'Python', color: '#3572A5', size: 220000, percent: 22 },
      { name: 'C#', color: '#178600', size: 150000, percent: 15 },
      { name: 'JavaScript', color: '#F1E05A', size: 100000, percent: 10 },
      { name: 'HTML', color: '#E34C26', size: 70000, percent: 7 },
    ],
  };
}
