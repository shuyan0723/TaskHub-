import dayjs from 'dayjs';

export function formatDateTime(value: string | null | undefined): string {
  if (!value) {
    return '未设置';
  }
  return dayjs(value).format('YYYY-MM-DD HH:mm');
}
