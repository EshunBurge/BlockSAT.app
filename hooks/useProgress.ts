"use client";

import { useQuery } from "@tanstack/react-query";
import type { ProgressDTO } from "@/lib/progress";

export function useProgress() {
  return useQuery({
    queryKey: ["progress"],
    queryFn: async (): Promise<ProgressDTO> => {
      const res = await fetch(`/api/progress?tz=${new Date().getTimezoneOffset()}`);
      if (!res.ok) throw new Error("Could not load progress.");
      return res.json();
    },
  });
}
