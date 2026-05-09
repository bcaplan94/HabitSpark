
import React, { useMemo } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area
} from 'recharts';
import { 
  Trophy, 
  TrendingUp, 
  Calendar, 
  Zap, 
  Award, 
  Activity, 
  Users, 
  Flame, 
  CheckCircle2,
  BarChart3,
  Weight,
  Sparkles
} from 'lucide-react';
import { Habit, Friend, StreakInfo } from '../types';
import { calculateStreak } from '../utils/streak';
import { format, subDays, startOfDay, isSameDay, eachDayOfInterval, getDay } from 'date-fns';
import { motion } from 'motion/react';
import { StreakCalendar } from './StreakCalendar';

interface TrendsDashboardProps {
  habits: Habit[];
  friends: Friend[];
  globalHistory: { [date: string]: boolean };
}

export const TrendsDashboard: React.FC<TrendsDashboardProps> = ({ habits, friends, globalHistory }) => {
  const stats = useMemo(() => {
    const today = startOfDay(new Date());
    
    // 1. Rolling Averages
    const getRollingAverage = (days: number) => {
      let count = 0;
      for (let i = 0; i < days; i++) {
        const d = format(subDays(today, i), 'yyyy-MM-dd');
        if (globalHistory[d]) count++;
      }
      return (count / days) * 100;
    };

    const averages = [
      { name: '7D', value: getRollingAverage(7) },
      { name: '30D', value: getRollingAverage(30) },
      { name: '60D', value: getRollingAverage(60) },
      { name: '90D', value: getRollingAverage(90) },
    ];

    // 2. Day of Week Performance
    const dowCounts = [0, 0, 0, 0, 0, 0, 0];
    const dowTotalPossible = [0, 0, 0, 0, 0, 0, 0];
    
    // Let's analyze the last 90 days for DOW stats
    for (let i = 0; i < 90; i++) {
        const d = subDays(today, i);
        const dayIdx = getDay(d);
        dowTotalPossible[dayIdx]++;
        if (globalHistory[format(d, 'yyyy-MM-dd')]) {
            dowCounts[dayIdx]++;
        }
    }

    const dowData = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((name, i) => ({
      name,
      value: dowTotalPossible[i] > 0 ? (dowCounts[i] / dowTotalPossible[i]) * 100 : 0
    }));

    // 3. Most Completed Habit
    const habitStats = habits.map(h => ({
      name: h.name,
      completions: Object.values(h.history || {}).filter(v => v).length
    })).sort((a, b) => b.completions - a.completions);

    const mostCompletedHabit = habitStats[0] || null;

    // 4. Habit Load
    const activeHabitsCount = habits.filter(h => !h.archived).length;

    // 5. Streaks Comparison
    const ownStreak = calculateStreak(globalHistory);
    
    let bestPartnerCurrentStreak = 0;
    let bestPartnerLongestStreak = 0;
    let bestPartnerName = 'No Partner';

    friends.forEach(f => {
      if (f.status === 'active') {
        f.habits.forEach(h => {
          const s = calculateStreak(h.history || {});
          if (s.currentStreak > bestPartnerCurrentStreak) {
            bestPartnerCurrentStreak = s.currentStreak;
            bestPartnerName = f.name;
          }
          bestPartnerLongestStreak = Math.max(bestPartnerLongestStreak, s.longestStreak);
        });
      }
    });

    // Also check collaborators on MY habits
    habits.forEach(h => {
        h.collaborators?.forEach(c => {
            if (c.status === 'accepted') {
                const s = calculateStreak(c.history || {});
                if (s.currentStreak > bestPartnerCurrentStreak) {
                    bestPartnerCurrentStreak = s.currentStreak;
                    bestPartnerName = c.user_name || 'Partner';
                }
                bestPartnerLongestStreak = Math.max(bestPartnerLongestStreak, s.longestStreak);
            }
        });
    });

    // 6. Badges
    const badges = [];
    if (ownStreak.longestStreak >= 7) badges.push({ id: '7-day', name: '7 Day Archer', icon: <Flame size={14}/>, color: 'bg-orange-100 text-orange-600' });
    if (ownStreak.longestStreak >= 30) badges.push({ id: '30-day', name: 'Monthly Master', icon: <Trophy size={14}/>, color: 'bg-indigo-100 text-indigo-600' });
    if (ownStreak.totalCompletions >= 100) badges.push({ id: '100-comp', name: 'Century Club', icon: <Award size={14}/>, color: 'bg-purple-100 text-purple-600' });
    if (ownStreak.totalCompletions >= 500) badges.push({ id: '500-comp', name: 'Legendary', icon: <Sparkles size={14}/>, color: 'bg-yellow-100 text-yellow-600' });
    if (activeHabitsCount >= 5) badges.push({ id: 'heavy-loader', name: 'Juggler', icon: <Weight size={14}/>, color: 'bg-emerald-100 text-emerald-600' });

    return {
      averages,
      dowData,
      mostCompletedHabit,
      activeHabitsCount,
      ownStreak,
      bestPartnerCurrentStreak,
      bestPartnerLongestStreak,
      bestPartnerName,
      badges
    };
  }, [habits, friends, globalHistory]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header section with high-level summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Active Streak', value: `${stats.ownStreak.currentStreak}d`, icon: <Flame className="text-orange-500" /> },
          { label: 'Avg Mastery', value: `${Math.round(stats.averages[1].value)}%`, icon: <TrendingUp className="text-indigo-500" /> },
          { label: 'Active Load', value: stats.activeHabitsCount, icon: <Weight className="text-emerald-500" /> },
          { label: 'Best Habit', value: stats.mostCompletedHabit?.name || 'N/A', icon: <Award className="text-purple-500" /> },
        ].map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{stat.label}</p>
              <h4 className="text-2xl font-black text-slate-800 tracking-tight">{stat.value}</h4>
            </div>
            <div className="p-3 bg-slate-50 rounded-2xl">{stat.icon}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Badges & Streaks */}
        <div className="lg:col-span-1 space-y-8">
          {/* Badges Section */}
          <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <Trophy className="text-amber-500" />
              <h3 className="text-xl font-black text-slate-800">Hall of Fame</h3>
            </div>
            <div className="grid grid-cols-1 gap-3">
              {stats.badges.length > 0 ? stats.badges.map(badge => (
                <div key={badge.id} className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className={`p-3 rounded-xl ${badge.color}`}>{badge.icon}</div>
                  <div>
                    <h5 className="font-black text-slate-800 text-sm tracking-tight">{badge.name}</h5>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Achieved</p>
                  </div>
                </div>
              )) : (
                <div className="text-center py-8">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Keep going to earn badges</p>
                </div>
              )}
            </div>
          </div>

          {/* Streaks Comparison */}
          <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <Zap className="text-indigo-500" />
              <h3 className="text-xl font-black text-slate-800">Leaderboard</h3>
            </div>
            <div className="space-y-6">
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Active Streak</p>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600">You</span>
                    <span className="text-xs font-black text-indigo-600">{stats.ownStreak.currentStreak}d</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                        className="h-full bg-indigo-500 rounded-full" 
                        style={{ width: `${Math.min(100, (stats.ownStreak.currentStreak / Math.max(1, stats.bestPartnerCurrentStreak, stats.ownStreak.currentStreak)) * 100)}%` }} 
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600">{stats.bestPartnerName}</span>
                    <span className="text-xs font-black text-slate-400">{stats.bestPartnerCurrentStreak}d</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                        className="h-full bg-slate-300 rounded-full" 
                        style={{ width: `${Math.min(100, (stats.bestPartnerCurrentStreak / Math.max(1, stats.bestPartnerCurrentStreak, stats.ownStreak.currentStreak)) * 100)}%` }} 
                    />
                  </div>
                </div>
              </div>

              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Longest Streak</p>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600">Personal Best</span>
                    <span className="text-xs font-black text-indigo-600">{stats.ownStreak.longestStreak}d</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600">Partner Best</span>
                    <span className="text-xs font-black text-slate-400">{stats.bestPartnerLongestStreak}d</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Charts & Mastery Map */}
        <div className="lg:col-span-2 space-y-8">
          {/* Charts Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Rolling Averages Chart */}
            <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                    <Activity className="text-emerald-500" />
                    <h3 className="text-xl font-black text-slate-800 tracking-tight">Consistency</h3>
                </div>
                <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={stats.averages}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis 
                                dataKey="name" 
                                axisLine={false} 
                                tickLine={false} 
                                tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 800 }} 
                                dy={10}
                            />
                            <Tooltip 
                                cursor={{ fill: '#f8fafc' }}
                                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
                            />
                            <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={32}>
                                {stats.averages.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={index === 0 ? '#6366f1' : '#e2e8f0'} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-center mt-4">Completion percentage vs timeline</p>
            </div>

            {/* Day of Week Performance */}
            <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                    <Calendar className="text-blue-500" />
                    <h3 className="text-xl font-black text-slate-800 tracking-tight">Best Day</h3>
                </div>
                <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={stats.dowData}>
                            <defs>
                                <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis 
                                dataKey="name" 
                                axisLine={false} 
                                tickLine={false} 
                                tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 800 }} 
                                dy={10}
                            />
                            <Tooltip 
                                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
                            />
                            <Area type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorValue)" />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-center mt-4">Performance by day of week</p>
            </div>
          </div>

          {/* Overall Mastery Map */}
          <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                    <div className="p-4 bg-indigo-50 text-indigo-600 rounded-[1.5rem]">
                        <Activity size={28}/>
                    </div>
                    <h3 className="text-2xl font-black text-slate-800">Mastery Map</h3>
                </div>
            </div>
            <StreakCalendar history={globalHistory} />
          </div>
        </div>
      </div>
    </div>
  );
};
