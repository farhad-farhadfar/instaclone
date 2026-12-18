/** Gradient presets + filter presets shared by stories, create and rendering. */
import type { FilterId } from './types';

export interface StoryBg {
  id: string;
  name: string;
  css: string;
}

export const STORY_BGS: StoryBg[] = [
  { id: 'ember', name: 'Ember', css: 'linear-gradient(160deg,#ff9a3d 0%,#ff3d6e 55%,#a21caf 100%)' },
  { id: 'ocean', name: 'Ocean', css: 'linear-gradient(160deg,#22d3ee 0%,#2563eb 50%,#4c1d95 100%)' },
  { id: 'mint', name: 'Mint', css: 'linear-gradient(160deg,#a7f3d0 0%,#34d399 45%,#0f766e 100%)' },
  { id: 'sun', name: 'Sun', css: 'linear-gradient(160deg,#fde68a 0%,#fb923c 55%,#e11d48 100%)' },
  { id: 'dusk', name: 'Dusk', css: 'linear-gradient(160deg,#c4b5fd 0%,#7c3aed 50%,#1e1b4b 100%)' },
  { id: 'ink', name: 'Ink', css: 'linear-gradient(160deg,#3f3f46 0%,#18181b 55%,#09090b 100%)' },
];

export function storyBg(id?: string): StoryBg {
  return STORY_BGS.find((b) => b.id === id) ?? STORY_BGS[0];
}

export interface FilterPreset {
  id: FilterId;
  name: string;
  css: string;
}

export const FILTERS: FilterPreset[] = [
  { id: 'normal', name: 'Normal', css: 'none' },
  { id: 'clarendon', name: 'Clarendon', css: 'contrast(1.16) saturate(1.28) brightness(1.03)' },
  { id: 'gingham', name: 'Gingham', css: 'brightness(1.06) contrast(0.92) saturate(0.82)' },
  { id: 'moon', name: 'Moon', css: 'grayscale(1) contrast(1.14) brightness(1.06)' },
  { id: 'lark', name: 'Lark', css: 'brightness(1.08) contrast(0.94) saturate(1.16) sepia(0.08)' },
  { id: 'reyes', name: 'Reyes', css: 'sepia(0.34) contrast(0.9) brightness(1.1) saturate(0.76)' },
  { id: 'juno', name: 'Juno', css: 'hue-rotate(-12deg) saturate(1.34) contrast(1.05)' },
  { id: 'noir', name: 'Noir', css: 'grayscale(1) contrast(1.4) brightness(0.94)' },
];

export function filterCss(id?: string): string {
  return FILTERS.find((f) => f.id === id)?.css ?? 'none';
}

export const EXPLORE_CATEGORIES: { id: string; label: string; tags: string[] }[] = [
  { id: 'all', label: 'All', tags: [] },
  { id: 'trending', label: 'Trending', tags: ['trending'] },
  { id: 'travel', label: 'Travel', tags: ['travel', 'ocean', 'hiking', 'sunset'] },
  { id: 'food', label: 'Food', tags: ['food', 'coffee', 'foodstagram'] },
  { id: 'art', label: 'Art', tags: ['art', 'design', 'photography'] },
  { id: 'style', label: 'Style', tags: ['style', 'outfit'] },
  { id: 'fitness', label: 'Fitness', tags: ['fitness', 'running', 'bike'] },
  { id: 'music', label: 'Music', tags: ['music', 'vinyl'] },
];

export const MUSIC_LIBRARY: { title: string; artist: string }[] = [
  { title: 'Golden Hour', artist: 'KAYE' },
  { title: 'Nightdrive', artist: 'Arman Rad' },
  { title: 'Bloom', artist: 'Lumen' },
  { title: 'Slow Sunday', artist: 'Marla & Co.' },
  { title: 'Concrete Waves', artist: 'The Attic' },
  { title: 'Paper Planes', artist: 'Nima K.' },
];

export const LOCATIONS: string[] = [
  'Tehran, Iran',
  'Tabriz, Iran',
  'Shiraz, Iran',
  'Istanbul, Türkiye',
  'Rome, Italy',
  'Tokyo, Japan',
  'Big Sur, California',
  'Tromsø, Norway',
  'Alborz Mountains',
  'Tajrish Market',
  'Home',
];

export const HASHTAG_DESCRIPTIONS: Record<string, string> = {
  travel: 'Places worth the detour — roads, coasts and early alarms.',
  photography: 'Frames, light and the stories behind them.',
  food: 'What we cook, order and share at the table.',
  coffee: 'Slow mornings and the perfect pour.',
  art: 'Made by hand, shown with care.',
  design: 'Type, colour and the spaces in between.',
  fitness: 'Run clubs, long rides and showing up.',
  music: 'Records on repeat and the drives that need them.',
  trending: 'What everyone is posting about this week.',
  style: 'Fits, light and golden hour.',
  sunset: 'The last light of the day.',
  ocean: 'Salt in the air.',
  running: 'Miles and milestones.',
  bike: 'Two wheels, no plans.',
  plants: 'Living things that are thriving.',
};
