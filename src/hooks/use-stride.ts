"use client";

import { useStrideContext } from "@/components/providers/stride-provider";

export function useStride() {
  return useStrideContext();
}
