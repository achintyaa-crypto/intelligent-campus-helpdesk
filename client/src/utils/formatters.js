/**
 * Formatting and helper utilities for the Smart Support Ticket System frontend.
 */

/**
 * Formats an ISO date string into a user-friendly readable date & time.
 * Example: 'Aug 22, 2026, 05:30 PM'
 */
export function formatDate(dateInput) {
  if (!dateInput) return 'N/A';
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return 'Invalid Date';

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

/**
 * Returns human-readable relative time (e.g., '5 minutes ago', 'just now', 'in 2 hours').
 */
export function formatRelativeTime(dateInput) {
  if (!dateInput) return 'N/A';
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return 'Invalid Date';

  const now = new Date();
  const diffInSeconds = Math.round((now.getTime() - date.getTime()) / 1000);

  if (Math.abs(diffInSeconds) < 60) {
    return 'just now';
  }

  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  const diffInMinutes = Math.round(diffInSeconds / 60);
  if (Math.abs(diffInMinutes) < 60) {
    return rtf.format(-diffInMinutes, 'minute');
  }

  const diffInHours = Math.round(diffInMinutes / 60);
  if (Math.abs(diffInHours) < 24) {
    return rtf.format(-diffInHours, 'hour');
  }

  const diffInDays = Math.round(diffInHours / 24);
  if (Math.abs(diffInDays) < 30) {
    return rtf.format(-diffInDays, 'day');
  }

  return formatDate(dateInput);
}

/**
 * Formats a duration in minutes to human-readable format (e.g. '2h 30m', '45m').
 */
export function formatMinutes(minutes) {
  if (!minutes || minutes <= 0) return '0m';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h`;
  return `${mins}m`;
}

/**
 * Formats file size in bytes to human-readable KB or MB.
 */
export function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

/**
 * Returns color classes and icons for Ticket priorities.
 */
export function getPriorityMeta(priority) {
  switch (priority?.toLowerCase()) {
    case 'critical':
      return { label: 'Critical', bg: 'var(--color-critical-bg)', text: 'var(--color-critical)', border: 'var(--color-critical-border)' };
    case 'high':
      return { label: 'High', bg: 'var(--color-high-bg)', text: 'var(--color-high)', border: 'var(--color-high-border)' };
    case 'medium':
      return { label: 'Medium', bg: 'var(--color-medium-bg)', text: 'var(--color-medium)', border: 'var(--color-medium-border)' };
    case 'low':
      return { label: 'Low', bg: 'var(--color-low-bg)', text: 'var(--color-low)', border: 'var(--color-low-border)' };
    default:
      return { label: priority || 'Medium', bg: 'var(--color-slate-100)', text: 'var(--color-slate-700)', border: 'var(--color-slate-300)' };
  }
}

/**
 * Truncates text with ellipsis if it exceeds the maximum length.
 */
export function truncateText(text, maxLength = 60) {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength).trim() + '...';
}
