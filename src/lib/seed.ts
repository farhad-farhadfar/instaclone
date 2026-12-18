import { hashPassword } from './sha256';
import { extractHashtags } from './format';
import { mulberry32, sample } from './prng';
import {
  DATA_VERSION,
  DEMO_PASSWORD,
  type AppData,
  type Chat,
  type Comment,
  type FilterId,
  type Highlight,
  type ID,
  type Message,
  type MusicTrack,
  type Note,
  type NotificationItem,
  type Post,
  type Settings,
  type Story,
  type User,
} from './types';

export const MIN = 60_000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;

const img = (name: string) => `/media/seed/posts/${name}.jpg`;
const sImg = (name: string) => `/media/seed/stories/${name}.jpg`;
const avatar = (n: number) => `/media/seed/avatars/u${n}.jpg`;
const video = (name: string) => `/media/seed/videos/${name}.mp4`;

export const DEMO_USER_ID = 'u_sara';

export function defaultSettings(): Settings {
  return {
    theme: 'dark',
    reduceMotion: false,
    notifyLikes: true,
    notifyComments: true,
    notifyFollows: true,
    notifyMessages: true,
  };
}

interface UserSeed {
  id: ID;
  username: string;
  name: string;
  avatar: string;
  bio: string;
  website?: string;
  pronouns?: string;
  isPrivate?: boolean;
  isVerified?: boolean;
  followerBoost: number;
}

const USER_SEEDS: UserSeed[] = [
  { id: 'u_sara', username: 'sara.rahimi', name: 'Sara Rahimi', avatar: avatar(9), bio: 'light chaser · tea first ☕️', website: 'sara.codes', pronouns: 'she/her', followerBoost: 1210 },
  { id: 'u_ava', username: 'ava.chen', name: 'Ava Chen', avatar: avatar(10), bio: 'film photos & slow mornings', website: 'avachen.studio', isVerified: true, followerBoost: 12400 },
  { id: 'u_liam', username: 'liam.park', name: 'Liam Park', avatar: avatar(12), bio: 'streets · coffee · 35mm', website: 'liampark.photo', followerBoost: 5310 },
  { id: 'u_mina', username: 'mina.ahmadi', name: 'Mina Ahmadi', avatar: avatar(11), bio: 'designer · plant parent · matcha', website: 'mina.design', followerBoost: 8920 },
  { id: 'u_noah', username: 'noah.bennett', name: 'Noah Bennett', avatar: avatar(14), bio: 'trails, tents & early alarms', followerBoost: 2140 },
  { id: 'u_zara', username: 'zara.ali', name: 'Zara Ali', avatar: avatar(16), bio: 'art direction · colors', website: 'zaraali.art', isPrivate: true, followerBoost: 3670 },
  { id: 'u_arman', username: 'arman.rad', name: 'Arman Rad', avatar: avatar(13), bio: 'music & late drives 🎧', website: 'arman.fm', followerBoost: 7410 },
  { id: 'u_elena', username: 'elena.rossi', name: 'Elena Rossi', avatar: avatar(8), bio: 'pasta, piazzas, film', website: 'elena.blog', followerBoost: 3050 },
  { id: 'u_kian', username: 'kian.moradi', name: 'Kian Moradi', avatar: avatar(15), bio: 'fitness coach · run club', website: 'kianmoves.fit', pronouns: 'he/him', followerBoost: 4180 },
  { id: 'u_chloe', username: 'chloe.martin', name: 'Chloe Martin', avatar: avatar(17), bio: 'books & balcony gardens', isPrivate: true, followerBoost: 940 },
  { id: 'u_samira', username: 'samira.h', name: 'Samira Hosseini', avatar: avatar(5), bio: 'food stories — recipes in DMs', website: 'samira.kitchen', followerBoost: 6120 },
  { id: 'u_theo', username: 'theo.wolf', name: 'Theo Wolf', avatar: avatar(18), bio: 'skate, snow, repeat', followerBoost: 1880 },
];

