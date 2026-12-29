import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { registerLicenseRoutes, requireActiveLicense } from './server/license';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_YT_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
]);

const ALLOWED_IMAGE_HOST_SUFFIXES = [
  'ytimg.com',
  'googleusercontent.com',
  'ggpht.com',
];

const BROWSER_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  Cookie: 'CONSENT=YES+cb.20240101-01-p0.en+FX+999; SOCS=CAI',
};

function isAllowedImageUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_IMAGE_HOST_SUFFIXES.some(
      (suffix) => host === suffix || host.endsWith('.' + suffix)
    );
  } catch {
    return false;
  }
}

function normalizeYouTubeText(raw: string): string {
  return raw.replace(/[\u00a0\u202f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').trim();
}

function parseAbbreviatedNumber(raw: string | undefined | null): number {
  if (!raw) return 0;
  const cleaned = normalizeYouTubeText(raw)
    .replace(/,/g, '')
    .replace(/subscribers?|views?|videos?|likes?|comments?/gi, '')
    .trim();
  const match = cleaned.match(/([\d.]+)\s*(thousand|million|billion|lakh|crore|cr|k|m|b)?/i);
  if (!match) return 0;
  const num = parseFloat(match[1]);
  if (Number.isNaN(num)) return 0;
  const unit = (match[2] || '').toLowerCase();
  switch (unit) {
    case 'k':
    case 'thousand':
      return Math.round(num * 1_000);
    case 'lakh':
      return Math.round(num * 100_000);
    case 'm':
    case 'million':
      return Math.round(num * 1_000_000);
    case 'crore':
    case 'cr':
      return Math.round(num * 10_000_000);
    case 'b':
    case 'billion':
      return Math.round(num * 1_000_000_000);
    default:
      return Math.round(num);
  }
}


function parseSubscriberCountText(raw: string): number | null {
  const normalized = normalizeYouTubeText(raw);
  if (/^no\s+subscribers?$/i.test(normalized)) return 0;
  const match = normalized.match(
    /([\d,.]+)\s*(thousand|million|billion|lakh|crore|cr|k|m|b)?\s+subscribers?/i
  );
  if (!match) return null;
  return parseAbbreviatedNumber(`${match[1]} ${match[2] || ''}`.trim());
}

function parseVideoCountText(raw: string): number | null {
  const normalized = normalizeYouTubeText(raw);
  if (/^no\s+videos?$/i.test(normalized)) return 0;
  const match = normalized.match(
    /([\d,.]+)\s*(thousand|million|billion|lakh|crore|cr|k|m|b)?\s+videos?/i
  );
  if (!match) return null;
  return parseAbbreviatedNumber(`${match[1]} ${match[2] || ''}`.trim());
}

function extractIconName(node: unknown): string {
  try {
    const record = node as Record<string, any> | null | undefined;
    const sources =
      record?.ytIcon?.sources ||
      record?.element?.type?.imageType?.image?.sources ||
      record?.sources;
    if (Array.isArray(sources) && sources.length > 0) {
      return String(
        sources[0]?.customImageSource?.youtubeIconSource?.clientResource?.icon ||
          sources[0]?.clientResource?.imageName ||
          ''
      );
    }
  } catch {
    // Ignore malformed icon nodes.
  }
  return '';
}

function parseCompactHeaderMetadataPart(part: Record<string, any>): {
  handle: string;
  subscribers: number | null;
  videos: number | null;
} {
  let handle = '';
  let subscribers: number | null = null;
  let videos: number | null = null;

  const content =
    typeof part?.text?.content === 'string' ? normalizeYouTubeText(part.text.content) : '';
  const accessibilityLabel =
    typeof part?.accessibilityLabel === 'string'
      ? normalizeYouTubeText(part.accessibilityLabel)
      : '';
  const leadingIcon = extractIconName(part?.leadingIcon);
  const attachmentRuns = Array.isArray(part?.text?.attachmentRuns)
    ? (part.text.attachmentRuns as Record<string, any>[])
    : [];

  if (content && /^@[a-zA-Z0-9._-]+$/.test(content)) {
    handle = content;
  }

  // Modern YouTube compact header merges subscribers and videos with an inline icon run,
  // e.g. content: "130K7", attachmentRuns: [{ startIndex: 4, icon: "YTICON_OUTLINE_VIDEO_S24" }],
  // accessibilityLabel: "130 thousand subscribers, 7 videos".
  const looksLikeSubscriberPart =
    /PERSON|PEOPLE|SUBSCRIBER/i.test(leadingIcon) ||
    /subscribers?/i.test(accessibilityLabel) ||
    /subscribers?/i.test(content);

  if (looksLikeSubscriberPart) {
    const videoRun = attachmentRuns.find(
      (run) =>
        typeof run?.startIndex === 'number' &&
        run.startIndex > 0 &&
        /VIDEO/i.test(extractIconName(run))
    );
    const firstRun =
      videoRun ||
      attachmentRuns.find(
        (run) => typeof run?.startIndex === 'number' && run.startIndex > 0 && run.startIndex < content.length
      );

    if (firstRun && content) {
      const subChunk = content.slice(0, firstRun.startIndex).trim();
      const vidChunk = content.slice(firstRun.startIndex + (Number(firstRun.length) || 0)).trim();
      if (/^[\d,.]+\s*(?:thousand|million|billion|lakh|crore|cr|k|m|b)?$/i.test(subChunk)) {
        subscribers = parseAbbreviatedNumber(subChunk);
      }
      if (
        vidChunk &&
        /^[\d,.]+\s*(?:thousand|million|billion|lakh|crore|cr|k|m|b)?$/i.test(vidChunk)
      ) {
        videos = parseAbbreviatedNumber(vidChunk);
      }
    }

    if (subscribers === null && accessibilityLabel) {
      subscribers = parseSubscriberCountText(accessibilityLabel);
    }
    if (subscribers === null && content) {
      subscribers = parseSubscriberCountText(content);
      if (
        subscribers === null &&
        /^[\d,.]+\s*(?:thousand|million|billion|lakh|crore|cr|k|m|b)?$/i.test(content) &&
        /PERSON|PEOPLE|SUBSCRIBER/i.test(leadingIcon)
      ) {
        subscribers = parseAbbreviatedNumber(content);
      }
    }
  }

  if (videos === null && accessibilityLabel) {
    videos = parseVideoCountText(accessibilityLabel);
  }
  if (videos === null && content) {
    videos = parseVideoCountText(content);
    if (
      videos === null &&
      /VIDEO/i.test(leadingIcon) &&
      /^[\d,.]+\s*(?:thousand|million|billion|lakh|crore|cr|k|m|b)?$/i.test(content)
    ) {
      videos = parseAbbreviatedNumber(content);
    }
  }

  return { handle, subscribers, videos };
}

function collectAllStrings(value: unknown, collector: string[], depth = 0): void {
  if (value == null || depth > 18) return;
  if (typeof value === 'string') {
    if (value.length > 0 && value.length < 200) collector.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectAllStrings(item, collector, depth + 1);
    return;
  }
  if (typeof value === 'object') {
    for (const child of Object.values(value as Record<string, unknown>)) {
      collectAllStrings(child, collector, depth + 1);
    }
  }
}

function extractLikeCountFromButton(button: unknown): number | null {
  const labels: string[] = [];
  const titles: string[] = [];

  const visit = (value: unknown, depth = 0): void => {
    if (value == null || depth > 14) return;
    if (Array.isArray(value)) {
      for (const item of value) visit(item, depth + 1);
      return;
    }
    if (typeof value !== 'object') return;

    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      if (typeof child === 'string') {
        if (/^(accessibilityText|label)$/i.test(key)) labels.push(child);
        if (/^(title|simpleText|text|content)$/i.test(key)) titles.push(child);
      } else {
        visit(child, depth + 1);
      }
    }
  };
  visit(button);

  for (const label of labels) {
    const exact = label.match(/(?:like this video )?along with\s+([\d,]+)\s+other/i);
    if (exact) return Number.parseInt(exact[1].replace(/,/g, ''), 10);
    const factoid = label.match(/([\d.,]+\s*[KMBkmb]?)\s+likes?/i);
    if (factoid) return parseAbbreviatedNumber(factoid[1]);
  }

  for (const title of titles) {
    const clean = title.trim();
    if (/^[\d.,]+\s*[KMBkmb]?$/.test(clean)) {
      return parseAbbreviatedNumber(clean);
    }
  }
  return null;
}

function extractVideoLikeCount(ytData: unknown): number | null {
  const buttons: unknown[] = [];
  const visit = (value: unknown, depth = 0): void => {
    if (value == null || depth > 24) return;
    if (Array.isArray(value)) {
      for (const item of value) visit(item, depth + 1);
      return;
    }
    if (typeof value !== 'object') return;

    const record = value as Record<string, unknown>;
    if (record.segmentedLikeDislikeButtonViewModel) {
      buttons.push(record.segmentedLikeDislikeButtonViewModel);
    }
    if (record.segmentedLikeDislikeButtonRenderer) {
      buttons.push(record.segmentedLikeDislikeButtonRenderer);
    }
    if (record.toggleButtonRenderer) {
      buttons.push(record.toggleButtonRenderer);
    }
    for (const child of Object.values(record)) visit(child, depth + 1);
  };
  visit(ytData);

  for (const button of buttons) {
    const count = extractLikeCountFromButton(button);
    if (count !== null && Number.isFinite(count)) return count;
  }
  return null;
}

function extractBalancedJson(html: string, marker: string): unknown | null {
  const idx = html.indexOf(marker);
  if (idx === -1) return null;
  const start = html.indexOf('{', idx + marker.length);
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;
  const limit = Math.min(html.length, start + 2_500_000);

  for (let i = start; i < limit; i++) {
    const ch = html[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
    } else {
      if (ch === '"') {
        inString = true;
      } else if (ch === '{') {
        depth++;
      } else if (ch === '}') {
        depth--;
        if (depth === 0) {
          const jsonStr = html.slice(start, i + 1);
          try {
            return JSON.parse(jsonStr);
          } catch {
            return null;
          }
        }
      }
    }
  }
  return null;
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

function parseRelativeAge(isoDate: string): string {
  const publishedMs = Date.parse(isoDate);
  if (Number.isNaN(publishedMs)) return 'Recently';
  const diffMs = Math.max(0, Date.now() - publishedMs);
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) {
    const safeMins = Math.max(1, mins);
    return `First ${safeMins} ${safeMins === 1 ? 'minute' : 'minutes'}`;
  }
  const hours = Math.floor(mins / 60);
  if (hours < 24) {
    const remMins = mins % 60;
    const hrLabel = `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
    if (remMins === 0) return `First ${hrLabel}`;
    return `First ${hrLabel} ${remMins} ${remMins === 1 ? 'minute' : 'minutes'}`;
  }
  const days = Math.floor(hours / 24);
  if (days < 7) {
    const remHours = hours % 24;
    const dayLabel = `${days} ${days === 1 ? 'day' : 'days'}`;
    if (remHours === 0) return `First ${dayLabel}`;
    return `First ${dayLabel} ${remHours} ${remHours === 1 ? 'hour' : 'hours'}`;
  }
  if (days < 30) {
    const weeks = Math.floor(days / 7);
    return `${weeks} ${weeks === 1 ? 'week' : 'weeks'} ago`;
  }
  if (days < 365) {
    const months = Math.floor(days / 30);
    return `${months} ${months === 1 ? 'month' : 'months'} ago`;
  }
  const years = Math.floor(days / 365);
  return `${years} ${years === 1 ? 'year' : 'years'} ago`;
}

function buildCanonicalYouTubeUrl(rawInput: string): {
  kind: 'channel' | 'video';
  url: string;
  videoId?: string;
} | null {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 300) return null;

  // Support bare @handle input like "@MrBeast"
  if (/^@[a-zA-Z0-9._-]{2,80}$/.test(trimmed)) {
    return { kind: 'channel', url: `https://www.youtube.com/${trimmed}` };
  }

  // Support bare UC channel ID
  if (/^UC[a-zA-Z0-9_-]{22}$/.test(trimmed)) {
    return { kind: 'channel', url: `https://www.youtube.com/channel/${trimmed}` };
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = 'https://' + candidate;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YT_HOSTS.has(host)) return null;

  const segments = parsed.pathname.split('/').filter(Boolean);

  if (host === 'youtu.be') {
    const vid = segments[0];
    if (vid && /^[a-zA-Z0-9_-]{11}$/.test(vid)) {
      return {
        kind: 'video',
        url: `https://www.youtube.com/watch?v=${vid}`,
        videoId: vid,
      };
    }
    return null;
  }

  if (segments.length === 0) return null;

  const first = segments[0];
  if (first === 'watch') {
    const vid = parsed.searchParams.get('v');
    if (vid && /^[a-zA-Z0-9_-]{11}$/.test(vid)) {
      return {
        kind: 'video',
        url: `https://www.youtube.com/watch?v=${vid}`,
        videoId: vid,
      };
    }
    return null;
  }

  if (first === 'shorts' && segments[1] && /^[a-zA-Z0-9_-]{11}$/.test(segments[1])) {
    return {
      kind: 'video',
      url: `https://www.youtube.com/watch?v=${segments[1]}`,
      videoId: segments[1],
    };
  }

  if (first.startsWith('@') && /^@[a-zA-Z0-9._-]{2,80}$/.test(first)) {
    return { kind: 'channel', url: `https://www.youtube.com/${first}` };
  }

  if (first === 'channel' && segments[1] && /^UC[a-zA-Z0-9_-]{22}$/.test(segments[1])) {
    return { kind: 'channel', url: `https://www.youtube.com/channel/${segments[1]}` };
  }

  if ((first === 'c' || first === 'user') && segments[1] && /^[a-zA-Z0-9._%-]{1,100}$/.test(segments[1])) {
    return {
      kind: 'channel',
      url: `https://www.youtube.com/${first}/${encodeURIComponent(decodeURIComponent(segments[1]))}`,
    };
  }

  // Fallback for custom vanity path like youtube.com/ChannelName
  if (/^[a-zA-Z0-9._-]{2,80}$/.test(first) && !['feed', 'playlist', 'results', 'gaming'].includes(first)) {
    return { kind: 'channel', url: `https://www.youtube.com/${first}` };
  }

  return null;
}

async function safeFetchText(url: string, timeoutMs = 9000): Promise<string> {
  let currentUrl = url;
  for (let hop = 0; hop < 3; hop++) {
    const parsed = new URL(currentUrl);
    if (
      parsed.protocol !== 'https:' ||
      !ALLOWED_YT_HOSTS.has(parsed.hostname.toLowerCase())
    ) {
      throw new Error('Blocked outbound URL');
    }

    const res = await fetch(currentUrl, {
      headers: BROWSER_HEADERS,
      signal: AbortSignal.timeout(timeoutMs),
      redirect: 'manual',
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) throw new Error('Invalid redirect response');
      const nextUrl = new URL(location, currentUrl);
      if (
        nextUrl.protocol !== 'https:' ||
        !ALLOWED_YT_HOSTS.has(nextUrl.hostname.toLowerCase())
      ) {
        throw new Error('Redirected outside YouTube');
      }
      currentUrl = nextUrl.toString();
      continue;
    }

    if (!res.ok) {
      throw new Error(`YouTube responded with status ${res.status}`);
    }
    return await res.text();
  }
  throw new Error('Too many redirects from YouTube');
}

interface ParsedVideoStats {
  likes: number | null;
  comments: number;
  views?: number;
  isShort?: boolean;
  duration?: string;
}

async function fetchVideoEngagement(videoId: string): Promise<ParsedVideoStats> {
  try {
    const html = await safeFetchText(`https://www.youtube.com/watch?v=${videoId}`, 5000);
    let likes: number | null = null;
    let comments = 0;
    let views: number | undefined;
    let duration: string | undefined;

    // Extract view count from player response / microformat
    const viewMatch = html.match(/"viewCount"\s*:\s*"(\d+)"/);
    if (viewMatch) views = parseInt(viewMatch[1], 10);

    const lengthMatch = html.match(/"lengthSeconds"\s*:\s*"(\d+)"/);
    const approxMsMatch = html.match(/"approxDurationMs"\s*:\s*"(\d+)"/);
    const metaIsoMatch =
      html.match(/<meta[^>]+itemprop="duration"[^>]+content="(PT[^"]+)"/i) ||
      html.match(/content="(PT[^"]+)"[^>]+itemprop="duration"/i);
    const lengthTextMatch = html.match(/"lengthText"\s*:\s*\{\s*"simpleText"\s*:\s*"(\d+:\d+(?::\d+)?)"/);
    let isShort = false;
    if (lengthMatch) {
      const secs = parseInt(lengthMatch[1], 10);
      isShort = secs > 0 && secs <= 62;
      duration = formatVideoDuration(secs);
    } else if (approxMsMatch) {
      const secs = Math.round(parseInt(approxMsMatch[1], 10) / 1000);
      if (secs > 0) {
        isShort = secs <= 62;
        duration = formatVideoDuration(secs);
      }
    } else if (metaIsoMatch) {
      const parsed = parseYouTubeIsoDuration(metaIsoMatch[1]);
      if (parsed) {
        duration = parsed;
        const parts = parsed.split(':').map((n) => parseInt(n, 10) || 0);
        const totalSecs =
          parts.length === 3
            ? parts[0] * 3600 + parts[1] * 60 + parts[2]
            : parts[0] * 60 + (parts[1] || 0);
        isShort = totalSecs > 0 && totalSecs <= 62;
      }
    } else if (lengthTextMatch) {
      duration = lengthTextMatch[1];
    }

    // Parse YouTube's current segmented button model, then use HTML fallbacks.
    const ytInitialData = extractBalancedJson(html, 'var ytInitialData =');
    likes = extractVideoLikeCount(ytInitialData);
    if (likes === null) {
      const likeAccMatch = html.match(/(?:like this video )?along with ([\d,]+) other/i);
      if (likeAccMatch) {
        likes = Number.parseInt(likeAccMatch[1].replace(/,/g, ''), 10);
      } else {
        const likeFactoid = html.match(/"label"\s*:\s*"([\d.,]+[KMBkmb]?)\s+likes?"/i);
        const defaultTextMatch = html.match(
          /"buttonViewModel"\s*:\s*\{[\s\S]{0,900}?"title"\s*:\s*"([\d.,]+\s*[KMBkmb]?)"/
        );
        const fallbackText = likeFactoid?.[1] || defaultTextMatch?.[1];
        if (fallbackText) likes = parseAbbreviatedNumber(fallbackText);
      }
    }

    // Comments count from engagement panel header
    const commentsMatch = html.match(
      /"engagement-panel-comments-section"[\s\S]{0,1200}?"contextualInfo"\s*:\s*\{"runs"\s*:\s*\[\{"text"\s*:\s*"([^"]+)"/
    );
    if (commentsMatch) {
      comments = parseAbbreviatedNumber(commentsMatch[1]);
    } else {
      const altComments = html.match(/"commentCount"\s*:\s*\{"simpleText"\s*:\s*"([^"]+)"/);
      if (altComments) {
        comments = parseAbbreviatedNumber(altComments[1]);
      }
    }

    return { likes, comments, views, isShort, duration };
  } catch {
    return { likes: null, comments: 0 };
  }
}

async function fetchYouTubeApiJson(endpoint: string, params: Record<string, string>): Promise<any | null> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) return null;
  const url = new URL(`https://www.googleapis.com/youtube/v3/${endpoint}`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  url.searchParams.set('key', apiKey);
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) {
      // Do not log the URL: it contains the private API key.
      console.error(`YouTube Data API request failed: ${response.status}`);
      return null;
    }
    return await response.json();
  } catch {
    console.error('YouTube Data API request failed.');
    return null;
  }
}

