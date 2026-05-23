import { useState, useEffect } from "react";
import { useCreateMailbox, useGetMailbox, useListMessages } from "@workspace/api-client-react";

export function useMailbox() {
  const [address, setAddress] = useState<string | null>(() => {
    return localStorage.getItem("tempmail_address");
  });

  const createMailbox = useCreateMailbox();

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
    // If we have an address but it returned an error (likely deleted/expired), clear it
    if (isMailboxError) {
      setAddress(null);
      localStorage.removeItem("tempmail_address");
    }
  }, [isMailboxError]);

  useEffect(() => {
    if (!address && !createMailbox.isPending) {
      createMailbox.mutate(
        {}, 
        {
          onSuccess: (data) => {
            setAddress(data.address);
            localStorage.setItem("tempmail_address", data.address);
          }
        }
      );
    }
  }, [address, createMailbox.isPending, createMailbox.mutate]);

  return {
    address,
    mailbox,
    messages: messagesData?.messages || [],
    isInitializing: !address || (isMailboxLoading && !mailbox),
    isLoading: isMailboxLoading || isMessagesLoading,
    refresh: () => {
      if (address) {
        refetchMailbox();
        refetchMessages();
      }
    },
    clearAddress: () => {
      setAddress(null);
      localStorage.removeItem("tempmail_address");
    }
  };
}