interface FollowSeed {
  [userId: string]: ID[];
}

const FOLLOW_SEEDS: FollowSeed = {
  u_sara: ['u_ava', 'u_liam', 'u_mina', 'u_noah', 'u_arman', 'u_elena', 'u_kian', 'u_samira', 'u_theo'],
  u_ava: ['u_sara', 'u_liam', 'u_mina', 'u_noah', 'u_elena', 'u_samira', 'u_arman'],
  u_liam: ['u_sara', 'u_ava', 'u_mina', 'u_arman', 'u_theo', 'u_noah'],
  u_mina: ['u_sara', 'u_ava', 'u_liam', 'u_samira', 'u_elena', 'u_arman'],
  u_noah: ['u_sara', 'u_liam', 'u_kian', 'u_theo', 'u_ava'],
  u_zara: ['u_ava', 'u_mina', 'u_elena'],
  u_arman: ['u_sara', 'u_liam', 'u_mina', 'u_noah', 'u_samira'],
  u_elena: ['u_sara', 'u_ava', 'u_liam', 'u_mina', 'u_samira', 'u_arman'],
  u_kian: ['u_sara', 'u_noah', 'u_theo', 'u_ava'],
  u_chloe: ['u_sara', 'u_ava', 'u_mina', 'u_samira'],
  u_samira: ['u_sara', 'u_ava', 'u_mina', 'u_elena', 'u_arman', 'u_liam'],
  u_theo: ['u_sara', 'u_noah', 'u_kian', 'u_liam', 'u_arman'],
};

