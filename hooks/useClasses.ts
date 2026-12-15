"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ClassDetail } from "@/lib/classes";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong.");
  return data as T;
}
const json = (method: string, body?: unknown): RequestInit => ({ method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });

export interface ClassList {
  owned: { id: string; name: string; code: string; memberCount: number }[];
  joined: { id: string; name: string; ownerName: string }[];
}

export const useClasses = () => useQuery({ queryKey: ["classes"], queryFn: () => request<ClassList>("/api/classes") });

export const useClassDetail = (id: string) => useQuery({ queryKey: ["class", id], queryFn: () => request<ClassDetail>(`/api/classes/${id}`), retry: false });

export function useCreateClass() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (name: string) => request<{ class: { id: string } }>("/api/classes", json("POST", { name })), onSuccess: () => qc.invalidateQueries({ queryKey: ["classes"] }) });
}

export function useJoinClass() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (code: string) => request<{ ok: true; class: { name: string } }>("/api/classes/join", json("POST", { code })), onSuccess: () => qc.invalidateQueries({ queryKey: ["classes"] }) });
}

export const previewClass = (code: string) => request<{ class: { name: string; ownerName: string; isOwner: boolean } }>(`/api/classes/join?code=${encodeURIComponent(code)}`);

export function useLeaveClass() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => request(`/api/classes/${id}/membership`, json("DELETE")), onSuccess: () => qc.invalidateQueries({ queryKey: ["classes"] }) });
}

export function useDeleteClass() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => request(`/api/classes/${id}`, json("DELETE")), onSuccess: () => qc.invalidateQueries({ queryKey: ["classes"] }) });
}

export function useRemoveStudent(classId: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (profileId: string) => request(`/api/classes/${classId}/members/${profileId}`, json("DELETE")), onSuccess: () => qc.invalidateQueries({ queryKey: ["class", classId] }) });
}