async function fetchOfficialChannelStats(channelId: string): Promise<{ subscribers: number | null; views: number | null }> {
  if (!process.env.YOUTUBE_API_KEY || !channelId) {
    return { subscribers: null, views: null };
  }
  const data = await fetchYouTubeApiJson('channels', {
    part: 'statistics',
    id: channelId,
  });
  const item = data?.items?.[0];
  if (!item) return { subscribers: null, views: null };
  const rawSubscribers = item.statistics?.hiddenSubscriberCount === true
    ? null
    : Number(item.statistics?.subscriberCount);
  const rawViews = Number(item.statistics?.viewCount);
  return {
    subscribers: rawSubscribers !== null && Number.isFinite(rawSubscribers) && rawSubscribers >= 0
      ? rawSubscribers
      : null,
    views: Number.isFinite(rawViews) && rawViews >= 0 ? rawViews : null,
  };
}

function formatVideoDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;
  return hours > 0
    ? `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
    : `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function parseYouTubeIsoDuration(value: unknown): string {
  if (typeof value !== 'string') return '';
  const match = value.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!match) return '';
  const hours = Number(match[1] || 0);
  const minutes = Number(match[2] || 0);
  const seconds = Number(match[3] || 0);
  return formatVideoDuration(hours * 3600 + minutes * 60 + seconds);
}