const PHOTO_SEEDS: {
  id: string;
  user: ID;
  images: string[];
  caption: string;
  location: string;
  hoursAgo: number;
  filter?: FilterId;
  pinned?: boolean;
  likeBoost: number;
  tagged?: ID[];
}[] = [
  { id: 'p01', user: 'u_ava', images: ['aurora'], caption: '3am aurora over the lake — worth every minute of the cold ❄️ #travel #photography', location: 'Tromsø, Norway', hoursAgo: 0.4, likeBoost: 1284, tagged: ['u_sara'] },
  { id: 'p02', user: 'u_liam', images: ['coast'], caption: 'coastline on 35mm #travel #photography', location: 'Big Sur, California', hoursAgo: 1.1, filter: 'clarendon', likeBoost: 862 },
  { id: 'p03', user: 'u_samira', images: ['latte'], caption: 'first pour of the day ☕️ #food #coffee', location: 'Tajrish Market', hoursAgo: 2.2, filter: 'lark', likeBoost: 310 },
  { id: 'p04', user: 'u_arman', images: ['neon'], caption: 'the city hums in neon #trending #music', location: 'Tokyo, Japan', hoursAgo: 3.4, filter: 'juno', likeBoost: 2210 },
  { id: 'p05', user: 'u_mina', images: ['rooftop'], caption: 'golden hour on the roof #style #sunset', location: 'Tehran, Iran', hoursAgo: 5, filter: 'reyes', likeBoost: 948 },
  { id: 'p06', user: 'u_noah', images: ['forest'], caption: 'lost in the pines for a few hours #travel #hiking', location: 'Alborz Mountains', hoursAgo: 7, likeBoost: 512 },
  { id: 'p07', user: 'u_sara', images: ['coast', 'ocean'], caption: 'weekend by the water 🌊 #travel #ocean', location: 'Bandar-e Anzali', hoursAgo: 9, pinned: true, likeBoost: 1842 },
  { id: 'p08', user: 'u_liam', images: ['street'], caption: 'rain on the crosswalk #photography #trending', location: 'Tokyo, Japan', hoursAgo: 12, filter: 'moon', likeBoost: 1503 },
  { id: 'p09', user: 'u_elena', images: ['sunset'], caption: 'Roma, 7:42pm #travel #sunset', location: 'Rome, Italy', hoursAgo: 15, filter: 'gingham', likeBoost: 734 },
  { id: 'p10', user: 'u_chloe', images: ['garden'], caption: 'the balcony is finally blooming 🪴 #plants', location: 'Home', hoursAgo: 18, likeBoost: 96 },
  { id: 'p11', user: 'u_chloe', images: ['books'], caption: 'autumn stack, no notes #books', location: 'Home', hoursAgo: 21, filter: 'lark', likeBoost: 64 },
  { id: 'p12', user: 'u_kian', images: ['trail'], caption: '5am, 12k, legs done #fitness #running', location: 'Alborz Mountains', hoursAgo: 24, likeBoost: 428 },
  { id: 'p13', user: 'u_arman', images: ['vinyl'], caption: 'spinning the new record all week #music #vinyl', location: 'Home', hoursAgo: 27, likeBoost: 287 },
  { id: 'p14', user: 'u_samira', images: ['market'], caption: 'farmers market haul 🍓 #food #travel', location: 'Tajrish Market', hoursAgo: 30, likeBoost: 342 },
  { id: 'p15', user: 'u_theo', images: ['snow', 'trail'], caption: 'first tracks, empty lift line #snow #trending', location: 'Alborz Mountains', hoursAgo: 33, filter: 'clarendon', likeBoost: 660 },
  { id: 'p16', user: 'u_ava', images: ['canyon'], caption: 'red rock therapy #travel #photography', location: 'Arizona', hoursAgo: 36, likeBoost: 1102 },
  { id: 'p17', user: 'u_sara', images: ['coffee'], caption: 'slow morning, strong coffee #coffee', location: 'Home', hoursAgo: 40, filter: 'reyes', likeBoost: 233 },
  { id: 'p18', user: 'u_mina', images: ['ocean'], caption: 'could live right here #travel #ocean', location: 'Istanbul, Türkiye', hoursAgo: 48, likeBoost: 876 },
  { id: 'p19', user: 'u_noah', images: ['bike'], caption: 'two wheels, no plans #bike #trending', location: 'Tehran, Iran', hoursAgo: 55, likeBoost: 518 },
  { id: 'p20', user: 'u_elena', images: ['harbor'], caption: 'old harbor, new friends #travel', location: 'Rome, Italy', hoursAgo: 60, likeBoost: 391 },
  { id: 'p21', user: 'u_zara', images: ['gallery'], caption: "current show: 'soft edges' — up for a month #art #design", location: 'Shiraz, Iran', hoursAgo: 70, likeBoost: 142 },
  { id: 'p22', user: 'u_kian', images: ['desert'], caption: 'dune mornings hit different #travel #fitness', location: 'Tabriz, Iran', hoursAgo: 80, likeBoost: 476 },
  { id: 'p23', user: 'u_liam', images: ['dusk'], caption: 'blue hour #photography #trending', location: 'Istanbul, Türkiye', hoursAgo: 92, filter: 'moon', likeBoost: 981 },
  { id: 'p24', user: 'u_mina', images: ['studio'], caption: 'new brand work is out #design #art', location: 'Tehran, Iran', hoursAgo: 100, likeBoost: 356 },
  { id: 'p25', user: 'u_samira', images: ['garden', 'coffee'], caption: 'slow Sunday, second cup #food #coffee', location: 'Home', hoursAgo: 110, likeBoost: 205 },
  { id: 'p26', user: 'u_sara', images: ['mist'], caption: 'the fog rolled in this morning #travel #photography', location: 'Tabriz, Iran', hoursAgo: 125, filter: 'gingham', likeBoost: 644 },
];

