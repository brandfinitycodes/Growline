/**
 * Safely format Firestore Timestamps, ISO strings, or Date objects into human-readable strings.
 */
export const formatFirestoreDate = (timestampOrDate, fallback = 'Recently') => {
  if (!timestampOrDate) return fallback;

  try {
    let date;
    // Firestore Timestamp object
    if (typeof timestampOrDate.toDate === 'function') {
      date = timestampOrDate.toDate();
    } else if (timestampOrDate.seconds !== undefined) {
      date = new Date(timestampOrDate.seconds * 1000);
    } else if (timestampOrDate instanceof Date) {
      date = timestampOrDate;
    } else if (typeof timestampOrDate === 'string' || typeof timestampOrDate === 'number') {
      date = new Date(timestampOrDate);
    } else {
      return fallback;
    }

    if (isNaN(date.getTime())) return fallback;
    return date.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return fallback;
  }
};

/**
 * Format relative time (e.g. Today, Yesterday, X days ago).
 */
export const formatRelativeTime = (timestampOrDate, fallback = 'Never') => {
  if (!timestampOrDate) return fallback;

  try {
    let date;
    if (typeof timestampOrDate.toDate === 'function') {
      date = timestampOrDate.toDate();
    } else if (timestampOrDate.seconds !== undefined) {
      date = new Date(timestampOrDate.seconds * 1000);
    } else if (timestampOrDate instanceof Date) {
      date = timestampOrDate;
    } else {
      date = new Date(timestampOrDate);
    }

    if (isNaN(date.getTime())) return fallback;

    const diffDays = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    return `${diffDays} days ago`;
  } catch {
    return fallback;
  }
};
