"use client";

import { useEffect, useRef } from "react";
import { useOnlineStatus } from "@/lib/useOnlineStatus";
import { useToast } from "@/components/ToastProvider"; // نفس مكان useToast عندك

export default function NetworkWatcher() {
  const online = useOnlineStatus();
  const { toast } = useToast();

  const first = useRef(true);
  const last = useRef<boolean>(online);

  useEffect(() => {
    // ما نطلعش toast أول render
    if (first.current) {
      first.current = false;
      last.current = online;
      return;
    }

    if (online !== last.current) {
      last.current = online;

      if (!online) {
        toast({
          type: "error",
          message: "You are offline. Actions are disabled until connection returns.",
        });
      } else {
        toast({
          type: "success",
          message: "Back online ✅",
        });
      }
    }
  }, [online, toast]);

  return null;
}