const REEL_SEEDS: {
  id: string;
  user: ID;
  poster: string;
  video: string;
  caption: string;
  location: string;
  hoursAgo: number;
  likeBoost: number;
  music: MusicTrack;
}[] = [
  { id: 'r01', user: 'u_mina', poster: 'garden', video: video('flower'), caption: 'tiny flower, big mood 🌼 #art #trending', location: 'Tehran, Iran', hoursAgo: 2, likeBoost: 3120, music: { title: 'Bloom', artist: 'Lumen' } },
  { id: 'r02', user: 'u_noah', poster: 'forest', video: video('rabbit'), caption: 'the bunny has opinions #trending', location: 'Alborz Mountains', hoursAgo: 6, likeBoost: 4890, music: { title: 'Concrete Waves', artist: 'The Attic' } },
  { id: 'r03', user: 'u_ava', poster: 'dusk', video: video('friday'), caption: 'friday light #style #trending', location: 'Tromsø, Norway', hoursAgo: 14, likeBoost: 7412, music: { title: 'Golden Hour', artist: 'KAYE' } },
  { id: 'r04', user: 'u_arman', poster: 'sunset', video: video('sunset-drive'), caption: 'sunset drive, windows down #music #travel', location: 'Tabriz, Iran', hoursAgo: 28, likeBoost: 2560, music: { title: 'Nightdrive', artist: 'Arman Rad' } },
];

const COMMENT_POOL: string[] = [
  'This is unreal 😍',
  'the light!!',
  'okay this is my new wallpaper',
  'where was this taken?',
  'need this energy today',
  'so good 🔥',
  'frame it.',
  'obsessed with the colors',
  'teach me your ways',
  'stop it. this is perfect',
  'adding this to my list',
  'the mood is everything',
  'how is this so clean',
  '🥹🥹',
  'more of this please',
  'that second one though 👀',
  'you always find the best light',
  'saving this for later',
];

const STORY_SEEDS: {
  id: string;
  user: ID;
  kind: 'image' | 'text';
  media?: string;
  text?: string;
  bg?: string;
  hoursAgo: number;
  viewers: ID[];
  music?: MusicTrack;
}[] = [
  { id: 's01', user: 'u_sara', kind: 'image', media: sImg('morning'), hoursAgo: 2, viewers: ['u_ava', 'u_liam', 'u_mina', 'u_samira'] },
  { id: 's02', user: 'u_ava', kind: 'image', media: sImg('night'), hoursAgo: 1.1, viewers: ['u_sara', 'u_liam', 'u_mina'] },
  { id: 's03', user: 'u_ava', kind: 'image', media: sImg('city'), hoursAgo: 1.0, viewers: ['u_sara', 'u_liam'] },
  { id: 's04', user: 'u_liam', kind: 'image', media: sImg('glow'), hoursAgo: 3, viewers: ['u_sara', 'u_ava'] },
  { id: 's05', user: 'u_mina', kind: 'image', media: sImg('vibes'), hoursAgo: 4.5, viewers: ['u_sara', 'u_ava'] },
  { id: 's06', user: 'u_samira', kind: 'text', text: 'making ghormeh sabzi tonight 🍲', bg: 'ember', hoursAgo: 4, viewers: ['u_sara', 'u_mina'] },
  { id: 's07', user: 'u_kian', kind: 'text', text: 'Run club, 6am. Be there.', bg: 'ocean', hoursAgo: 6, viewers: ['u_noah', 'u_theo'] },
  { id: 's08', user: 'u_noah', kind: 'image', media: sImg('calm'), hoursAgo: 8, viewers: ['u_sara', 'u_kian'] },
  { id: 's09', user: 'u_elena', kind: 'image', media: sImg('morning'), hoursAgo: 30, viewers: ['u_ava', 'u_liam'] },
  // Archive stories (older than 24h) backing profile highlights.
  { id: 'h01', user: 'u_sara', kind: 'image', media: sImg('glow'), hoursAgo: 72, viewers: ['u_ava', 'u_mina'] },
  { id: 'h02', user: 'u_sara', kind: 'image', media: sImg('city'), hoursAgo: 96, viewers: ['u_liam'] },
  { id: 'h03', user: 'u_sara', kind: 'text', text: 'coffee #3 ☕️', bg: 'sun', hoursAgo: 120, viewers: ['u_samira'] },
  { id: 'h04', user: 'u_ava', kind: 'image', media: sImg('night'), hoursAgo: 100, viewers: ['u_sara'] },
  { id: 'h05', user: 'u_ava', kind: 'image', media: sImg('calm'), hoursAgo: 130, viewers: ['u_liam'] },
  { id: 'h06', user: 'u_liam', kind: 'image', media: sImg('vibes'), hoursAgo: 110, viewers: ['u_sara'] },
  { id: 'h07', user: 'u_mina', kind: 'image', media: sImg('city'), hoursAgo: 140, viewers: ['u_sara'] },
];

