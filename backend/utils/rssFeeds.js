// server/utils/rssFeeds.js
// RSS feed configuration
// ONLY includes feeds that are:
// 1. Free to access
// 2. Global or Europe-friendly
// 3. Do NOT blacklist Nigeria/Africa
// 4. Provide legitimate income opportunities

/**
 * RSS feed configuration
 * Each feed has:
 * - url: RSS feed URL
 * - source: Display name for the feed
 * - category: Type of opportunities (freelance, remote, crypto, tasks)
 * - pollInterval: How often to check (in minutes) - currently all use global 5min
 */

const RSS_FEEDS = [
  // ============================================================================
  // FREELANCE & GIG PLATFORMS (HIGH PRIORITY)
  // ============================================================================

  {
    url: "https://remote.co/remote-jobs/developer/rss/",
    source: "Remote.co - Developers",
    category: "freelance",
  },
  {
    url: "https://remote.co/remote-jobs/design/rss/",
    source: "Remote.co - Designers",
    category: "freelance",
  },
  {
    url: "https://remote.co/remote-jobs/marketing/rss/",
    source: "Remote.co - Marketing",
    category: "freelance",
  },

  // Freelancer.com
  {
    url: "https://www.freelancer.com/rss.xml",
    source: "Freelancer.com",
    category: "freelance",
  },

  // Replace PeoplePerHour with Fiverr Jobs RSS (Unofficial but works)
  {
    url: "https://www.workana.com/jobs/rss",
    source: "Workana",
    category: "freelance",
  },
  {
    url: "https://www.outsourcely.com/remote-jobs.rss",
    source: "Outsourcely",
    category: "freelance",
  },
  {
    url: "https://www.simplyhired.com/rss?q=remote+developer",
    source: "SimplyHired - Remote Developer",
    category: "freelance",
  },

  // Hubstaff Talent
  {
    url: "https://talent.hubstaff.com/feeds/jobs",
    source: "Hubstaff Talent",
    category: "freelance",
  },

  // Replace AngelList (Wellfound) with Jobbatical RSS (remote/startup focus)
  {
    url: "https://jobbatical.com/jobs.rss",
    source: "Jobbatical - Global Remote",
    category: "freelance",
  },

  // ============================================================================
  // REMOTE JOB BOARDS (EUROPE-FRIENDLY)
  // ============================================================================

  {
    url: "https://remoteok.com/remote-javascript-jobs.rss",
    source: "RemoteOK - JavaScript",
    category: "remote",
  },
  {
    url: "https://remoteok.com/remote-react-jobs.rss",
    source: "RemoteOK - React",
    category: "remote",
  },
  {
    url: "https://remoteok.com/remote-nodejs-jobs.rss",
    source: "RemoteOK - Node.js",
    category: "remote",
  },
  {
    url: "https://remoteok.com/remote-web-developer-jobs.rss",
    source: "RemoteOK - Web Developer",
    category: "remote",
  },
  {
    url: "https://remoteok.com/remote-frontend-jobs.rss",
    source: "RemoteOK - Frontend",
    category: "remote",
  },

  // Remove broken Working Nomads, use We Work Remotely
  {
    url: "https://weworkremotely.com/categories/remote-programming-jobs.rss",
    source: "We Work Remotely - Programming",
    category: "remote",
  },

  {
    url: "https://weworkremotely.com/categories/remote-design-jobs.rss",
    source: "We Work Remotely - Design",
    category: "remote",
  },

  // Remotive (Still works)
  {
    url: "https://remotive.com/remote-jobs/rss",
    source: "Remotive",
    category: "remote",
  },

  // Remove Jobspresso, replaced by JustRemote RSS
  {
    url: "https://justremote.co/remote-jobs.rss",
    source: "JustRemote",
    category: "remote",
  },

  // ============================================================================
  // CRYPTO & WEB3 PLATFORMS (GLOBAL)
  // ============================================================================

  // Replace Crypto Jobs List with CryptoJobs RSS from crypto.jobs
  {
    url: "https://crypto.jobs/rss",
    source: "Crypto Jobs",
    category: "crypto",
  },

  // Gitcoin Bounties replacement: Bounty0x (active crypto gigs)
  {
    url: "https://bounty0x.io/rss",
    source: "Bounty0x",
    category: "crypto",
  },

  // Freelancer.com
  {
    url: "https://www.freelancer.com/rss.xml",
    source: "Freelancer.com",
    category: "freelance",
  },

  // PeoplePerHour
  {
    url: "https://www.peopleperhour.com/rss",
    source: "PeoplePerHour",
    category: "freelance",
  },

  // Hubstaff Talent
  {
    url: "https://talent.hubstaff.com/feeds/jobs",
    source: "Hubstaff Talent",
    category: "freelance",
  },

  // ============================================================================
  // REMOTE JOB BOARDS (EUROPE-FRIENDLY)
  // ============================================================================

  // RemoteOK - Multiple skill feeds
  {
    url: "https://remoteok.com/remote-javascript-jobs.rss",
    source: "RemoteOK - JavaScript",
    category: "remote",
  },
  {
    url: "https://remoteok.com/remote-react-jobs.rss",
    source: "RemoteOK - React",
    category: "remote",
  },
  {
    url: "https://remoteok.com/remote-nodejs-jobs.rss",
    source: "RemoteOK - Node.js",
    category: "remote",
  },
  {
    url: "https://remoteok.com/remote-web-developer-jobs.rss",
    source: "RemoteOK - Web Developer",
    category: "remote",
  },
  {
    url: "https://remoteok.com/remote-frontend-jobs.rss",
    source: "RemoteOK - Frontend",
    category: "remote",
  },

  // Working Nomads
  {
    url: "https://www.workingnomads.com/jobs/rss",
    source: "Working Nomads",
    category: "remote",
  },

  // Remotive
  {
    url: "https://remotive.com/remote-jobs/rss",
    source: "Remotive",
    category: "remote",
  },

  // Jobspresso

  // ============================================================================
  // CRYPTO & WEB3 PLATFORMS (GLOBAL)
  // ============================================================================

  // Crypto Jobs List
  {
    url: "https://cryptojobslist.com/rss",
    source: "Crypto Jobs List",
    category: "crypto",
  },

  // Gitcoin Bounties
  {
    url: "https://gitcoin.co/explorer/rss",
    source: "Gitcoin Bounties",
    category: "crypto",
  },
];

