import { useState, useEffect, useRef } from "react";
import { useCreateMailbox, useGetMailbox, useListMessages, useDeleteMailbox } from "@workspace/api-client-react";

function getStoredAddress(): string | null {
  const stored = localStorage.getItem("tempmail_address");
  if (!stored) return null;
  const domain = stored.split("@")[1] ?? "";
  if (domain.endsWith(".local") || domain === "") {
    localStorage.removeItem("tempmail_address");
    return null;
  }
  return stored;
}

export function useMailbox() {
  const [address, setAddress] = useState<string | null>(() => getStoredAddress());
  const [isGenerating, setIsGenerating] = useState(false);
  const creatingRef = useRef(false);

  const createMailbox = useCreateMailbox();
  const deleteMailbox = useDeleteMailbox();

  const { data: mailbox, isLoading: isMailboxLoading, refetch: refetchMailbox, isError: isMailboxError } = useGetMailbox(
    address || "",
    { query: { enabled: !!address, retry: false } }
  );

  const { data: messagesData, isLoading: isMessagesLoading, refetch: refetchMessages } = useListMessages(
    address || "",
    {},
    { query: { enabled: !!address, refetchInterval: 10000 } }
  );

  useEffect(() => {
    if (isMailboxError) {
      setAddress(null);
      localStorage.removeItem("tempmail_address");
    }
  }, [isMailboxError]);

  useEffect(() => {
    if (!address && !creatingRef.current) {
      creatingRef.current = true;
      createMailbox.mutate(
        {},
        {
          onSuccess: (data) => {
            setAddress(data.address);
            localStorage.setItem("tempmail_address", data.address);
            creatingRef.current = false;
          },
          onError: () => {
            creatingRef.current = false;
          }
        }
      );
    }
  }, [address]);

  const generateNew = () => {
    if (isGenerating) return;
    setIsGenerating(true);
    const old = address;

    createMailbox.mutate(
      {},
      {
        onSuccess: (data) => {
          setAddress(data.address);
          localStorage.setItem("tempmail_address", data.address);
          setIsGenerating(false);
          if (old) {
            deleteMailbox.mutate({ address: old });
          }
        },
        onError: () => {
          setIsGenerating(false);
        }
      }
    );
  };

  return {
    address,
    mailbox,
    messages: messagesData?.messages || [],
    isInitializing: !address || (isMailboxLoading && !mailbox),
    isLoading: isMailboxLoading || isMessagesLoading,
    isGenerating,
    refresh: () => {
      if (address) {
        refetchMailbox();
        refetchMessages();
      }
    },
    generateNew,
    clearAddress: () => {
      setAddress(null);
      localStorage.removeItem("tempmail_address");
    }
  };
}
