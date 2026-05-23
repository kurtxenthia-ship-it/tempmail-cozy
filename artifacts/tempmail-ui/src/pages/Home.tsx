import React from "react";
import { useMailbox } from "@/hooks/use-mail";
import { AddressBar } from "@/components/AddressBar";
import { MessageList } from "@/components/MessageList";
import { useDeleteAllMessages } from "@workspace/api-client-react";
import { TrashIcon } from "@/components/Icons";
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const { address, mailbox, messages, isLoading, isInitializing, isGenerating, refresh, generateNew } = useMailbox();
  const deleteAll = useDeleteAllMessages();
  const { toast } = useToast();

  const handleDeleteAll = () => {
    if (!address || messages.length === 0) return;
    
    if (confirm("Are you sure you want to delete all messages?")) {
      deleteAll.mutate({ address }, {
        onSuccess: () => {
          refresh();
          toast({
            title: "Inbox cleared",
            description: "All messages have been permanently deleted.",
          });
        }
      });
    }
  };

  if (isInitializing) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center p-4 md:p-8">
        <div className="flex flex-col items-center gap-6">
          <div className="relative">
            <div className="w-16 h-16 border-2 border-white/20 rounded-full"></div>
            <div className="w-16 h-16 border-2 border-t-white border-r-transparent border-b-transparent border-l-transparent rounded-full absolute top-0 left-0 animate-spin"></div>
          </div>
          <p className="font-mono text-sm tracking-widest text-muted-foreground uppercase">Initializing Workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex flex-col p-4 md:p-8 relative">
      <div className="max-w-5xl mx-auto w-full flex flex-col pt-8 md:pt-16 pb-20">
        
        {/* Header */}
        <div className="mb-12 text-center">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4 text-white">
            TempMail
          </h1>
          <p className="text-muted-foreground font-mono text-sm max-w-lg mx-auto">
            Self-hosted disposable email. No tracking. No logs.
          </p>
        </div>

        <AddressBar 
          address={address} 
          expiresAt={mailbox?.expiresAt} 
          onRefresh={refresh}
          onNew={generateNew}
          isLoading={isLoading}
          isGenerating={isGenerating}
        />

        <div className="mt-4">
          <div className="flex justify-end w-full max-w-3xl mx-auto mb-4">
            {messages.length > 0 && (
              <button 
                onClick={handleDeleteAll}
                disabled={deleteAll.isPending}
                className="flex items-center gap-2 text-sm text-gray-400 hover:text-red-400 transition-colors bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-lg"
              >
                <TrashIcon className="w-4 h-4" />
                Clear Inbox
              </button>
            )}
          </div>
          <MessageList messages={messages} isLoading={isLoading} />
        </div>

      </div>
    </div>
  );
}
