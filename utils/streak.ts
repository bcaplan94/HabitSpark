
import { StreakInfo } from '../types';

export const getLocalDateStr = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getOffsetDateStr = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return getLocalDateStr(d);
};

export const calculateStreak = (history: { [date: string]: boolean } = {}): StreakInfo => {
  const today = getOffsetDateStr(0);
  const yesterday = getOffsetDateStr(-1);

  let currentStreak = 0;
  let checkDateStr = history[today] ? today : yesterday;
  
  if (!history[checkDateStr]) {
    currentStreak = 0;
  } else {
    let tempDate = new Date(checkDateStr + 'T00:00:00');
    while (true) {
      const dateKey = getLocalDateStr(tempDate);
      if (history[dateKey]) {
        currentStreak++;
        tempDate.setDate(tempDate.getDate() - 1);
      } else {
        break;
      }
    }
  }

  let longestStreak = 0;
  let tempStreak = 0;
  const sortedDatesAsc = Object.keys(history).sort((a, b) => a.localeCompare(b));
  
  let lastDate: Date | null = null;
  sortedDatesAsc.forEach(dateStr => {
    if (history[dateStr]) {
      const currentDate = new Date(dateStr + 'T00:00:00');
      if (lastDate) {
        const diff = Math.round((currentDate.getTime() - lastDate.getTime()) / (1000 * 3600 * 24));
        if (diff === 1) {
          tempStreak++;
        } else {
          tempStreak = 1;
        }
      } else {
        tempStreak = 1;
      }
      longestStreak = Math.max(longestStreak, tempStreak);
      lastDate = currentDate;
    } else {
      tempStreak = 0;
      lastDate = null;
    }
  });

  return {
    currentStreak,
    longestStreak,
    totalCompletions: Object.values(history).filter(v => v).length
  };
};

export const getCalendarDays = (monthOffset = 0) => {
  const date = new Date();
  date.setMonth(date.getMonth() + monthOffset);
  const year = date.getFullYear();
  const month = date.getMonth();
  
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  
  const days = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) {
    const d = new Date(year, month, i);
    days.push(getLocalDateStr(d));
  }
  return days;
};
