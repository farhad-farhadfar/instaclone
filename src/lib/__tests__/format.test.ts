import { describe, expect, it } from 'vitest';
import {
  clampText,
  dayGroup,
  extractHashtags,
  extractMentions,
  formatCount,
  formatDuration,
  isValidWebsite,
  normalizeUsername,
  timeAgo,
  tokenizeCaption,
  validatePassword,
  validateUsername,
} from '../format';

const NOW = 1_800_000_000_000;
const SEC = 1000;
const MIN = 60 * SEC;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

describe('formatCount', () => {
  it('formats small numbers with thousands separators', () => {
    expect(formatCount(0)).toBe('0');
    expect(formatCount(-4)).toBe('0');
    expect(formatCount(999)).toBe('999');
    expect(formatCount(1284)).toBe('1,284');
  });

  it('formats thousands and millions compactly', () => {
    expect(formatCount(10_000)).toBe('10K');
    expect(formatCount(12_400)).toBe('12.4K');
    expect(formatCount(999_999)).toBe('1000K');
    expect(formatCount(1_200_000)).toBe('1.2M');
    expect(formatCount(12_345_678)).toBe('12.3M');
  });
});

describe('timeAgo', () => {
  it('follows the Instagram-style buckets', () => {
    expect(timeAgo(NOW, NOW)).toBe('now');
    expect(timeAgo(NOW - 30 * SEC, NOW)).toBe('now');
    expect(timeAgo(NOW - 59 * SEC, NOW)).toBe('1m');
    expect(timeAgo(NOW - 5 * MIN, NOW)).toBe('5m');
    expect(timeAgo(NOW - 59 * MIN, NOW)).toBe('59m');
    expect(timeAgo(NOW - 60 * MIN, NOW)).toBe('1h');
    expect(timeAgo(NOW - 3 * HOUR, NOW)).toBe('3h');
    expect(timeAgo(NOW - 23 * HOUR, NOW)).toBe('23h');
    expect(timeAgo(NOW - 24 * HOUR, NOW)).toBe('1d');
    expect(timeAgo(NOW - 6 * DAY, NOW)).toBe('6d');
    expect(timeAgo(NOW - 8 * DAY, NOW)).toBe('1w');
    expect(timeAgo(NOW - 21 * DAY, NOW)).toBe('3w');
  });

  it('never returns negative for future timestamps', () => {
    expect(timeAgo(NOW + 5 * MIN, NOW)).toBe('now');
  });
});

describe('formatDuration', () => {
  it('formats m:ss', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(65)).toBe('1:05');
    expect(formatDuration(605)).toBe('10:05');
  });
});

describe('hashtags and mentions', () => {
  it('extracts unique lowercase hashtags including unicode letters', () => {
    expect(extractHashtags('Hello #Travel #travel and #عشق with #a1_b')).toEqual(['travel', 'عشق', 'a1_b']);
    expect(extractHashtags('no tags here')).toEqual([]);
  });

  it('extracts unique lowercase mentions', () => {
    expect(extractMentions('hi @Sara.Rahimi and @ava!')).toEqual(['sara.rahimi', 'ava']);
  });
});

describe('usernames and passwords', () => {
  it('normalises usernames', () => {
    expect(normalizeUsername('  @@Sara.Rahimi ')).toBe('sara.rahimi');
  });

  it('validates username rules', () => {
    expect(validateUsername('sara.rahimi')).toBe(true);
    expect(validateUsername('a_b.c_1')).toBe(true);
    expect(validateUsername('ab')).toBe(false);
    expect(validateUsername('has space')).toBe(false);
    expect(validateUsername('bad..dots')).toBe(false);
    expect(validateUsername('a'.repeat(25))).toBe(false);
  });

  it('requires 6+ password characters', () => {
    expect(validatePassword('12345')).toBe(false);
    expect(validatePassword('123456')).toBe(true);
  });

  it('validates websites', () => {
    expect(isValidWebsite('')).toBe(true);
    expect(isValidWebsite('sara.codes')).toBe(true);
    expect(isValidWebsite('https://sara.codes/portfolio')).toBe(true);
    expect(isValidWebsite('not a url')).toBe(false);
  });
});

describe('captions', () => {
  it('clamps text without splitting surrogate pairs', () => {
    expect(clampText('hello', 3)).toBe('hel');
    expect(clampText('hi', 5)).toBe('hi');
    const emoji = '😀😀😀';
    expect(clampText(emoji, 3)).toBe('😀');
  });

  it('tokenizes captions into text, hashtags and mentions', () => {
    const tokens = tokenizeCaption('hi #travel @ava bye');
    expect(tokens).toEqual([
      { type: 'text', value: 'hi ' },
      { type: 'hashtag', value: 'travel' },
      { type: 'text', value: ' ' },
      { type: 'mention', value: 'ava' },
      { type: 'text', value: ' bye' },
    ]);
  });

  it('groups days for activity', () => {
    const now = new Date(NOW);
    now.setHours(12, 0, 0, 0);
    const startOfToday = new Date(now).setHours(0, 0, 0, 0);
    expect(dayGroup(startOfToday + MIN, now.getTime())).toBe('Today');
    expect(dayGroup(startOfToday - DAY, now.getTime())).toBe('This week');
    expect(dayGroup(startOfToday - 9 * DAY, now.getTime())).toBe('Earlier');
  });
});
