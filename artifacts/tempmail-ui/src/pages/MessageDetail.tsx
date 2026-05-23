import React from "react";
import { useParams, Link, useLocation } from "wouter";
import { format } from "date-fns";
import { useGetMessage, useDeleteMessage } from "@workspace/api-client-react";
import { BackArrowIcon, TrashIcon, AttachmentIcon } from "@/components/Icons";
import { useToast } from "@/hooks/use-toast";

export default function MessageDetail() {
  const params = useParams();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const address = localStorage.getItem("tempmail_address");

  const { data: message, isLoading, isError } = useGetMessage(
    address || "", 
    id, 
    { query: { enabled: !!address && !!id } }
  );

  const deleteMessage = useDeleteMessage();

  React.useEffect(() => {
    if (isError || !address) {
      setLocation("/");
    }
  }, [isError, address, setLocation]);

  const handleDelete = () => {
    if (!address) return;
    deleteMessage.mutate({ address, id }, {
      onSuccess: () => {
        toast({ title: "Message deleted" });
        setLocation("/");
      }
    });
  };

  if (isLoading || !message) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
         <div className="w-8 h-8 border-2 border-t-white border-white/20 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex flex-col p-4 md:p-8">
      <div className="max-w-4xl mx-auto w-full">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/" className="glass-button px-4 py-2 flex items-center gap-2 text-sm text-white">
            <BackArrowIcon className="w-4 h-4" />
            Back to Inbox
          </Link>
          
          <button 
            onClick={handleDelete}
            disabled={deleteMessage.isPending}
            className="glass-button px-4 py-2 flex items-center gap-2 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10"
          >
            <TrashIcon className="w-4 h-4" />
            Delete
          </button>
        </div>

        <div className="glass-panel overflow-hidden flex flex-col max-h-[85vh] animate-in fade-in slide-in-from-bottom-4">
          <div className="p-6 border-b border-white/10 bg-black/20 shrink-0">
            <h1 className="text-xl md:text-2xl font-bold text-white mb-4">
              {message.subject || "(No Subject)"}
            </h1>
            
            <div className="flex flex-col gap-2 text-sm">
              <div className="flex items-start gap-4">
                <span className="text-gray-500 w-12 shrink-0">From</span>
                <span className="text-gray-200">
                  {message.fromName ? <span className="text-white font-medium mr-2">{message.fromName}</span> : null}
                  <span className="text-gray-400">&lt;{message.fromAddress}&gt;</span>
                </span>
              </div>
              <div className="flex items-start gap-4">
                <span className="text-gray-500 w-12 shrink-0">To</span>
                <span className="text-gray-400">{message.toAddress}</span>
              </div>
              <div className="flex items-start gap-4">
                <span className="text-gray-500 w-12 shrink-0">Date</span>
                <span className="text-gray-300 font-mono">
                  {format(new Date(message.receivedAt), "PPP 'at' p")}
                </span>
              </div>
            </div>
          </div>

          {message.hasAttachments && message.attachments.length > 0 && (
            <div className="p-4 border-b border-white/10 bg-white/5 flex gap-4 overflow-x-auto shrink-0">
              {message.attachments.map((att, i) => (
                <div key={i} className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-md text-xs font-mono text-gray-300 shrink-0">
                  <AttachmentIcon className="w-4 h-4" />
                  <span>{att.filename || "unknown_attachment"}</span>
                  <span className="text-gray-500 ml-1">({Math.round(att.size / 1024)}kb)</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex-1 overflow-auto bg-white/10 custom-scrollbar p-6">
            {message.bodyHtml ? (
              <iframe 
                srcDoc={`
                  <!DOCTYPE html>
                  <html>
                    <head>
                      <meta charset="utf-8">
                      <style>
                        body { font-family: system-ui, sans-serif; line-height: 1.5; color: #fff; background: transparent; padding: 0; margin: 0; }
                        a { color: #60a5fa; }
                        img { max-width: 100%; height: auto; }
                        pre { background: rgba(255,255,255,0.1); padding: 1em; border-radius: 4px; overflow-x: auto; }
                      </style>
                    </head>
                    <body>${message.bodyHtml}</body>
                  </html>
                `}
                sandbox="allow-same-origin"
                className="w-full min-h-[500px] h-full border-0 bg-transparent rounded-lg"
                title="Email Content"
              />
            ) : (
              <pre className="whitespace-pre-wrap font-sans text-gray-200">
                {message.bodyText || "No content"}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