async function fetchOfficialVideoStats(videoIds: string[]): Promise<Map<string, { likes: number | null; comments: number; views: number; duration: string }>> {
  const results = new Map<string, { likes: number | null; comments: number; views: number; duration: string }>();
  if (!process.env.YOUTUBE_API_KEY || videoIds.length === 0) return results;
  // YouTube Data API accepts up to 50 video IDs per request.
  for (let i = 0; i < videoIds.length; i += 50) {
    const ids = videoIds.slice(i, i + 50);
    const data = await fetchYouTubeApiJson('videos', {
      part: 'statistics,contentDetails',
      id: ids.join(','),
    });
    for (const item of data?.items || []) {
      const stats = item.statistics || {};
      const parsedLikes = stats.likeCount == null ? null : Number(stats.likeCount);
      const parsedComments = stats.commentCount == null ? 0 : Number(stats.commentCount);
      const parsedViews = stats.viewCount == null ? 0 : Number(stats.viewCount);
      results.set(item.id, {
        likes: Number.isFinite(parsedLikes) ? parsedLikes : null,
        comments: Number.isFinite(parsedComments) ? parsedComments : 0,
        views: Number.isFinite(parsedViews) ? parsedViews : 0,
        duration: parseYouTubeIsoDuration(item.contentDetails?.duration),
      });
    }
  }
  return results;
}

