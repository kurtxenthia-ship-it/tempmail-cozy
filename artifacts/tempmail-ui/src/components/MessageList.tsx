import React from "react";
import { Link } from "wouter";
import { format } from "date-fns";
import { MessageSummary } from "@workspace/api-client-react";
import { MailIcon, AttachmentIcon, InboxIcon } from "./Icons";

export function MessageRow({ message, index }: { message: MessageSummary; index: number }) {
  const isUnread = !message.isRead;
  
  return (
    <Link href={`/message/${message.id}`} className="block w-full">
      <div 
        className={`w-full text-left p-4 md:p-5 flex flex-col md:flex-row gap-2 md:gap-4 items-start md:items-center border-b border-white/5 transition-all duration-300 glow-hover relative ${isUnread ? 'bg-white/[0.03]' : ''}`}
        style={{ animationDelay: `${index * 50}ms` }}
      >
        {isUnread && (
          <div className="absolute left-0 top-0 bottom-0 w-1 bg-white/50 rounded-r-full" />
        )}
        
        <div className="flex items-center gap-3 w-full md:w-1/3 min-w-0">
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
            <span className="font-medium text-sm">
              {message.fromName ? message.fromName.charAt(0).toUpperCase() : message.fromAddress.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className={`text-sm md:text-base truncate ${isUnread ? 'text-white font-medium' : 'text-gray-300'}`}>
              {message.fromName || message.fromAddress}
            </p>
            {message.fromName && (
              <p className="text-xs text-gray-500 truncate">{message.fromAddress}</p>
            )}
          </div>
        </div>
        
        <div className="flex-1 w-full min-w-0 flex items-center gap-2">
          <p className={`text-sm md:text-base truncate ${isUnread ? 'text-white font-medium' : 'text-gray-400'}`}>
            {message.subject || "(No Subject)"}
          </p>
          {message.hasAttachments && (
            <AttachmentIcon className="w-4 h-4 text-gray-500 flex-shrink-0" />
          )}
        </div>
        
        <div className="flex-shrink-0 text-xs md:text-sm text-gray-500 whitespace-nowrap self-end md:self-auto font-mono">
          {format(new Date(message.receivedAt), "MMM d, h:mm a")}
        </div>
      </div>
    </Link>
  );
}

export function MessageList({ messages, isLoading }: { messages: MessageSummary[]; isLoading: boolean }) {
  if (messages.length === 0 && !isLoading) {
    return (
      <div className="glass-panel w-full max-w-3xl mx-auto flex flex-col items-center justify-center p-16 text-center animate-in fade-in duration-700">
        <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
          <InboxIcon className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-xl font-medium text-white mb-2">Inbox is empty</h3>
        <p className="text-gray-400 max-w-md">
          Waiting for incoming emails... Messages will automatically appear here once received.
        </p>
        <div className="mt-8 flex gap-2">
          <div className="w-2 h-2 rounded-full bg-white/20 animate-pulse" />
          <div className="w-2 h-2 rounded-full bg-white/20 animate-pulse delay-150" />
          <div className="w-2 h-2 rounded-full bg-white/20 animate-pulse delay-300" />
        </div>
      </div>
    );
  }

  return (
    <div className="glass-panel w-full max-w-3xl mx-auto overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-700">
      <div className="bg-black/20 p-4 border-b border-white/10 flex justify-between items-center">
        <h2 className="text-sm font-mono text-gray-400 uppercase tracking-wider flex items-center gap-2">
          <MailIcon className="w-4 h-4" />
          Inbox <span className="bg-white/10 px-2 py-0.5 rounded-full text-white">{messages.length}</span>
        </h2>
      </div>
      
      <div className="flex flex-col divide-y divide-white/5 max-h-[60vh] overflow-y-auto custom-scrollbar">
        {messages.map((msg, idx) => (
          <div key={msg.id} className="animate-in fade-in slide-in-from-bottom-2 fill-mode-both">
            <MessageRow message={msg} index={idx} />
          </div>
        ))}
        {isLoading && messages.length > 0 && (
          <div className="p-4 text-center text-sm text-gray-500">Syncing...</div>
        )}
      </div>
    </div>
  );
}
