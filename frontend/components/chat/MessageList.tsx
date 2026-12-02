"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageBubble } from "@/components/chat/MessageBubble";
import type { Message } from "@/types";

interface MessageListProps {
  messages: Message[];
  conversationId: string;
  isGenerating: boolean;
  onRegenerate: () => void;
}

export function MessageList({ messages, conversationId, isGenerating, onRegenerate }: MessageListProps) {
  return (
    <div className="max-w-3xl mx-auto px-2.5 sm:px-4 py-4 sm:py-6 space-y-4 sm:space-y-6">
      <AnimatePresence initial={false}>
        {messages.map((msg, idx) => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            <MessageBubble
              message={msg}
              conversationId={conversationId}
              isLast={idx === messages.length - 1}
              onRegenerate={onRegenerate}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
