export interface User {
  id: string;
  email: string;
  username: string;
  displayName?: string;
  bio?: string;
  avatarId?: string;
  avatarUrl?: string;
  role: 'USER' | 'ADMIN';
  isActive: boolean;
  isEmailVerified?: boolean;
  patreonUrl?: string;
  donationUrl?: string;
  createdAt: string;
  lastLoginAt?: string;
}

export interface Link {
  id: string;
  userId: string;
  originalUrl: string;
  shortCode: string;
  customAlias?: string;
  domainId?: string;
  domain?: { domain: string };
  title?: string;
  description?: string;
  previewImageId?: string;
  tags: string[];
  expiresAt?: string;
  hasPassword: boolean;
  isActive: boolean;
  totalClicks: number;
  shortUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface Click {
  id: string;
  linkId: string;
  country?: string;
  city?: string;
  device?: string;
  browser?: string;
  os?: string;
  referer?: string;
  clickedAt: string;
}

export interface LinkAnalytics {
  totalClicks: number;
  periodClicks: number;
  dailyClicks: { date: string; clicks: number }[];
  countries: { label: string; count: number }[];
  devices: { label: string; count: number }[];
  browsers: { label: string; count: number }[];
  referers: { label: string; count: number }[];
}

export interface UserAnalytics extends LinkAnalytics {
  topLinks: (Link & { periodClicks: number })[];
}

export interface AdminAnalytics {
  totalUsers: number;
  totalLinks: number;
  totalClicks: number;
  periodClicks: number;
  newUsers: number;
  dailyClicks: { date: string; clicks: number }[];
}

export interface Domain {
  id: string;
  userId: string;
  domain: string;
  isVerified: boolean;
  isActive: boolean;
  verifyToken?: string;
  createdAt: string;
  _count?: { links: number };
}

export interface Image {
  id: string;
  userId: string;
  filename: string;
  hash: string;
  size: number;
  mimeType: string;
  width?: number;
  height?: number;
  isActive: boolean;
  createdAt: string;
  url?: string;
}

export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  lastUsedAt?: string;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  items?: T[];
  links?: T[];
  users?: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
}