const MAX_IMPORTED_VIDEOS = 25;

async function fetchOfficialChannelUploads(
  channelId: string,
  maxResults = MAX_IMPORTED_VIDEOS
): Promise<RawVideoItem[]> {
  if (!process.env.YOUTUBE_API_KEY || !/^UC[a-zA-Z0-9_-]{22}$/.test(channelId)) return [];
  const uploadsPlaylistId = `UU${channelId.slice(2)}`;
  const clampedMax = Math.min(50, Math.max(1, maxResults));
  const data = await fetchYouTubeApiJson('playlistItems', {
    part: 'snippet,contentDetails',
    playlistId: uploadsPlaylistId,
    maxResults: String(clampedMax),
  });
  const items: RawVideoItem[] = [];
  for (const item of data?.items || []) {
    const snippet = item?.snippet || {};
    const vidId = item?.contentDetails?.videoId || snippet?.resourceId?.videoId || '';
    if (!/^[A-Za-z0-9_-]{11}$/.test(vidId)) continue;
    const ownerChannelId = snippet?.videoOwnerChannelId || snippet?.channelId || '';
    if (ownerChannelId && ownerChannelId !== channelId) continue;
    const title = decodeXmlEntities(String(snippet?.title || 'Untitled Video'));
    const thumbs = snippet?.thumbnails || {};
    const thumbCandidate =
      thumbs.maxres?.url ||
      thumbs.standard?.url ||
      thumbs.high?.url ||
      thumbs.medium?.url ||
      thumbs.default?.url ||
      `https://i.ytimg.com/vi/${vidId}/hqdefault.jpg`;
    const publishedAt = item?.contentDetails?.videoPublishedAt || snippet?.publishedAt || '';
    items.push({
      id: vidId,
      title,
      thumbnail: isAllowedImageUrl(thumbCandidate)
        ? thumbCandidate
        : `https://i.ytimg.com/vi/${vidId}/hqdefault.jpg`,
      views: 0,
      likes: null,
      comments: 0,
      publishedAt,
      publishedLabel: publishedAt ? parseRelativeAge(publishedAt) : 'Recently',
      isShort: /#shorts?|#youtubesh/i.test(title),
      duration: '',
    });
  }
  return items;
}

interface RawVideoItem {
  id: string;
  title: string;
  thumbnail: string;
  views: number;
  likes: number | null;
  comments: number;
  publishedAt: string;
  publishedLabel: string;
  isShort: boolean;
  duration: string;
}

function walkMetadataStrings(obj: unknown, collector: string[], depth = 0): void {
  if (!obj || depth > 8) return;
  if (typeof obj === 'string') {
    if (obj.length > 0 && obj.length < 120) collector.push(obj);
    return;
  }
  if (Array.isArray(obj)) {
    for (const item of obj) walkMetadataStrings(item, collector, depth + 1);
    return;
  }
  if (typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      if (k === 'content' || k === 'simpleText' || k === 'text') {
        if (typeof v === 'string' && v.length < 120) collector.push(v);
      } else if (typeof v === 'object') {
        walkMetadataStrings(v, collector, depth + 1);
      }
    }
  }
}

