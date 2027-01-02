/**
 * Seasonal Greetings Calendar
 * Date-driven, zero-dependency greetings for Real Peekrah HIMS (works offline).
 *
 * Add or adjust entries in getSeasonalGreeting() to include additional holidays
 * or company milestones. All dates are evaluated in the user's local timezone.
 */

const DISMISS_STORAGE_PREFIX = 'hims_seasonal_dismissed_';

/**
 * Computes Gregorian Easter Sunday (month 1-12, day 1-31) for any year
 * using the Anonymous Gregorian algorithm (Meeus/Jones/Butcher).
 */
export const getEasterSunday = (year) => {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { month, day };
};

const getUtcDayDiff = (fromYear, fromMonth, fromDay, toYear, toMonth, toDay) => {
  const fromUtc = Date.UTC(fromYear, fromMonth - 1, fromDay);
  const toUtc = Date.UTC(toYear, toMonth - 1, toDay);
  return Math.round((fromUtc - toUtc) / 86400000);
};

/**
 * Returns the active seasonal greeting object for the given date, or null
 * when no seasonal occasion is active.
 */
export const getSeasonalGreeting = (date = new Date()) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return null;
  }

  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const md = month * 100 + day;

  // New Year (Jan 1 – Jan 7)
  if (md >= 101 && md <= 107) {
    return {
      id: 'new-year',
      key: `new-year-${year}`,
      eyebrow: "Season's Greetings",
      title: 'Happy New Year',
      headline: `Happy New Year ${year}`,
      message:
        'Wishing you and the Real Peekrah team a productive, healthy, and prosperous year ahead.',
      theme: 'new-year',
      icon: 'sparkles'
    };
  }

  // Valentine's Day (Feb 14)
  if (md === 214) {
    return {
      id: 'valentines-day',
      key: `valentines-day-${year}`,
      eyebrow: 'Special Day',
      title: "Happy Valentine's Day",
      headline: "Happy Valentine's Day",
      message:
        'Sending warm appreciation to our team, partners, and customers today.',
      theme: 'berry',
      icon: 'heart'
    };
  }

  // Easter Season (Good Friday through Easter Monday)
  const easter = getEasterSunday(year);
  const daysFromEaster = getUtcDayDiff(year, month, day, year, easter.month, easter.day);

  if (daysFromEaster === -2) {
    return {
      id: 'good-friday',
      key: `good-friday-${year}`,
      eyebrow: 'Easter Season',
      title: 'Good Friday',
      headline: 'Wishing You a Peaceful Good Friday',
      message: 'Wishing you a calm, restful, and meaningful Good Friday.',
      theme: 'spring',
      icon: 'sun'
    };
  }

  if (daysFromEaster >= -1 && daysFromEaster <= 1) {
    return {
      id: 'easter',
      key: `easter-${year}`,
      eyebrow: 'Easter Season',
      title: 'Happy Easter',
      headline: 'Happy Easter',
      message:
        'Wishing you joy, renewal, and a restful Easter weekend with loved ones.',
      theme: 'spring',
      icon: 'sun'
    };
  }

  // Workers' Day / May Day (May 1)
  if (md === 501) {
    return {
      id: 'workers-day',
      key: `workers-day-${year}`,
      eyebrow: "Workers' Day",
      title: "Happy Workers' Day",
      headline: "Happy Workers' Day",
      message:
        'Thank you for your dedication, teamwork, and care in keeping operations moving.',
      theme: 'plum',
      icon: 'award'
    };
  }

  // Holiday Season lead-in (Dec 20 – Dec 23)
  if (md >= 1220 && md <= 1223) {
    return {
      id: 'holiday-season',
      key: `holiday-season-${year}`,
      eyebrow: "Season's Greetings",
      title: "Season's Greetings",
      headline: "Season's Greetings",
      message:
        'Warm holiday wishes to you and your loved ones as the year winds down.',
      theme: 'festive',
      icon: 'star'
    };
  }

  // Christmas Eve & Christmas Day (Dec 24 – Dec 25)
  if (md === 1224 || md === 1225) {
    return {
      id: 'christmas',
      key: `christmas-${year}`,
      eyebrow: 'Holiday Wishes',
      title: 'Merry Christmas',
      headline: 'Merry Christmas',
      message: 'Wishing you warmth, joy, and peace this Christmas season.',
      theme: 'festive',
      icon: 'star'
    };
  }

  // Boxing Day (Dec 26)
  if (md === 1226) {
    return {
      id: 'boxing-day',
      key: `boxing-day-${year}`,
      eyebrow: 'Holiday Wishes',
      title: 'Happy Boxing Day',
      headline: 'Happy Boxing Day',
      message: 'Wishing you a relaxing Boxing Day with family and friends.',
      theme: 'festive',
      icon: 'star'
    };
  }

  // Year-End lead-out (Dec 27 – Dec 30)
  if (md >= 1227 && md <= 1230) {
    return {
      id: 'year-end',
      key: `year-end-${year}`,
      eyebrow: 'Year-End Wishes',
      title: 'Warm Year-End Wishes',
      headline: 'Warm Year-End Wishes',
      message: `Thank you for a wonderful ${year}. Wishing you a bright and successful ${year + 1} ahead.`,
      theme: 'new-year',
      icon: 'sparkles'
    };
  }

  // New Year's Eve (Dec 31)
  if (md === 1231) {
    return {
      id: 'new-years-eve',
      key: `new-years-eve-${year}`,
      eyebrow: 'Year-End Wishes',
      title: "Happy New Year's Eve",
      headline: "Happy New Year's Eve",
      message: `Thank you for everything accomplished in ${year}. Wishing you a joyful start to ${year + 1}!`,
      theme: 'new-year',
      icon: 'sparkles'
    };
  }

  return null;
};

export const getSeasonalDismissKey = (greeting) => {
  if (!greeting || !greeting.key) return null;
  return `${DISMISS_STORAGE_PREFIX}${greeting.key}`;
};

export const isSeasonalGreetingDismissed = (greeting) => {
  const storageKey = getSeasonalDismissKey(greeting);
  if (!storageKey) return false;
  try {
    return sessionStorage.getItem(storageKey) === 'true';
  } catch {
    return false;
  }
};

export const dismissSeasonalGreeting = (greeting) => {
  const storageKey = getSeasonalDismissKey(greeting);
  if (!storageKey) return;
  try {
    sessionStorage.setItem(storageKey, 'true');
  } catch {
    // Ignore storage quota or privacy restrictions
  }
};

export const clearSeasonalDismissals = () => {
  try {
    const keysToRemove = [];
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith(DISMISS_STORAGE_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => sessionStorage.removeItem(key));
  } catch {
    // Ignore storage restrictions
  }
};
