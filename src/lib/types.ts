export type ID = string;

export interface User {
  id: ID;
  username: string;
  name: string;
  avatar: string;
  bio: string;
  website?: string;
  pronouns?: string;
  isPrivate: boolean;
  isVerified?: boolean;
  isDemo?: boolean;
  passwordHash?: string;
  passwordSalt?: string;
  /** Simulated community followers beyond the local accounts (demo world count only). */
  followerBoost?: number;
  createdAt: number;
}

export type FilterId =
  | 'normal'
  | 'clarendon'
  | 'gingham'
  | 'moon'
  | 'lark'
  | 'reyes'
  | 'juno'
  | 'noir';

export interface MusicTrack {
  title: string;
  artist: string;
}

export interface Post {
  id: ID;
  userId: ID;
  kind: 'photo' | 'reel';
  /** Image refs: `/media/seed/...` for bundled demo media, `media:<id>` for on-device blobs. */
  media: string[];
  /** Video ref for reels. */
  video?: string;
  caption: string;
  location?: string;
  filter?: FilterId;
  hashtags: string[];
  altText?: string;
  taggedUserIds?: ID[];
  likes: ID[];
  /** Simulated community likes beyond the local accounts (demo world count only). */
  likeBoost?: number;
  archived?: boolean;
  pinned?: boolean;
  hideLikes?: boolean;
  createdAt: number;
  music?: MusicTrack;
}

export interface Comment {
  id: ID;
  postId: ID;
  userId: ID;
  text: string;
  createdAt: number;
  likes: ID[];
}

export interface Story {
  id: ID;
  userId: ID;
  kind: 'image' | 'text';
  media?: string;
  text?: string;
  /** Gradient preset id for text stories. */
  bg?: string;
  caption?: string;
  createdAt: number;
  viewers: ID[];
  music?: MusicTrack;
}

export interface Highlight {
  id: ID;
  userId: ID;
  title: string;
  cover: string;
  storyIds: ID[];
  createdAt: number;
}

export type NotificationKind =
  | 'like'
  | 'comment'
  | 'comment_like'
  | 'follow'
  | 'follow_request'
  | 'follow_accepted'
  | 'mention'
  | 'story_like'
  | 'story_reply';

export interface NotificationItem {
  id: ID;
  kind: NotificationKind;
  /** Recipient. */
  userId: ID;
  /** The person who did the thing. */
  actorId: ID;
  postId?: ID;
  commentId?: ID;
  storyId?: ID;
  text?: string;
  createdAt: number;
  read: boolean;
}

export interface Chat {
  id: ID;
  participantIds: ID[];
  createdAt: number;
  lastMessageAt: number;
  /** userId -> timestamp up to which they have read the chat. */
  lastReadAt: Record<ID, number>;
}

export type MessageKind = 'text' | 'image' | 'post' | 'reel' | 'story_reply';

export interface Message {
  id: ID;
  chatId: ID;
  senderId: ID;
  kind: MessageKind;
  text?: string;
  media?: string;
  postId?: ID;
  storyId?: ID;
  createdAt: number;
  reaction?: string;
}

export interface Note {
  userId: ID;
  text: string;
  createdAt: number;
}

export type ThemeMode = 'dark' | 'light' | 'system';

export interface Settings {
  theme: ThemeMode;
  reduceMotion: boolean;
  notifyLikes: boolean;
  notifyComments: boolean;
  notifyFollows: boolean;
  notifyMessages: boolean;
}

export interface AppData {
  version: number;
  users: Record<ID, User>;
  posts: Record<ID, Post>;
  comments: Record<ID, Comment>;
  commentsByPost: Record<ID, ID[]>;
  stories: Record<ID, Story>;
  storyOrder: ID[];
  highlights: Highlight[];
  notifications: NotificationItem[];
  chats: Record<ID, Chat>;
  chatOrder: ID[];
  messages: Record<ID, Message>;
  messagesByChat: Record<ID, ID[]>;
  notes: Record<ID, Note>;
  /** userId -> ids of users they follow (accepted). */
  follows: Record<ID, ID[]>;
  /** userId -> ids of users requesting to follow them. */
  followRequests: Record<ID, ID[]>;
  /** userId -> saved post ids. */
  saves: Record<ID, ID[]>;
  sessionUserIds: ID[];
  currentUserId: ID | null;
  settings: Settings;
  recentSearches: string[];
  seededAt: number;
  updatedAt: number;
}

export interface FollowResult {
  status: 'following' | 'requested' | 'none';
}

export interface AuthResult {
  ok: boolean;
  error?: string;
  field?: string;
  userId?: ID;
}

export interface ProfilePatch {
  name?: string;
  username?: string;
  bio?: string;
  website?: string;
  pronouns?: string;
  avatar?: string;
}

export interface CreatePostInput {
  kind?: 'photo' | 'reel';
  media: string[];
  video?: string;
  caption: string;
  location?: string;
  filter?: FilterId;
  music?: MusicTrack;
  altText?: string;
}

export interface CreateStoryInput {
  kind: 'image' | 'text';
  media?: string;
  text?: string;
  bg?: string;
  music?: MusicTrack;
}

export interface PostDeletion {
  post: Post;
  comments: Comment[];
  commentIds: ID[];
}

export const DATA_VERSION = 1;
export const STORY_TTL_MS = 24 * 60 * 60 * 1000;
export const NOTE_TTL_MS = 24 * 60 * 60 * 1000;
export const MAX_CAPTION = 2200;
export const MAX_COMMENT = 500;
export const MAX_MESSAGE = 1000;
export const MAX_BIO = 150;
export const MAX_NOTE = 60;
export const MAX_CAROUSEL = 5;
export const DEMO_PASSWORD = 'demo1234';