const CHAT_SEEDS: {
  id: string;
  other: ID;
  messages: { from: 'me' | ID; at: number; text?: string; kind?: Message['kind']; media?: string; postId?: ID; reaction?: string }[];
  readByMe: boolean;
}[] = [
  {
    id: 'dm_ava',
    other: 'u_ava',
    readByMe: false,
    messages: [
      { from: 'u_ava', at: 26 * HOUR, text: 'your last post!! the colors 😍' },
      { from: 'me', at: 25.4 * HOUR, text: 'the water was freezing but worth it haha' },
      { from: 'u_ava', at: 25 * HOUR, text: 'next weekend we go again', reaction: '❤️' },
      { from: 'u_ava', at: 25 * MIN, text: "I'm bringing the film camera" },
    ],
  },
  {
    id: 'dm_liam',
    other: 'u_liam',
    readByMe: true,
    messages: [
      { from: 'u_liam', at: 50 * HOUR, text: 'shot a roll in Tokyo, want to see?' },
      { from: 'me', at: 49 * HOUR, text: 'always' },
      { from: 'u_liam', at: 3.2 * HOUR, kind: 'image', media: img('street') },
    ],
  },
  {
    id: 'dm_mina',
    other: 'u_mina',
    readByMe: true,
    messages: [
      { from: 'me', at: 6 * HOUR, text: 'the new brand work is unreal' },
      { from: 'u_mina', at: 5.6 * HOUR, text: 'thank you!! took forever' },
      { from: 'u_mina', at: 5.2 * HOUR, kind: 'post', postId: 'p05' },
    ],
  },
  {
    id: 'dm_samira',
    other: 'u_samira',
    readByMe: false,
    messages: [
      { from: 'u_samira', at: 2 * HOUR, text: 'recipe incoming…' },
      { from: 'u_samira', at: 1.5 * HOUR, text: "ok it's in your inbox now 🍲" },
    ],
  },
  {
    id: 'dm_arman',
    other: 'u_arman',
    readByMe: true,
    messages: [
      { from: 'me', at: 9 * HOUR, text: 'that reel is so good' },
      { from: 'u_arman', at: 8.5 * HOUR, text: 'the sunset did all the work' },
    ],
  },
];

const NOTE_SEEDS: { user: ID; text: string; minsAgo: number }[] = [
  { user: 'u_ava', text: 'rooftop szn 🌇', minsAgo: 40 },
  { user: 'u_mina', text: 'new reel is up 🎬', minsAgo: 120 },
  { user: 'u_samira', text: 'recipe in my DMs 🍝', minsAgo: 65 },
  { user: 'u_arman', text: 'drop your fav album', minsAgo: 300 },
];

