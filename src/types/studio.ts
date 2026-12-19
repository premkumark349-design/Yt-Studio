export type ChannelMode = 'non-monetized' | 'monetized';
export type StudioTab = 'dashboard' | 'content' | 'analytics' | 'community' | 'earn';
export type AnalyticsSubTab = 'overview' | 'content' | 'audience' | 'revenue' | 'trends';
export type NumberSystem = 'indian' | 'international';
export type LayoutDensity = 'compact' | 'comfortable';
export type DashboardSectionId = 'channelAnalytics' | 'latestContent' | 'comments';
export type AnalyticsWidgetId = 'kpiCarousel' | 'recapBanner' | 'topContent' | 'realtime';
export type CurrencyCode = 'USD' | 'INR' | 'EUR';

export interface VideoItem {
  id: string;
  title: string;
  thumbnail: string;
  thumbnailPalette?: string;
  publishedLabel: string;
  publishedDate: string;
  views: number;
  likes: number;
  likesUnavailable?: boolean;
  comments: number;
  ranking: number;
  rankingOutOf: number;
  avgPercentageViewed: string;
  visibility: 'Public' | 'Unlisted' | 'Private';
  notices: string;
  isShort: boolean;
  duration: string;
  realtimeViews48h: number;
  typicalRangeMin: number;
  typicalRangeMax: number;
  subsGained: number;
  overviewHeadline?: string;
  viewsDeltaLabel?: string;
  overviewAgeLabel?: string;
  avgViewDuration?: string;
  retentionCurve?: number[];
  realtime48hBars?: number[];
  realtimeTrafficSources?: { label: string; views: number }[];
  viewsGrowthPattern?: 'viral-spike' | 'steady' | 'late-surge';
  estimatedRevenue?: number;
  videoRpm?: number;
  videoCpm?: number;
  description?: string;
  audience?: 'not-made-for-kids' | 'made-for-kids';
  location?: string;
  relatedVideoId?: string;
  playlists?: string[];
  paidPromotion?: boolean;
  collaborator?: string;
  commentsMode?: 'On' | 'Hold' | 'Off';
  showLikes?: boolean;
  shortsRemixing?:
    | 'Allow video and audio remixing'
    | 'Allow only audio remixing'
    | "Don't allow remixing";
  aiUse?: boolean;
  category?: string;
  tags?: string;
  licensing?: 'Standard YouTube License' | 'Creative Commons - Attribution';
  embedding?: boolean;
}

export interface CommentItem {
  id: string;
  author: string;
  avatarColor: string;
  avatarInitial: string;
  timeAgo: string;
  text: string;
  videoTitle: string;
  videoThumbnail: string;
  videoPalette?: string;
  likes: number;
  hearted: boolean;
  liked: boolean;
  replies: { id: string; author: string; text: string; timeAgo: string }[];
}

export interface NotificationItem {
  id: string;
  category: 'Achievements' | 'Comments' | 'News';
  title: string;
  subtitle?: string;
  timeAgo: string;
  avatarColor: string;
  avatarText: string;
  videoPalette?: string;
  videoThumbnail?: string;
}

export interface BreakdownItem {
  label: string;
  percent: number;
  sublabel?: string;
}

export interface EarningsData {
  currency: CurrencyCode;
  estimatedRevenue28d: number;
  rpm: number;
  playbackCpm: number;
  balanceAmount: number;
  paymentThreshold: number;
  nextPayoutDate: string;
  paymentStatusLabel?: string;
  paymentSentAmount?: number;
  currentMonthLabel?: string;
  currentMonthEarnings?: number;
  revenueSeries: number[];
  monthlyHistory: { month: string; amount: number }[];
  sources: { label: string; amount: number; percent: number }[];
  activeWays: {
    watchPageAds: boolean;
    shortsFeedAds: boolean;
    memberships: boolean;
    supers: boolean;
    shopping: boolean;
  };
}

export interface EligibilityData {
  dataAsOf: string;
  videosUploadedLast90Days?: number;
  milestone1SubsGoal: number;
  milestone2SubsGoal: number;
  watchHoursQualified: number;
  watchHoursGoal: number;
  shortsViewsQualified: number;
  shortsViewsGoal: number;
}

export interface AnalyticsData {
  dateRangeLabel: string;
  chartStartLabel: string;
  chartEndLabel: string;
  views28d: number;
  watchTimeHours28d: number;
  subscribers28d: number;
  engagedViews28d: number;
  likes28d: number;
  monthlyAudience: number;
  realtimeViews48h: number;
  viewsSeries: number[];
  watchTimeSeries: number[];
  subscribersSeries: number[];
  engagedViewsSeries: number[];
  likesSeries: number[];
  monthlyAudienceSeries: number[];
  realtime48hBars: number[];
  stayedToWatchPct: number;
  swipedAwayPct: number;
  trafficSources: BreakdownItem[];
  audienceBehaviour: {
    newViewers: number;
    casualViewers: number;
    regularViewers: number;
  };
  deviceTypes: BreakdownItem[];
  ageGroups: BreakdownItem[];
  genderGroups: BreakdownItem[];
  topGeographies?: BreakdownItem[];
  watchTimeFromSubs: {
    notSubscribed: number;
    subscribed: number;
  };
  /** 7 columns (S..S) x 4 time bands (23:59, 5:59, 11:59, 17:59) -> intensity 0..4 */
  viewerHeatmap: number[][];
}

export interface ChannelProfile {
  id: string;
  youtubeChannelId?: string;
  name: string;
  handle: string;
  avatar: string;
  avatarAccent: string;
  subscribers: number;
  subscribersUnavailable?: boolean;
  totalVideos: number;
  mode: ChannelMode;
  /** Set only when the user explicitly switches this channel to Monetized. */
  monetizationWelcomePending?: boolean;
  monetizationApplicationStage?: 'application' | 'review' | 'approved';
  analytics: AnalyticsData;
  earnings: EarningsData;
  eligibility: EligibilityData;
  videos: VideoItem[];
  comments: CommentItem[];
  notifications: NotificationItem[];
  fetchedFromUrl?: string;
}

export interface LayoutConfig {
  density: LayoutDensity;
  numberSystem: NumberSystem;
  accentColor: '#3ea6ff' | '#2ba640' | '#a78bfa' | '#f59e0b' | '#ef4444';
  purpleAccent: '#a78bfa' | '#c084fc' | '#3ea6ff' | '#34d399';
  mobileFrameOnDesktop: boolean;
  dashboardOrder: DashboardSectionId[];
  visibleDashboardSections: Record<DashboardSectionId, boolean>;
  analyticsOrder: AnalyticsWidgetId[];
  visibleAnalyticsWidgets: Record<AnalyticsWidgetId, boolean>;
  showDashboardRevenueCard: boolean;
  showDashboardSubsCard: boolean;
  showAudienceHeatmap: boolean;
  showDemographics: boolean;
  chartStyle: 'line' | 'area';
  chartGridLines: boolean;
}
