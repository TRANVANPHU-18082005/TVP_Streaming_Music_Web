import React, { memo, useState, KeyboardEvent } from "react";
import { Send, ChevronUp, MessageSquare, Smile } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { RoomMessage } from "../types/room.types";
import { cn } from "@/lib/utils";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";

interface RoomChatProps {
  messages: RoomMessage[];
  chatEndRef: React.RefObject<HTMLDivElement>;
  chatContainerRef?: React.RefObject<HTMLDivElement>;
  isLoadingHistory: boolean;
  hasMoreHistory: boolean;
  onSendMessage: (content: string) => void;
  onLoadMore: () => void;
  accentColor?: string;
  currentUserId?: string;
  hostId?: string;
  isListener?: boolean;
  hideHeader?: boolean;
}

const MessageBubble = memo(
  ({
    msg,
    isOwn,
    hostId,
  }: {
    msg: RoomMessage;
    isOwn: boolean;
    hostId?: string;
  }) => {
    const isMsgHost = Boolean(hostId && msg.sender === hostId);

    if (msg.type === "system") {
      return (
        <div className="flex justify-center my-1.5" role="status" aria-live="polite">
          <span className="bg-surface-1/85 border border-border/60 text-muted-foreground text-[10px] font-semibold px-3 py-1 rounded-full tracking-wide">
            {msg.content}
          </span>
        </div>
      );
    }

    if (msg.type === "reaction") {
      return (
        <div
          className={cn(
            "flex items-center gap-2 px-1",
            isOwn ? "justify-end" : "justify-start",
          )}
        >
          <span className="text-[10px] font-semibold text-muted-foreground bg-surface-1/80 px-2 py-0.5 rounded-full border border-border/60">
            {msg.senderName}
          </span>
          <span className="text-xl leading-none">{msg.reaction}</span>
        </div>
      );
    }

    return (
      <div
        className={cn(
          "flex gap-2 items-end",
          isOwn ? "flex-row-reverse" : "flex-row",
        )}
      >
        {!isOwn && (
          <div className="size-7 shrink-0 overflow-hidden rounded-full border border-border/65 bg-primary/15">
            {msg.senderAvatar ? (
              <ImageWithFallback
                src={msg.senderAvatar}
                alt={msg.senderName}
                className="size-full object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center text-[10px] font-bold text-primary-foreground bg-primary">
                {msg.senderName.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
        )}

        <div
          className={cn(
            "flex max-w-[78%] flex-col gap-1",
            isOwn ? "items-end" : "items-start",
          )}
        >
          {!isOwn && (
            <div className="flex items-center gap-1.5 ml-1">
              <span className="text-[10px] font-semibold text-muted-foreground">
                {msg.senderName}
              </span>
              {isMsgHost && (
                <span className="text-[9px] px-1.5 py-px rounded-full font-bold uppercase tracking-wider border border-primary/30 bg-primary/12 text-primary">
                  Host
                </span>
              )}
            </div>
          )}

          <div
            className={cn(
              "px-3 py-2 text-[13px] leading-relaxed break-words shadow-xs",
              isOwn
                ? "rounded-2xl rounded-br-sm bg-primary text-primary-foreground"
                : "rounded-2xl rounded-bl-sm bg-surface-1/90 border border-border/65 text-foreground",
            )}
          >
            {msg.content}
          </div>
        </div>
      </div>
    );
  },
);
MessageBubble.displayName = "MessageBubble";

const RoomChat = memo(
  ({
    messages,
    chatEndRef,
    chatContainerRef,
    isLoadingHistory,
    hasMoreHistory,
    onSendMessage,
    onLoadMore,
    currentUserId,
    hostId,
    hideHeader = false,
  }: RoomChatProps) => {
    const [input, setInput] = useState("");

    const handleSend = () => {
      if (!input.trim()) return;
      onSendMessage(input.trim());
      setInput("");
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    };

    return (
      <div className="flex flex-1 min-h-0 flex-col gap-2.5 w-full">
        {!hideHeader && (
          <div className="flex items-center justify-between shrink-0">
            <h3 className="text-sm font-bold font-display flex items-center gap-2 text-foreground">
              <MessageSquare className="size-4 text-primary" />
              Trò chuyện
            </h3>
            <span
              className="inline-flex items-center gap-1.5 text-[10px] px-2.5 py-0.5 font-bold uppercase tracking-wider rounded-full border border-destructive/25 bg-destructive/12 text-destructive"
              aria-label="Live chat đang hoạt động"
            >
              <span className="size-1.5 rounded-full bg-destructive animate-pulse" />
              Live
            </span>
          </div>
        )}

        {hasMoreHistory && (
          <button
            type="button"
            onClick={onLoadMore}
            disabled={isLoadingHistory}
            className="shrink-0 mx-auto inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground bg-surface-1/85 hover:text-foreground px-3.5 py-1 rounded-full border border-border/65 transition-colors"
          >
            {isLoadingHistory ? (
              <span className="size-3 rounded-full border-2 border-muted-foreground/30 border-t-primary animate-spin" />
            ) : (
              <ChevronUp className="size-3.5" />
            )}
            {isLoadingHistory ? "Đang tải..." : "Xem tin cũ hơn"}
          </button>
        )}

        <div
          ref={chatContainerRef}
          className="scrollbar-glass flex-1 space-y-2.5 overflow-y-auto px-0.5 py-1 min-h-0"
          role="log"
          aria-label="Tin nhắn phòng"
          aria-live="polite"
        >
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full gap-2 text-muted-foreground py-8">
              <Smile className="size-7 opacity-40" />
              <p className="text-xs">Hãy là người đầu tiên nhắn gì đó!</p>
            </div>
          )}
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg._id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18 }}
              >
                <MessageBubble
                  msg={msg}
                  isOwn={Boolean(currentUserId && msg.sender === currentUserId)}
                  hostId={hostId}
                />
              </motion.div>
            ))}
          </AnimatePresence>
          <div ref={chatEndRef} />
        </div>

        {/* Input */}
        <div className="shrink-0 pt-1">
          <div className="flex items-end gap-1.5 bg-surface-1/90 border border-border/70 p-1.5 rounded-2xl focus-within:border-primary/55 focus-within:ring-2 focus-within:ring-ring/35 transition-all">
            <div className="relative flex-1 flex flex-col min-h-[38px]">
              <textarea
                id="room-chat-input"
                value={input}
                onChange={(e) => setInput(e.target.value.slice(0, 300))}
                onKeyDown={handleKeyDown}
                placeholder="Nhắn gì đó..."
                rows={1}
                aria-label="Nhập tin nhắn"
                className="flex-1 resize-none bg-transparent pl-3 pr-12 py-2 text-[13px] text-foreground placeholder:text-muted-foreground outline-none scrollbar-none"
                style={{ maxHeight: "80px" }}
              />
              {input.length > 0 && (
                <span
                  className={cn(
                    "absolute right-2 bottom-2.5 text-[10px] font-mono tabular-nums pointer-events-none",
                    input.length >= 280
                      ? "text-destructive"
                      : "text-muted-foreground",
                  )}
                >
                  {input.length}/300
                </span>
              )}
            </div>
            <button
              id="room-chat-send-btn"
              type="button"
              onClick={handleSend}
              disabled={!input.trim()}
              aria-label="Gửi tin nhắn"
              className={cn(
                "size-9 rounded-xl flex items-center justify-center shrink-0 transition-all",
                input.trim()
                  ? "bg-primary text-primary-foreground shadow-brand hover:brightness-105 active:scale-95"
                  : "bg-muted text-muted-foreground cursor-not-allowed",
              )}
            >
              <Send className="size-4 ml-0.5" />
            </button>
          </div>
        </div>
      </div>
    );
  },
);

RoomChat.displayName = "RoomChat";
export default RoomChat;
