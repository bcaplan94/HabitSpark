
import React from 'react';

export const Skeleton = ({ className, ...props }: { className?: string; [key: string]: any }) => (
  <div className={`animate-pulse bg-slate-200 rounded ${className}`} {...props} />
);

export const HabitSkeleton = () => (
  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
    <div className="flex justify-between items-start">
      <div className="space-y-2 flex-1">
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
      </div>
      <Skeleton className="h-8 w-8 rounded-lg" />
    </div>
    <div className="flex gap-2 pt-2">
      {[1, 2, 3, 4, 5, 6, 7].map((i) => (
        <Skeleton key={i} className="h-10 flex-1 rounded-xl" />
      ))}
    </div>
    <div className="flex justify-between pt-2">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-4 w-16" />
    </div>
  </div>
);

export const ProfileSkeleton = () => (
  <div className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-slate-100 shadow-sm">
    <Skeleton className="w-12 h-12 rounded-full" />
    <div className="space-y-2 flex-1">
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-3 w-1/3" />
    </div>
  </div>
);

export const FriendSkeleton = () => (
  <div className="bg-white p-5 rounded-[2rem] border border-slate-100 shadow-sm flex items-center justify-between">
    <div className="flex items-center gap-4">
      <Skeleton className="w-14 h-14 rounded-2xl" />
      <div className="space-y-2">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-3 w-20" />
      </div>
    </div>
    <Skeleton className="h-5 w-5 rounded-full" />
  </div>
);
