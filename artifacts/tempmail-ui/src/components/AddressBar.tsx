import React from "react";
import { CopyIcon, CheckIcon, RefreshIcon, ClockIcon } from "./Icons";

interface AddressBarProps {
  address: string | null;
  expiresAt?: string;
  onRefresh: () => void;
  isLoading?: boolean;
}

export function AddressBar({ address, expiresAt, onRefresh, isLoading }: AddressBarProps) {
  const [copied, setCopied] = React.useState(false);
  const [timeLeft, setTimeLeft] = React.useState<string>("");

  React.useEffect(() => {
    if (!expiresAt) return;

    const updateTimer = () => {
      const now = new Date().getTime();
      const expiry = new Date(expiresAt).getTime();
      const diff = expiry - now;

      if (diff <= 0) {
        setTimeLeft("Expired");
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft(`${hours}h ${minutes}m ${seconds}s`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  const copyToClipboard = async () => {
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy", err);
    }
  };

  return (
    <div className="glass-panel p-6 w-full max-w-3xl mx-auto flex flex-col md:flex-row gap-4 items-center justify-between mb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex-1 w-full relative">
        <label className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-2 block ml-1">
          Your Disposable Inbox
        </label>
        <div className="relative group">
          <input
            type="text"
            readOnly
            value={address || "Generating address..."}
            className="w-full glass-input px-4 py-4 rounded-xl text-lg md:text-xl font-mono cursor-default pr-24 transition-colors"
          />
          <button
            onClick={copyToClipboard}
            disabled={!address}
            className="absolute right-2 top-2 bottom-2 px-4 glass-button flex items-center justify-center text-white"
            title="Copy address"
          >
            {copied ? <CheckIcon className="w-5 h-5 text-green-400" /> : <CopyIcon className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <div className="flex md:flex-col items-center md:items-end justify-between w-full md:w-auto gap-4 md:gap-2 h-full pt-6">
        <div className="flex items-center gap-2 text-sm font-mono text-muted-foreground">
          <ClockIcon className="w-4 h-4" />
          <span>{timeLeft || "..."}</span>
        </div>
        
        <button
          onClick={onRefresh}
          disabled={isLoading || !address}
          className="glass-button px-4 py-2 flex items-center gap-2 text-sm font-medium"
        >
          <RefreshIcon className="w-4 h-4" spin={isLoading} />
          {isLoading ? "Syncing..." : "Refresh"}
        </button>
      </div>
    </div>
  );
}