async function fetchYouTubeChannelData(rawUrl: string) {
  const canonical = buildCanonicalYouTubeUrl(rawUrl);
  if (!canonical) {
    throw new Error(
      'Please enter a valid YouTube channel link (e.g. youtube.com/@handle or youtube.com/channel/UC...)'
    );
  }

  let channelUrl = canonical.url;

  // If user pasted a video/shorts link, resolve its channel ID first
  if (canonical.kind === 'video') {
    const watchHtml = await safeFetchText(canonical.url);
    const channelIdMatch =
      watchHtml.match(/"channelId"\s*:\s*"(UC[a-zA-Z0-9_-]{22})"/) ||
      watchHtml.match(/itemprop="channelId"\s+content="(UC[a-zA-Z0-9_-]{22})"/);
    if (!channelIdMatch) {
      throw new Error('Could not resolve the channel from that video link.');
    }
    channelUrl = `https://www.youtube.com/channel/${channelIdMatch[1]}`;
  }

  const html = await safeFetchText(channelUrl);

  // Extract channelId
  const channelIdMatch =
    html.match(/"externalId"\s*:\s*"(UC[a-zA-Z0-9_-]{22})"/) ||
    html.match(/"browseId"\s*:\s*"(UC[a-zA-Z0-9_-]{22})"/) ||
    html.match(/<meta\s+itemprop="identifier"\s+content="(UC[a-zA-Z0-9_-]{22})"/);

  const channelId = channelIdMatch?.[1] || '';

  const ytData = extractBalancedJson(html, 'var ytInitialData =') as Record<string, any> | null;

  let name = '';
  let handle = '';
  let avatar = '';
  let description = '';
  let subscribers: number | null = null;
  let totalChannelViews: number | null = null;
  let totalVideos = 0;

  if (ytData) {
    const meta = ytData?.metadata?.channelMetadataRenderer;
    if (meta) {
      name = meta.title || '';
      description = meta.description || '';
      const thumbs = meta.avatar?.thumbnails;
      if (Array.isArray(thumbs) && thumbs.length > 0) {
        const candidateAvatar = thumbs[thumbs.length - 1]?.url || thumbs[0]?.url;
        if (typeof candidateAvatar === 'string' && isAllowedImageUrl(candidateAvatar)) {
          avatar = candidateAvatar;
        }
      }
      if (typeof meta.vanityChannelUrl === 'string') {
        const hMatch = meta.vanityChannelUrl.match(/@[a-zA-Z0-9._-]+/);
        if (hMatch) handle = hMatch[0];
      }
    }

    // Modern pageHeaderViewModel
    const headerVm = ytData?.header?.pageHeaderRenderer?.content?.pageHeaderViewModel;
    if (headerVm) {
      if (!name) {
        name = headerVm?.title?.dynamicTextViewModel?.text?.content || '';
      }
      const sources =
        headerVm?.image?.decoratedAvatarViewModel?.avatar?.avatarViewModel?.image?.sources;
      if (!avatar && Array.isArray(sources) && sources.length > 0) {
        const best = sources[sources.length - 1]?.url;
        if (typeof best === 'string' && isAllowedImageUrl(best)) avatar = best;
      }

      const metaRows = headerVm?.metadata?.contentMetadataViewModel?.metadataRows;
      if (Array.isArray(metaRows)) {
        for (const row of metaRows) {
          const parts = Array.isArray(row?.metadataParts) ? row.metadataParts : [];
          for (const part of parts) {
            if (!part || typeof part !== 'object') continue;
            const parsed = parseCompactHeaderMetadataPart(part as Record<string, any>);
            if (!handle && parsed.handle) handle = parsed.handle;
            if (subscribers === null && parsed.subscribers !== null) subscribers = parsed.subscribers;
            if (!totalVideos && parsed.videos !== null && parsed.videos > 0) totalVideos = parsed.videos;
          }
        }
      }

      const metaStrings: string[] = [];
      walkMetadataStrings(headerVm?.metadata?.contentMetadataViewModel, metaStrings);
      for (const s of metaStrings) {
        const trimmedS = normalizeYouTubeText(s);
        if (!handle && /^@[a-zA-Z0-9._-]+$/.test(trimmedS)) handle = trimmedS;
        if (subscribers === null) {
          const parsedSubscribers = parseSubscriberCountText(trimmedS);
          if (parsedSubscribers !== null) subscribers = parsedSubscribers;
        }
        if (!totalVideos) {
          const parsedVideos = parseVideoCountText(trimmedS);
          if (parsedVideos !== null && parsedVideos > 0) totalVideos = parsedVideos;
        }
      }
    }

    // Legacy c4TabbedHeaderRenderer
    const c4 = ytData?.header?.c4TabbedHeaderRenderer;
    if (c4) {
      if (!name && c4.title) name = c4.title;
      if (!handle && c4.channelHandleText?.runs?.[0]?.text) {
        handle = c4.channelHandleText.runs[0].text;
      }
      if (subscribers === null && c4.subscriberCountText?.simpleText) {
        subscribers = parseSubscriberCountText(c4.subscriberCountText.simpleText);
      }
      if (!totalVideos && c4.videosCountText?.runs?.[0]?.text) {
        totalVideos = parseAbbreviatedNumber(c4.videosCountText.runs[0].text);
      }
    }
  }

  // Fallback meta tag extraction
  if (!name) {
    const ogTitle = html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i);
    if (ogTitle) name = decodeXmlEntities(ogTitle[1]);
  }
  if (!avatar) {
    const ogImg = html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i);
    if (ogImg && isAllowedImageUrl(ogImg[1])) avatar = ogImg[1];
  }
  // Check header subtree first so we never grab a featured/related channel's subscriber count.
  if (subscribers === null && ytData?.header) {
    const headerStrings: string[] = [];
    collectAllStrings(ytData.header, headerStrings);
    for (const value of headerStrings) {
      const parsedSubscribers = parseSubscriberCountText(value);
      if (parsedSubscribers !== null) {
        subscribers = parsedSubscribers;
        break;
      }
    }
  }
  if (subscribers === null && ytData?.microformat) {
    const microStrings: string[] = [];
    collectAllStrings(ytData.microformat, microStrings);
    for (const value of microStrings) {
      const parsedSubscribers = parseSubscriberCountText(value);
      if (parsedSubscribers !== null) {
        subscribers = parsedSubscribers;
        break;
      }
    }
  }
  if (subscribers === null) {
    const subFallback = html.match(
      /([\d.,]+\s*(?:thousand|million|billion|lakh|crore|cr|k|m|b)?\s+subscribers?)/i
    );
    if (subFallback) subscribers = parseSubscriberCountText(subFallback[1]);
  }
  if (!totalVideos) {
    const vidFallback = html.match(
      /"([\d.,]+\s*(?:thousand|million|billion|lakh|crore|cr|k|m|b)?)\s+videos?"/i
    );
    if (vidFallback) totalVideos = parseAbbreviatedNumber(vidFallback[1]);
  }

  if (!name && !channelId) {
    throw new Error('Channel not found. Please check the YouTube link and try again.');
  }

  if (!handle && name) {
    handle = '@' + name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20);
  }

  // Prefer official YouTube Data API statistics when a server-side key is configured.
  if (channelId && process.env.YOUTUBE_API_KEY) {
    const officialStats = await fetchOfficialChannelStats(channelId);
    if (officialStats.subscribers !== null) subscribers = officialStats.subscribers;
    if (officialStats.views !== null) totalChannelViews = officialStats.views;
  }
  if (totalChannelViews === null) {
    const channelViewsMatch = html.match(/"viewCount"\s*:\s*"([0-9]+)"/);
    if (channelViewsMatch) totalChannelViews = Number(channelViewsMatch[1]);
  }

  // Fetch recent videos via YouTube RSS Feed (channel_id first, then uploads playlist UU...).
  const videos: RawVideoItem[] = [];
  const seenVideoIds = new Set<string>();
  const parseRssXml = (rssXml: string) => {
    const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
    let match: RegExpExecArray | null;
    while ((match = entryRegex.exec(rssXml)) !== null && videos.length < MAX_IMPORTED_VIDEOS) {
      const entry = match[1];
      const vidId = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1] || '';
      if (!/^[A-Za-z0-9_-]{11}$/.test(vidId) || seenVideoIds.has(vidId)) continue;
      seenVideoIds.add(vidId);
      const title = decodeXmlEntities(entry.match(/<title>([^<]+)<\/title>/)?.[1] || 'Untitled');
      const publishedAt = entry.match(/<published>([^<]+)<\/published>/)?.[1] || '';
      const viewsStr = entry.match(/<media:statistics[^>]+views="(\d+)"/)?.[1] || '0';
      const thumbUrl =
        entry.match(/<media:thumbnail[^>]+url="([^"]+)"/)?.[1] ||
        `https://i.ytimg.com/vi/${vidId}/hqdefault.jpg`;

      videos.push({
        id: vidId,
        title,
        thumbnail: isAllowedImageUrl(thumbUrl)
          ? thumbUrl
          : `https://i.ytimg.com/vi/${vidId}/hqdefault.jpg`,
        views: parseInt(viewsStr, 10) || 0,
        likes: null,
        comments: 0,
        publishedAt,
        publishedLabel: parseRelativeAge(publishedAt),
        isShort: /#shorts?|#youtubesh/i.test(title),
        duration: '',
      });
    }
  };

  if (channelId) {
    const rssUrls = [
      `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`,
      ...(channelId.startsWith('UC')
        ? [`https://www.youtube.com/feeds/videos.xml?playlist_id=UU${channelId.slice(2)}`]
        : []),
    ];
    for (const rssUrl of rssUrls) {
      if (videos.length >= MAX_IMPORTED_VIDEOS) break;
      try {
        const rssXml = await safeFetchText(rssUrl, 7000);
        parseRssXml(rssXml);
        if (videos.length > 0) break;
      } catch {
        // Try next RSS/API/tab source.
      }
    }
  }

  // Top up beyond YouTube RSS's 15-item limit (or recover when RSS is empty)
  // via the official Data API uploads playlist.
  if (videos.length < MAX_IMPORTED_VIDEOS && channelId && process.env.YOUTUBE_API_KEY) {
    const officialUploads = await fetchOfficialChannelUploads(channelId, MAX_IMPORTED_VIDEOS);
    for (const item of officialUploads) {
      if (videos.length >= MAX_IMPORTED_VIDEOS) break;
      if (seenVideoIds.has(item.id)) continue;
      seenVideoIds.add(item.id);
      videos.push(item);
    }
  }

  // Fallback 2: Parse video & Shorts renderers strictly from this channel's own page tabs.
  const extractChannelTabVideos = (tabRoot: Record<string, any> | null, defaultIsShort = false) => {
    if (!tabRoot || !channelId) return;
    const pageExternalId = tabRoot?.metadata?.channelMetadataRenderer?.externalId;
    if (typeof pageExternalId === 'string' && pageExternalId !== channelId) return;
    const tabsRoot = tabRoot?.contents?.twoColumnBrowseResultsRenderer?.tabs || tabRoot;

    const collect = (value: unknown, depth = 0): void => {
      if (value == null || depth > 28 || videos.length >= MAX_IMPORTED_VIDEOS) return;
      if (Array.isArray(value)) {
        for (const item of value) collect(item, depth + 1);
        return;
      }
      if (typeof value !== 'object') return;
      const record = value as Record<string, any>;

      // Modern YouTube Shorts shelf/grid renderer (shortsLockupViewModel)
      const shortsVm = record.shortsLockupViewModel;
      if (shortsVm && typeof shortsVm === 'object') {
        const entityMatch =
          typeof shortsVm.entityId === 'string'
            ? shortsVm.entityId.match(/([A-Za-z0-9_-]{11})$/)
            : null;
        const vidId =
          shortsVm.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId ||
          entityMatch?.[1] ||
          '';
        if (/^[A-Za-z0-9_-]{11}$/.test(vidId) && !seenVideoIds.has(vidId)) {
          seenVideoIds.add(vidId);
          const title =
            shortsVm.overlayMetadata?.primaryText?.content ||
            shortsVm.accessibilityText ||
            'Untitled Short';
          const viewsText = shortsVm.overlayMetadata?.secondaryText?.content || '0';
          const thumbSources =
            shortsVm.thumbnail?.sources || shortsVm.thumbnailViewModel?.image?.sources || [];
          const thumbCandidate = Array.isArray(thumbSources)
            ? thumbSources[thumbSources.length - 1]?.url || ''
            : '';
          videos.push({
            id: vidId,
            title: decodeXmlEntities(String(title)),
            thumbnail: isAllowedImageUrl(thumbCandidate)
              ? thumbCandidate
              : `https://i.ytimg.com/vi/${vidId}/hqdefault.jpg`,
            views: parseAbbreviatedNumber(String(viewsText)),
            likes: null,
            comments: 0,
            publishedAt: '',
            publishedLabel: 'Recently',
            isShort: true,
            duration: '',
          });
        }
      }

      // Modern video lockup renderer (lockupViewModel)
      const lockupVm = record.lockupViewModel;
      if (lockupVm && typeof lockupVm === 'object' && lockupVm.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO') {
        const vidId = typeof lockupVm.contentId === 'string' ? lockupVm.contentId : '';
        if (/^[A-Za-z0-9_-]{11}$/.test(vidId) && !seenVideoIds.has(vidId)) {
          seenVideoIds.add(vidId);
          const title =
            lockupVm.metadata?.lockupMetadataViewModel?.title?.content || 'Untitled Video';
          const thumbSources =
            lockupVm.contentImage?.thumbnailViewModel?.image?.sources || [];
          const thumbCandidate = Array.isArray(thumbSources)
            ? thumbSources[thumbSources.length - 1]?.url || ''
            : '';
          const metaRows =
            lockupVm.metadata?.lockupMetadataViewModel?.metadata?.contentMetadataViewModel?.metadataRows || [];
          const metaStrings: string[] = [];
          walkMetadataStrings(metaRows, metaStrings);
          const viewsRaw = metaStrings.find((s) => /\bviews?\b/i.test(s)) || '0';
          const ageRaw = metaStrings.find((s) => /\bago\b/i.test(s)) || 'Recently';
          videos.push({
            id: vidId,
            title: decodeXmlEntities(String(title)),
            thumbnail: isAllowedImageUrl(thumbCandidate)
              ? thumbCandidate
              : `https://i.ytimg.com/vi/${vidId}/hqdefault.jpg`,
            views: parseAbbreviatedNumber(viewsRaw),
            likes: null,
            comments: 0,
            publishedAt: '',
            publishedLabel: ageRaw,
            isShort: defaultIsShort,
            duration: '',
          });
        }
      }

      // Classic video renderers on channel tabs (videoRenderer / gridVideoRenderer / reelItemRenderer / compactVideoRenderer)
      const renderer =
        record.videoRenderer ||
        record.gridVideoRenderer ||
        record.reelItemRenderer ||
        record.compactVideoRenderer;
      if (renderer && typeof renderer === 'object') {
        const rendererChannelId =
          typeof renderer.channelId === 'string' ? renderer.channelId : '';
        const explicitOwnerBrowseId =
          renderer.ownerText?.runs?.[0]?.navigationEndpoint?.browseEndpoint?.browseId ||
          renderer.shortBylineText?.runs?.[0]?.navigationEndpoint?.browseEndpoint?.browseId ||
          '';
        const mismatchedOwner =
          (rendererChannelId && rendererChannelId !== channelId) ||
          (explicitOwnerBrowseId && explicitOwnerBrowseId !== channelId);
        const videoId = typeof renderer.videoId === 'string' ? renderer.videoId : '';
        if (!mismatchedOwner && /^[A-Za-z0-9_-]{11}$/.test(videoId) && !seenVideoIds.has(videoId)) {
          seenVideoIds.add(videoId);
          const title =
            renderer.title?.runs?.map((run: any) => run.text || '').join('') ||
            renderer.title?.simpleText ||
            renderer.headline?.simpleText ||
            'Untitled Video';
          const thumbnailItems = renderer.thumbnail?.thumbnails || renderer.thumbnail?.sources || [];
          const thumbnailCandidate = Array.isArray(thumbnailItems)
            ? thumbnailItems[thumbnailItems.length - 1]?.url || ''
            : '';
          const thumbUrl = isAllowedImageUrl(thumbnailCandidate)
            ? thumbnailCandidate
            : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
          const publishedAt =
            renderer.publishedTimeText?.simpleText ||
            renderer.publishedTimeText?.runs?.map((run: any) => run.text || '').join('') ||
            '';
          const viewsText =
            renderer.viewCountText?.simpleText ||
            renderer.viewCountText?.runs?.map((run: any) => run.text || '').join('') ||
            renderer.shortViewCountText?.simpleText ||
            '0';
          const urlHint = renderer.navigationEndpoint?.commandMetadata?.webCommandMetadata?.url || '';
          videos.push({
            id: videoId,
            title: decodeXmlEntities(String(title)),
            thumbnail: thumbUrl,
            views: parseAbbreviatedNumber(String(viewsText)),
            likes: null,
            comments: 0,
            publishedAt: '',
            publishedLabel: String(publishedAt || 'Recently'),
            isShort:
              defaultIsShort ||
              Boolean(record.reelItemRenderer) ||
              (typeof urlHint === 'string' && urlHint.includes('/shorts/')),
            duration: '',
          });
        }
      }

      for (const child of Object.values(record)) collect(child, depth + 1);
    };
    collect(tabsRoot);
  };

  if (videos.length < MAX_IMPORTED_VIDEOS && channelId && ytData) {
    extractChannelTabVideos(ytData, false);
  }
  if (videos.length < MAX_IMPORTED_VIDEOS && channelId) {
    const tabPages: { url: string; isShort: boolean }[] = [
      { url: `https://www.youtube.com/channel/${channelId}/videos`, isShort: false },
      { url: `https://www.youtube.com/channel/${channelId}/shorts`, isShort: true },
    ];
    for (const tabPage of tabPages) {
      if (videos.length >= MAX_IMPORTED_VIDEOS) break;
      try {
        const tabHtml = await safeFetchText(tabPage.url, 8000);
        const tabJson = extractBalancedJson(tabHtml, 'var ytInitialData =') as Record<string, any> | null;
        extractChannelTabVideos(tabJson, tabPage.isShort);
      } catch {
        // Continue to next tab fallback.
      }
    }
  }

  // Use official YouTube Data API statistics when configured; retain HTML parsing as fallback.
  if (videos.length > 0 && process.env.YOUTUBE_API_KEY) {
    const officialStats = await fetchOfficialVideoStats(videos.map((video) => video.id));
    for (const video of videos) {
      const stats = officialStats.get(video.id);
      if (stats) {
        video.likes = stats.likes;
        video.comments = stats.comments;
        if (stats.views > 0) video.views = stats.views;
        if (stats.duration) {
          video.duration = stats.duration;
          const parts = stats.duration.split(':').map((n) => parseInt(n, 10) || 0);
          const totalSecs =
            parts.length === 3
              ? parts[0] * 3600 + parts[1] * 60 + parts[2]
              : parts[0] * 60 + (parts[1] || 0);
          if (totalSecs > 0) {
            video.isShort = totalSecs <= 62;
          }
        }
      }
    }
  }

  // Enrich only videos that still lack official likes, using the existing HTML fallback.

  if (videos.length > 0) {
    const missingLikeVideos = videos.filter((video) => video.likes === null || !video.duration);
    const batchSize = 8;
    for (let i = 0; i < missingLikeVideos.length; i += batchSize) {
      const batch = missingLikeVideos.slice(i, i + batchSize);
      const enriched = await Promise.allSettled(
        batch.map((v) => fetchVideoEngagement(v.id))
      );
      enriched.forEach((result, idx) => {
        if (result.status === 'fulfilled') {
          const stats = result.value;
          const video = batch[idx];
          video.likes = stats.likes;
          video.comments = stats.comments;
          if (typeof stats.views === 'number' && stats.views > video.views) video.views = stats.views;
          if (stats.isShort !== undefined) video.isShort = stats.isShort;
          if (stats.duration) video.duration = stats.duration;
        }
      });
    }
  }

  // Fill unavailable likes using the channel's average likes-per-view rate.
  // Prefer real counts from this channel; use a conservative 3% baseline only
  // when YouTube hides likes for every fetched video.
  const videosWithRealLikes = videos.filter(
    (video) =>
      video.likes !== null &&
      Number.isFinite(video.likes) &&
      video.likes >= 0 &&
      video.views > 0
  );
  const averageLikesPerView =
    videosWithRealLikes.length > 0
      ? videosWithRealLikes.reduce(
          (sum, video) => sum + (video.likes as number) / video.views,
          0
        ) / videosWithRealLikes.length
      : 0.03;

  for (const video of videos) {
    if (video.likes === null) {
      video.likes = Math.max(0, Math.round(video.views * averageLikesPerView));
    }
  }

  const totalRecentViews = videos.reduce((sum, v) => sum + v.views, 0);
  const totalRecentLikes = videos.reduce((sum, v) => sum + (v.likes ?? 0), 0);
  const totalRecentComments = videos.reduce((sum, v) => sum + v.comments, 0);
  const effectiveChannelViews = totalChannelViews ?? totalRecentViews;
  const recentWatchSeconds = videos.reduce((sum, video) => {
    const parts = (video.duration || '').split(':').map((part) => Number(part) || 0);
    const durationSeconds = parts.length === 3
      ? parts[0] * 3600 + parts[1] * 60 + parts[2]
      : parts.length === 2 ? parts[0] * 60 + parts[1] : 0;
    // Use a capped 30.6-second average view, limited to 30% of shorter videos.
    const averageViewSeconds = durationSeconds > 0
      ? Math.min(30.6, durationSeconds * 0.3)
      : video.isShort ? 15 : 30.6;
    return sum + Math.max(0, Number(video.views) || 0) * averageViewSeconds;
  }, 0);
  const avgSecondsPerView =
    totalRecentViews > 0 && recentWatchSeconds > 0
      ? recentWatchSeconds / totalRecentViews
      : 18;
  const totalWatchSeconds =
    effectiveChannelViews > 0
      ? Math.max(recentWatchSeconds, effectiveChannelViews * avgSecondsPerView)
      : recentWatchSeconds;
  const calculatedWatchHours = totalWatchSeconds > 0
    ? Math.max(0.1, Math.round((totalWatchSeconds / 3600) * 10) / 10)
    : 0;

  return {
    channelId,
    name: name || 'YouTube Channel',
    handle,
    avatar,
    description,
    subscribers,
    totalVideos: totalVideos || videos.length,
    totalRecentViews,
    totalChannelViews: totalChannelViews ?? totalRecentViews,
    totalRecentLikes,
    totalRecentComments,
    estimatedWatchHours: calculatedWatchHours,
    videos,
    fetchedAt: new Date().toISOString(),
  };
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  app.set('trust proxy', 1);

  // Allow the Android Capacitor WebView and browser frontend to call this public API.
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  app.use(express.json({ limit: '1mb' }));

  // License routes are registered before the SPA fallback so API requests never return index.html.
  registerLicenseRoutes(app);

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Safe diagnostic endpoint: never returns or logs the API key.
  app.get('/api/youtube/diagnostics', requireActiveLicense, async (req, res) => {
    try {
      const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
      if (!rawUrl.trim()) {
        res.status(400).json({ error: 'Add a YouTube channel URL in the url query parameter.' });
        return;
      }

      const keyConfigured = Boolean(process.env.YOUTUBE_API_KEY);
      const channelData = await fetchYouTubeChannelData(rawUrl);
      const channelApiData = keyConfigured && channelData.channelId
        ? await fetchYouTubeApiJson('channels', {
            part: 'statistics',
            id: channelData.channelId,
          })
        : null;
      const sampleVideoIds = channelData.videos.slice(0, 3).map((video: RawVideoItem) => video.id);
      const videoApiData = keyConfigured && sampleVideoIds.length > 0
        ? await fetchYouTubeApiJson('videos', {
            part: 'statistics',
            id: sampleVideoIds.join(','),
          })
        : null;
      const channelItem = channelApiData?.items?.[0];
      const videoItems = Array.isArray(videoApiData?.items) ? videoApiData.items : [];

      res.json({
        apiKeyConfigured: keyConfigured,
        channelIdFound: Boolean(channelData.channelId),
        channelApiStatus: !keyConfigured ? 'missing_key' : channelApiData ? 'success' : 'failed',
        officialSubscriberCount: channelItem?.statistics?.subscriberCount ?? null,
        fallbackOrFinalSubscriberCount: channelData.subscribers,
        sampleVideoCount: sampleVideoIds.length,
        videoApiStatus: !keyConfigured ? 'missing_key' : videoApiData ? 'success' : 'failed',
        returnedVideoCount: videoItems.length,
        sampleVideoLikes: videoItems.map((item: any) => ({
          videoId: item.id,
          likeCount: item.statistics?.likeCount ?? null,
        })),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Diagnostic failed.';
      res.status(400).json({ error: message });
    }
  });

  // Fetch public YouTube channel analytics by URL or @handle
  app.post('/api/youtube/fetch', requireActiveLicense, async (req, res) => {
    try {
      const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
      if (!rawUrl.trim()) {
        res.status(400).json({ error: 'Please paste a YouTube channel link or @handle.' });
        return;
      }
      const data = await fetchYouTubeChannelData(rawUrl);
      res.json(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to fetch channel data right now.';
      res.status(400).json({ error: message });
    }
  });

  // Backfill missing video/Short durations for already-imported channels
  app.post('/api/youtube/durations', requireActiveLicense, async (req, res) => {
    try {
      const rawIds: unknown[] = Array.isArray(req.body?.videoIds)
        ? req.body.videoIds
        : [];
      const videoIds: string[] = Array.from(
        new Set<string>(
          rawIds
            .filter((id): id is string => typeof id === 'string')
            .map((id) => id.trim())
            .filter((id) => /^[A-Za-z0-9_-]{11}$/.test(id))
        )
      ).slice(0, 20);

      if (videoIds.length === 0) {
        res.json({ durations: {} });
        return;
      }

      const durations: Record<string, string> = {};

      if (process.env.YOUTUBE_API_KEY) {
        const official = await fetchOfficialVideoStats(videoIds);
        for (const id of videoIds) {
          const d = official.get(id)?.duration;
          if (d) durations[id] = d;
        }
      }

      const missing = videoIds.filter((id) => !durations[id]);
      if (missing.length > 0) {
        const results = await Promise.allSettled(
          missing.map((id) => fetchVideoEngagement(id))
        );
        results.forEach((result, i) => {
          if (result.status === 'fulfilled' && result.value.duration) {
            durations[missing[i]] = result.value.duration;
          }
        });
      }

      res.json({ durations });
    } catch {
      res.status(500).json({ durations: {} });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');

    // Serve the Admin route with its own PWA manifest so Chrome installs it
    // as a separate app and launches directly into /admin.
    app.get('/admin', (req, res, next) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexHtml)) {
        res.status(404).send('Build not found');
        return;
      }
      try {
        const html = fs.readFileSync(indexHtml, 'utf8');
        const adminHtml = html.replace(
          /href=["'][^"']*manifest\.webmanifest(?:\?[^"']*)?["']/i,
          'href="/admin.webmanifest"'
        );
        res.setHeader('Cache-Control', 'no-store');
        res.type('html').send(adminHtml);
      } catch (error) {
        next(error);
      }
    });

    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
