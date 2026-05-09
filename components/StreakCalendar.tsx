
import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getCalendarDays, getLocalDateStr } from '../utils/streak';

interface StreakCalendarProps {
  history: { [date: string]: boolean };
  color?: string;
  selectedDate?: string;
  onDateSelect?: (date: string) => void;
}

export const StreakCalendar: React.FC<StreakCalendarProps> = ({ 
  history, 
  color = 'bg-indigo-500',
  selectedDate,
  onDateSelect
}) => {
  const [monthOffset, setMonthOffset] = useState(0);
  
  const days = getCalendarDays(monthOffset);
  const todayStr = getLocalDateStr();
  
  // Calculate displayed month name and year
  const displayDate = new Date();
  displayDate.setMonth(displayDate.getMonth() + monthOffset);
  const monthName = displayDate.toLocaleDateString('en-US', { month: 'long' });
  const yearName = displayDate.getFullYear();

  const handlePrevMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    setMonthOffset(prev => prev - 1);
  };

  const handleNextMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    setMonthOffset(prev => prev + 1);
  };

  const handleResetMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    setMonthOffset(0);
  };

  return (
    <div className="bg-white p-3 rounded-xl border border-slate-100">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2">
          <button 
            onClick={handlePrevMonth}
            className="p-1 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-indigo-600 transition-colors"
            title="Previous Month"
          >
            <ChevronLeft size={16} />
          </button>
          
          <button 
            onClick={handleResetMonth}
            className="text-xs font-black text-slate-600 uppercase tracking-widest hover:text-indigo-600 transition-colors px-1"
          >
            {monthName} <span className="text-slate-300 ml-1">{yearName}</span>
          </button>

          <button 
            onClick={handleNextMonth}
            className="p-1 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-indigo-600 transition-colors"
            title="Next Month"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="flex gap-1.5 bg-slate-50 px-2 py-1 rounded-lg">
          <div className="w-2 h-2 rounded-full bg-slate-200" title="Missed"></div>
          <div className={`w-2 h-2 rounded-full ${color}`} title="Completed"></div>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <div key={`${d}-${i}`} className="text-[9px] font-black text-slate-300 text-center mb-1">{d}</div>
        ))}
        {days.map((dateStr, i) => {
          const isSelected = dateStr === selectedDate;
          const isToday = dateStr === todayStr;
          const isCompleted = dateStr ? history[dateStr] : false;
          
          return (
            <div 
              key={i} 
              onClick={() => dateStr && onDateSelect?.(dateStr)}
              className={`aspect-square rounded-lg flex items-center justify-center text-[10px] font-bold transition-all cursor-pointer relative
                ${!dateStr ? 'bg-transparent pointer-events-none' : isCompleted ? `${color} text-white shadow-sm` : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}
                ${isSelected ? 'ring-2 ring-offset-1 ring-indigo-400 z-10 scale-110' : 'hover:scale-105'}
                ${isToday && !isSelected ? 'border-2 border-indigo-200' : ''}
              `}
            >
              {dateStr && dateStr.split('-')[2].replace(/^0/, '')}
              {isToday && (
                <div className={`absolute -top-1 -right-1 w-2 h-2 rounded-full ${isSelected ? 'bg-white' : 'bg-indigo-500'} border-2 border-white shadow-sm`} />
              )}
            </div>
          );
        })}
      </div>
      
      {monthOffset !== 0 && (
        <button 
          onClick={handleResetMonth}
          className="w-full mt-3 py-1.5 text-[9px] font-black text-indigo-500 uppercase tracking-widest hover:bg-indigo-50 rounded-lg transition-colors border border-dashed border-indigo-100"
        >
          Return to Today
        </button>
      )}
    </div>
  );
};
