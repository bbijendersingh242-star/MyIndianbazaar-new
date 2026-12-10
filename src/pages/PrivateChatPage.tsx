import React, {useEffect, useRef, useState} from 'react';
import {ArrowLeft, Loader2, Package, Send, ShieldCheck} from 'lucide-react';
import {useAuth} from '../contexts/AuthContext';
import {useToast} from '../contexts/ToastContext';
import {formatINR, formatRelativeDate} from '../constants/marketplace';
import {
  markChatAsRead,
  sendChatMessage,
  subscribeChatMessages,
} from '../services/marketplaceService';
import type {AppRoute, ChatMessage, ChatThread} from '../types/marketplace';

interface PrivateChatPageProps {
  chatId: string;
  chats: ChatThread[];
  onNavigate: (route: AppRoute) => void;
}

const QUICK_REPLIES = [
  'Namaste! Is this still available?',
  'Can we negotiate the price slightly?',
  'Where can I inspect the item?',
  'Final price please?',
];

export const PrivateChatPage: React.FC<PrivateChatPageProps> = ({
  chatId,
  chats,
  onNavigate,
}) => {
  const {user, profile} = useAuth();
  const {showToast} = useToast();

  const chat = chats.find((c) => c.id === chatId) || null;
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!user || !chatId) return;
    setLoading(true);
    const unsub = subscribeChatMessages(chatId, (msgs) => {
      setMessages(msgs);
      setLoading(false);
    });
    return unsub;
  }, [chatId, user]);

  useEffect(() => {
    if (chat && user) {
      void markChatAsRead(chat, user.uid);
    }
  }, [chat, user, messages.length]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({behavior: 'smooth'});
  }, [messages.length]);

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <button
          type="button"
          onClick={() => onNavigate({name: 'login'})}
          className="min-h-[44px] rounded-xl bg-[#0F1E3C] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Sign In to Chat
        </button>
      </div>
    );
  }

  if (!chat) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-base font-bold text-[#0F1E3C]">Loading conversation...</p>
        <button
          type="button"
          onClick={() => onNavigate({name: 'chats'})}
          className="mt-4 min-h-[44px] rounded-xl border border-slate-200 px-5 py-2 text-sm font-semibold text-[#0F1E3C]"
        >
          Back to Inbox
        </button>
      </div>
    );
  }

  const isBuyer = chat.buyerId === user.uid;
  const otherName = isBuyer ? chat.sellerName : chat.buyerName;

  const handleSend = async (content: string) => {
    const clean = content.trim();
    if (!clean || sending) return;
    setSending(true);
    setText('');
    try {
      await sendChatMessage({
        chat,
        senderId: user.uid,
        senderName: profile?.displayName || user.displayName || 'User',
        text: clean,
      });
    } catch (err) {
      setText(clean);
      showToast(err instanceof Error ? err.message : 'Message failed to send', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-3.5rem)] md:h-[calc(100vh-4.5rem)] max-w-3xl flex-col bg-white md:my-2 md:rounded-2xl md:border md:border-slate-200 overflow-hidden">
      {/* Chat Header + Pinned Product Preview */}
      <div className="border-b border-slate-200 bg-white px-4 py-3 shrink-0">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate({name: 'chats'})}
              className="hidden md:flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100"
              aria-label="Back to inbox"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#0F1E3C] truncate">{otherName}</p>
              <p className="text-[11px] text-slate-500">Private Marketplace Chat</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate({name: 'product', listingId: chat.listingId})}
            className="flex items-center gap-2.5 rounded-xl bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-left hover:bg-slate-100 max-w-[58%]"
          >
            {chat.listingImage ? (
              <img
                src={chat.listingImage}
                alt=""
                referrerPolicy="no-referrer"
                className="h-9 w-9 rounded-lg object-cover shrink-0"
              />
            ) : (
              <Package className="h-5 w-5 text-slate-400 shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#0F1E3C] truncate">{chat.listingTitle}</p>
              <p className="font-price text-[11px] font-bold text-[#D92B2B]">
                {formatINR(chat.listingPrice)}
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Safety Notice */}
      <div className="bg-amber-50/70 border-b border-amber-100 px-4 py-2 flex items-center gap-2 text-[11px] text-amber-900 shrink-0">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-amber-600" />
        <span>Never send advance UPI payments before inspecting the item in person.</span>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto bg-[#F4F6F9] px-4 py-4 space-y-2.5">
        {loading ? (
          <div className="flex h-full items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-[#0F1E3C]" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center px-6">
            <p className="text-sm font-bold text-[#0F1E3C]">Start the conversation</p>
            <p className="mt-1 text-xs text-slate-500">
              Tap a quick message below or write your offer.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const mine = msg.senderId === user.uid;
            return (
              <div key={msg.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                    mine
                      ? 'bg-[#0F1E3C] text-white rounded-br-sm'
                      : 'bg-white text-slate-900 border border-slate-200 rounded-bl-sm'
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words leading-relaxed">{msg.text}</p>
                  <p
                    className={`mt-1 text-[10px] tabular-nums text-right ${
                      mine ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {formatRelativeDate(msg.createdAt)}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick Replies */}
      {messages.length < 3 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar border-t border-slate-100 bg-white px-3 py-2 shrink-0">
          {QUICK_REPLIES.map((reply) => (
            <button
              key={reply}
              type="button"
              onClick={() => void handleSend(reply)}
              className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-[#0F1E3C] hover:bg-slate-100"
            >
              {reply}
            </button>
          ))}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend(text);
        }}
        className="flex items-center gap-2 border-t border-slate-200 bg-white p-3 pb-safe shrink-0"
      >
        <input
          type="text"
          maxLength={1500}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-[#0F1E3C] focus:border-[#0F1E3C] focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={!text.trim() || sending}
          aria-label="Send message"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#D92B2B] text-white hover:bg-[#B82020] disabled:opacity-50 transition-colors"
        >
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </form>
    </div>
  );
};