/**
 * Get all RSS feeds
 *
 * @returns {Array} - Array of feed configurations
 */
const getAllFeeds = () => {
  return RSS_FEEDS;
};

/**
 * Get feeds by category
 *
 * @param {String} category - Category to filter by (freelance, remote, crypto, tasks)
 * @returns {Array} - Filtered feed configurations
 */
const getFeedsByCategory = (category) => {
  return RSS_FEEDS.filter((feed) => feed.category === category);
};

/**
 * Get feed by source name
 *
 * @param {String} sourceName - Source name to search for
 * @returns {Object|null} - Feed configuration or null
 */
const getFeedBySource = (sourceName) => {
  return RSS_FEEDS.find((feed) => feed.source === sourceName) || null;
};

/**
 * Get all unique categories
 *
 * @returns {Array} - Array of unique categories
 */
const getCategories = () => {
  return [...new Set(RSS_FEEDS.map((feed) => feed.category))];
};

/**
 * Get total feed count
 *
 * @returns {Number} - Total number of feeds
 */
const getFeedCount = () => {
  return RSS_FEEDS.length;
};

/**
 * Validate feed configuration
 * Ensures all feeds have required fields
 *
 * @returns {Object} - { isValid: Boolean, errors: Array }
 */
const validateFeedConfig = () => {
  const errors = [];

  RSS_FEEDS.forEach((feed, index) => {
    if (!feed.url) {
      errors.push(`Feed ${index}: Missing URL`);
    }
    if (!feed.source) {
      errors.push(`Feed ${index}: Missing source name`);
    }
    if (!feed.category) {
      errors.push(`Feed ${index}: Missing category`);
    }

    // Validate URL format
    try {
      new URL(feed.url);
    } catch (error) {
      errors.push(`Feed ${index} (${feed.source}): Invalid URL format`);
    }
  });

  return {
    isValid: errors.length === 0,
    errors,
  };
};

// Validate configuration on module load
const validation = validateFeedConfig();
if (!validation.isValid) {
  console.error("⚠️  RSS Feed Configuration Errors:");
  validation.errors.forEach((error) => console.error(`   - ${error}`));
}

module.exports = {
  RSS_FEEDS,
  getAllFeeds,
  getFeedsByCategory,
  getFeedBySource,
  getCategories,
  getFeedCount,
  validateFeedConfig,
};