export function buildSeedData(now: number = Date.now()): AppData {
  const rand = mulberry32(20261218);
  const users: Record<ID, User> = {};
  for (const seed of USER_SEEDS) {
    users[seed.id] = {
      id: seed.id,
      username: seed.username,
      name: seed.name,
      avatar: seed.avatar,
      bio: seed.bio,
      website: seed.website,
      pronouns: seed.pronouns,
      isPrivate: Boolean(seed.isPrivate),
      isVerified: seed.isVerified,
      isDemo: true,
      passwordSalt: seed.username,
      passwordHash: hashPassword(DEMO_PASSWORD, seed.username),
      followerBoost: seed.followerBoost,
      createdAt: now - 420 * DAY,
    };
  }

  const allUserIds = USER_SEEDS.map((u) => u.id);

  const follows: Record<ID, ID[]> = {};
  for (const id of allUserIds) follows[id] = [...(FOLLOW_SEEDS[id] ?? [])];

  const followRequests: Record<ID, ID[]> = { u_sara: ['u_zara'] };

  const saves: Record<ID, ID[]> = {
    u_sara: ['p05', 'p01'],
    u_ava: ['p17', 'p08'],
    u_liam: ['p16'],
    u_mina: ['p24', 'p14'],
    u_samira: ['p03'],
  };

  const posts: Record<ID, Post> = {};

  for (const seed of PHOTO_SEEDS) {
    const createdAt = now - seed.hoursAgo * HOUR;
    const likers = sample(rand, allUserIds.filter((id) => id !== seed.user && id !== DEMO_USER_ID), 4 + Math.floor(rand() * 5));
    const likes = likers;
    const post: Post = {
      id: seed.id,
      userId: seed.user,
      kind: 'photo',
      media: seed.images.map((n) => img(n)),
      caption: seed.caption,
      location: seed.location,
      filter: seed.filter,
      hashtags: extractHashtags(seed.caption),
      likes,
      likeBoost: seed.likeBoost,
      pinned: seed.pinned,
      taggedUserIds: seed.tagged,
      createdAt,
    };
    posts[seed.id] = post;
  }

  for (const seed of REEL_SEEDS) {
    const createdAt = now - seed.hoursAgo * HOUR;
    const likers = sample(rand, allUserIds.filter((id) => id !== seed.user && id !== DEMO_USER_ID), 4 + Math.floor(rand() * 4));
    posts[seed.id] = {
      id: seed.id,
      userId: seed.user,
      kind: 'reel',
      media: [img(seed.poster)],
      video: seed.video,
      caption: seed.caption,
      location: seed.location,
      hashtags: extractHashtags(seed.caption),
      likes: likers,
      likeBoost: seed.likeBoost,
      music: seed.music,
      createdAt,
    };
  }

  // The demo user has liked a few posts already, so the feed shows both states.
  const preLikedBySara = ['p01', 'p05', 'p12', 'p14', 'p16', 'r01', 'r03'];
  for (const id of preLikedBySara) {
    const p = posts[id];
    if (p && p.userId !== DEMO_USER_ID && !p.likes.includes(DEMO_USER_ID)) p.likes.push(DEMO_USER_ID);
  }

  // Comments
  const comments: Record<ID, Comment> = {};
  const commentsByPost: Record<ID, ID[]> = {};
  let commentSeq = 1;
  for (const post of Object.values(posts)) {
    const count = 2 + Math.floor(rand() * 3);
    const commenters = sample(rand, allUserIds.filter((id) => id !== post.userId), count);
    const ids: ID[] = [];
    let cursor = post.createdAt + 5 * MIN;
    for (const commenter of commenters) {
      const id = `c${String(commentSeq++).padStart(3, '0')}`;
      cursor = Math.min(now - MIN, cursor + (10 + Math.floor(rand() * 90)) * MIN);
      const likesPool = sample(rand, allUserIds.filter((u) => u !== commenter), Math.floor(rand() * 3));
      const text = COMMENT_POOL[Math.floor(rand() * COMMENT_POOL.length)];
      comments[id] = { id, postId: post.id, userId: commenter, text, createdAt: cursor, likes: likesPool };
      ids.push(id);
    }
    // A couple of hand-written comments so the feed reads naturally (ids match notifications).
    if (post.id === 'p07') {
      const id = 'c_p07_mina';
      comments[id] = { id, postId: post.id, userId: 'u_mina', text: 'the water looks unreal 🌊', createdAt: now - 50 * MIN, likes: ['u_sara', 'u_ava'] };
      ids.push(id);
    }
    if (post.id === 'p24') {
      const id = 'c_p24_ava';
      comments[id] = { id, postId: post.id, userId: 'u_ava', text: 'the type on this!!', createdAt: post.createdAt + 6 * HOUR, likes: ['u_sara'] };
      ids.push(id);
    }
    if (post.id === 'p26') {
      const id = 'c_p26_noah';
      comments[id] = { id, postId: post.id, userId: 'u_noah', text: 'fog photos >>>', createdAt: now - 2 * DAY, likes: ['u_sara'] };
      ids.push(id);
    }
    ids.sort((a, b) => comments[a].createdAt - comments[b].createdAt);
    commentsByPost[post.id] = ids;
  }

  // Stories
  const stories: Record<ID, Story> = {};
  const storyOrder: ID[] = [];
  for (const seed of STORY_SEEDS) {
    stories[seed.id] = {
      id: seed.id,
      userId: seed.user,
      kind: seed.kind,
      media: seed.media,
      text: seed.text,
      bg: seed.bg,
      createdAt: now - seed.hoursAgo * HOUR,
      viewers: [...seed.viewers],
      music: seed.music,
    };
    storyOrder.push(seed.id);
  }
  storyOrder.sort((a, b) => stories[b].createdAt - stories[a].createdAt);

  const highlights: Highlight[] = [
    { id: 'hl01', userId: 'u_sara', title: 'trips', cover: img('coast'), storyIds: ['h01', 'h02'], createdAt: now - 60 * DAY },
    { id: 'hl02', userId: 'u_sara', title: 'coffee', cover: img('latte'), storyIds: ['h03'], createdAt: now - 50 * DAY },
    { id: 'hl03', userId: 'u_ava', title: 'travel', cover: img('aurora'), storyIds: ['h04', 'h05'], createdAt: now - 80 * DAY },
    { id: 'hl04', userId: 'u_liam', title: 'streets', cover: img('street'), storyIds: ['h06'], createdAt: now - 70 * DAY },
    { id: 'hl05', userId: 'u_mina', title: 'design', cover: img('studio'), storyIds: ['h07'], createdAt: now - 40 * DAY },
  ];

  // Notifications for the demo user (newest first)
  const notifications: NotificationItem[] = [
    { id: 'n01', kind: 'like', userId: 'u_sara', actorId: 'u_mina', postId: 'p07', createdAt: now - 30 * MIN, read: false },
    { id: 'n02', kind: 'like', userId: 'u_sara', actorId: 'u_ava', postId: 'p07', createdAt: now - 33 * MIN, read: false },
    { id: 'n03', kind: 'like', userId: 'u_sara', actorId: 'u_liam', postId: 'p07', createdAt: now - 40 * MIN, read: true },
    { id: 'n04', kind: 'comment', userId: 'u_sara', actorId: 'u_mina', postId: 'p07', commentId: 'c_p07_mina', text: 'the water looks unreal 🌊', createdAt: now - 50 * MIN, read: false },
    { id: 'n05', kind: 'follow', userId: 'u_sara', actorId: 'u_theo', createdAt: now - 2 * HOUR, read: false },
    { id: 'n06', kind: 'follow_request', userId: 'u_sara', actorId: 'u_zara', createdAt: now - 3 * HOUR, read: false },
    { id: 'n07', kind: 'story_reply', userId: 'u_sara', actorId: 'u_ava', storyId: 's01', text: 'where is this??', createdAt: now - 1.2 * HOUR, read: true },
    { id: 'n08', kind: 'story_like', userId: 'u_sara', actorId: 'u_liam', storyId: 's01', createdAt: now - 1.4 * HOUR, read: true },
    { id: 'n09', kind: 'follow', userId: 'u_sara', actorId: 'u_elena', createdAt: now - 5 * HOUR, read: true },
    { id: 'n10', kind: 'comment', userId: 'u_sara', actorId: 'u_noah', postId: 'p26', text: 'fog photos >>>', createdAt: now - 2 * DAY, read: true },
    { id: 'n11', kind: 'like', userId: 'u_sara', actorId: 'u_elena', postId: 'p26', createdAt: now - 2.1 * DAY, read: true },
    { id: 'n12', kind: 'comment_like', userId: 'u_sara', actorId: 'u_ava', postId: 'p24', commentId: 'c_p24_ava', createdAt: now - 3 * DAY, read: true },
    { id: 'n13', kind: 'mention', userId: 'u_sara', actorId: 'u_samira', postId: 'p12', text: "@sara.rahimi you'd crush this trail", createdAt: now - 20 * HOUR, read: true },
    { id: 'n14', kind: 'like', userId: 'u_sara', actorId: 'u_ava', postId: 'p17', createdAt: now - 1.5 * DAY, read: true },
  ];

  const activeNotifications = [...notifications].sort((a, b) => b.createdAt - a.createdAt);

  // Chats + messages
  const chats: Record<ID, Chat> = {};
  const chatOrder: ID[] = [];
  const messages: Record<ID, Message> = {};
  const messagesByChat: Record<ID, ID[]> = {};
  let msgSeq = 1;
  for (const seed of CHAT_SEEDS) {
    const chatId = seed.id;
    const ids: ID[] = [];
    let lastAt = now - 30 * DAY;
    let lastFromMe = 0;
    for (const m of seed.messages) {
      const senderId = m.from === 'me' ? DEMO_USER_ID : m.from;
      const id = `m${String(msgSeq++).padStart(3, '0')}`;
      const createdAt = now - m.at;
      const message: Message = {
        id,
        chatId,
        senderId,
        kind: m.kind ?? 'text',
        text: m.text,
        media: m.media,
        postId: m.postId,
        createdAt,
        reaction: m.reaction,
      };
      messages[id] = message;
      ids.push(id);
      lastAt = Math.max(lastAt, createdAt);
      if (senderId === DEMO_USER_ID) lastFromMe = Math.max(lastFromMe, createdAt);
    }
    ids.sort((a, b) => messages[a].createdAt - messages[b].createdAt);
    messagesByChat[chatId] = ids;
    const readTsMe = seed.readByMe ? lastAt : lastFromMe > 0 ? Math.min(lastAt - 1, lastFromMe) : lastAt - 1;
    chats[chatId] = {
      id: chatId,
      participantIds: [DEMO_USER_ID, seed.other],
      createdAt: now - 30 * DAY,
      lastMessageAt: lastAt,
      lastReadAt: { [DEMO_USER_ID]: readTsMe, [seed.other]: lastAt },
    };
    chatOrder.push(chatId);
  }
  chatOrder.sort((a, b) => chats[b].lastMessageAt - chats[a].lastMessageAt);

  const notes: Record<ID, Note> = {};
  for (const n of NOTE_SEEDS) {
    notes[n.user] = { userId: n.user, text: n.text, createdAt: now - n.minsAgo * MIN };
  }

  const settings: Settings = defaultSettings();

  const data: AppData = {
    version: DATA_VERSION,
    users,
    posts,
    comments,
    commentsByPost,
    stories,
    storyOrder,
    highlights,
    notifications: activeNotifications,
    chats,
    chatOrder,
    messages,
    messagesByChat,
    notes,
    follows,
    followRequests,
    saves,
    sessionUserIds: [],
    currentUserId: null,
    settings,
    recentSearches: [],
    seededAt: now,
    updatedAt: now,
  };
  return data;
}

