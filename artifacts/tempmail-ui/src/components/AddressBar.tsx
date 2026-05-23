import React from "react";
import { CopyIcon, CheckIcon, RefreshIcon, ClockIcon, ShuffleIcon } from "./Icons";

interface AddressBarProps {
  address: string | null;
  expiresAt?: string;
  onRefresh: () => void;
  onNew: () => void;
  isLoading?: boolean;
  isGenerating?: boolean;
}

export function AddressBar({ address, expiresAt, onRefresh, onNew, isLoading, isGenerating }: AddressBarProps) {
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
    } catch {
      // ignore
    }
  };

  return (
    <div className="glass-panel p-6 w-full max-w-3xl mx-auto flex flex-col gap-4 mb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <label className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
          Your Disposable Inbox
        </label>
        <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
          <ClockIcon className="w-3.5 h-3.5" />
          <span>{timeLeft || "..."}</span>
        </div>
      </div>

      <div className="relative group">
        <input
          type="text"
          readOnly
          value={address || "Generating address..."}
          className="w-full glass-input px-4 py-4 rounded-xl text-lg md:text-xl font-mono cursor-default pr-14 transition-colors"
        />
        <button
          onClick={copyToClipboard}
          disabled={!address}
          className="absolute right-2 top-2 bottom-2 px-3 glass-button flex items-center justify-center text-white"
          title="Copy address"
        >
          {copied ? <CheckIcon className="w-4 h-4 text-green-400" /> : <CopyIcon className="w-4 h-4" />}
        </button>
      </div>

      <div className="flex items-center gap-3 justify-end">
        <button
          onClick={onNew}
          disabled={isGenerating || !address}
          className="glass-button px-4 py-2 flex items-center gap-2 text-sm font-medium"
          title="Generate a new address"
        >
          <ShuffleIcon className={`w-4 h-4 ${isGenerating ? "animate-spin" : ""}`} />
          {isGenerating ? "Generating..." : "New Address"}
        </button>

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
