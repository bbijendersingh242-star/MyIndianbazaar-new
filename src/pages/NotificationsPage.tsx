import React from 'react';
import {Bell, Check, MessageCircle, ShieldAlert, Trash2} from 'lucide-react';
import {useAuth} from '../contexts/AuthContext';
import {formatRelativeDate} from '../constants/marketplace';
import {deleteNotification, markNotificationRead} from '../services/marketplaceService';
import type {AppNotification, AppRoute} from '../types/marketplace';

interface NotificationsPageProps {
  notifications: AppNotification[];
  onNavigate: (route: AppRoute) => void;
}

export const NotificationsPage: React.FC<NotificationsPageProps> = ({
  notifications,
  onNavigate,
}) => {
  const {user} = useAuth();

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <Bell className="mx-auto h-10 w-10 text-slate-300" />
        <h2 className="mt-4 text-xl font-bold text-[#0F1E3C]">Notifications</h2>
        <p className="mt-1 text-sm text-slate-500">Sign in to view buyer messages and alerts.</p>
        <button
          type="button"
          onClick={() => onNavigate({name: 'login'})}
          className="mt-5 min-h-[44px] rounded-xl bg-[#0F1E3C] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Sign In
        </button>
      </div>
    );
  }

  const handleOpen = async (item: AppNotification) => {
    if (!item.read) {
      await markNotificationRead(item.id);
    }
    if (item.type === 'message' && item.targetId) {
      onNavigate({name: 'chat', chatId: item.targetId});
    } else if (item.type === 'listing' && item.targetId) {
      onNavigate({name: 'product', listingId: item.targetId});
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-6 pb-24 md:pb-12">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-[#0F1E3C]">Notifications</h1>
        <p className="mt-1 text-sm text-slate-500">Messages, listing updates, and safety alerts</p>
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center">
          <Bell className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-base font-bold text-[#0F1E3C]">All caught up</p>
          <p className="mt-1 text-sm text-slate-500">New buyer inquiries and listing alerts appear here.</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white border border-slate-200">
          {notifications.map((item) => (
            <div
              key={item.id}
              className={`flex items-start justify-between gap-3 p-4 ${
                item.read ? 'bg-white' : 'bg-blue-50/40'
              }`}
            >
              <button
                type="button"
                onClick={() => void handleOpen(item)}
                className="flex items-start gap-3 text-left flex-1 min-w-0"
              >
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0F1E3C]">
                  {item.type === 'message' ? (
                    <MessageCircle className="h-4 w-4 text-[#D92B2B]" />
                  ) : item.type === 'safety' ? (
                    <ShieldAlert className="h-4 w-4 text-amber-600" />
                  ) : (
                    <Bell className="h-4 w-4" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0F1E3C]">{item.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">{item.body}</p>
                  <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
                    {formatRelativeDate(item.createdAt)}
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-1 shrink-0">
                {!item.read && (
                  <button
                    type="button"
                    onClick={() => void markNotificationRead(item.id)}
                    aria-label="Mark as read"
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void deleteNotification(item.id)}
                  aria-label="Delete notification"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-[#D92B2B]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
