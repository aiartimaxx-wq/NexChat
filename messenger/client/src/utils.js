import { format, isToday, isYesterday, fromUnixTime } from 'date-fns';
import { faIR } from 'date-fns/locale';

export function formatTime(unixTs) {
  if (!unixTs) return '';
  const d = fromUnixTime(unixTs);
  if (isToday(d)) return format(d, 'HH:mm');
  if (isYesterday(d)) return 'دیروز';
  return format(d, 'MM/dd');
}

export function formatFullTime(unixTs) {
  if (!unixTs) return '';
  const d = fromUnixTime(unixTs);
  return format(d, 'HH:mm');
}

export function formatDate(unixTs) {
  if (!unixTs) return '';
  const d = fromUnixTime(unixTs);
  if (isToday(d)) return 'امروز';
  if (isYesterday(d)) return 'دیروز';
  return format(d, 'yyyy/MM/dd');
}

export function formatFileSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}
