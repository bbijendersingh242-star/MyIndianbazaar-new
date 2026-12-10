import React from 'react';
import {MessageCircle, Package} from 'lucide-react';
import {useAuth} from '../contexts/AuthContext';
import {formatINR, formatRelativeDate} from '../constants/marketplace';
import type {AppRoute, ChatThread} from '../types/marketplace';

interface ChatInboxPageProps {
  chats: ChatThread[];
  onNavigate: (route: AppRoute) => void;
}

export const ChatInboxPage: React.FC<ChatInboxPageProps> = ({chats, onNavigate}) => {
  const {user} = useAuth();

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <MessageCircle className="mx-auto h-10 w-10 text-slate-300" />
        <h2 className="mt-4 text-xl font-bold text-[#0F1E3C]">Your Private Chats</h2>
        <p className="mt-1 text-sm text-slate-500">
          Sign in to message sellers and negotiate deals directly.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({name: 'login'})}
          className="mt-5 min-h-[44px] rounded-xl bg-[#D92B2B] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-6 pb-24 md:pb-12">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-[#0F1E3C]">Chat Inbox</h1>
        <p className="mt-1 text-sm text-slate-500">Real-time private conversations with buyers & sellers</p>
      </div>

      {chats.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center">
          <MessageCircle className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-base font-bold text-[#0F1E3C]">No conversations yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Open any product listing and tap “Chat with Seller” to start negotiating.
          </p>
          <button
            type="button"
            onClick={() => onNavigate({name: 'home'})}
            className="mt-5 min-h-[44px] rounded-xl bg-[#0F1E3C] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Browse Listings
          </button>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white border border-slate-200">
          {chats.map((chat) => {
            const isBuyer = chat.buyerId === user.uid;
            const otherName = isBuyer ? chat.sellerName : chat.buyerName;
            const unread = isBuyer ? chat.unreadByBuyer : chat.unreadBySeller;

            return (
              <button
                key={chat.id}
                type="button"
                onClick={() => onNavigate({name: 'chat', chatId: chat.id})}
                className="flex w-full items-center gap-3.5 p-4 text-left hover:bg-slate-50 transition-colors"
              >
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-100 border border-slate-200">
                  {chat.listingImage ? (
                    <img
                      src={chat.listingImage}
                      alt={chat.listingTitle}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-400">
                      <Package className="h-5 w-5" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#0F1E3C] truncate">{otherName}</p>
                    <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                      {formatRelativeDate(chat.updatedAt)}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-700 truncate mt-0.5">
                    {chat.listingTitle} · <span className="font-price">{formatINR(chat.listingPrice)}</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-500 truncate">
                    {chat.lastMessage || 'Conversation started — say Namaste!'}
                  </p>
                </div>

                {unread > 0 && (
                  <span className="flex h-6 min-w-[24px] shrink-0 items-center justify-center rounded-full bg-[#D92B2B] px-1.5 text-xs font-bold text-white">
                    {unread}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
