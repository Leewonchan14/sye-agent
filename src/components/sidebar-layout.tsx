"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, SquarePen } from "lucide-react";

import { useCallback, useEffect, useRef } from "react";

import { usePathname, useRouter } from "next/navigation";

import { PasswordGate } from "@/components/password-gate";
import { type SidebarNav, SessionSidebar } from "@/components/session-sidebar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAuthStore } from "@/lib/auth-store";

interface Props {
  children: React.ReactNode;
  /** Highlight this session in the sidebar. Empty string for search page. */
  activeSessionId?: string;
  /** Highlight a non-chat nav item in the sidebar. */
  activeNav?: SidebarNav;
  /** Custom loading state */
  loading?: React.ReactNode;
}

const PAGE_TITLES: Record<string, string> = {
  "/": "하치와레 메이트",
  "/ledger": "가계부",
  "/calendar": "우리 캘린더",
  "/calendar/diary": "하루 기록",
  "/dates": "데이트 추천",
  "/map": "데이트 지도",
  "/pick": "골라 줘",
  "/monitor": "언론 모니터링",
  "/search": "대화 검색",
  "/instructions": "지시 사항",
  "/suggestions": "추천 질문",
  "/kakao-chat": "카톡 업로드",
  "/mock-rendering": "렌더 미리보기",
};

/** 프리미티브가 쓴 쿠키(sidebar_state)를 새로고침 뒤에 복원한다. */
const RestoreSidebarState = () => {
  const { setOpen } = useSidebar();
  const restored = useRef(false);

  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    const match = document.cookie.match(/(?:^|;\s*)sidebar_state=(true|false)/);
    if (match) setOpen(match[1] === "true");
  }, [setOpen]);

  return null;
};

/**
 * Shared layout that wraps any page with:
 * 1. Auth validation (PasswordGate)
 * 2. shadcn sidebar (Sidebar + SidebarInset)
 * 3. Page header with sidebar trigger, title and chat actions
 */
export const SidebarLayout = ({
  children,
  activeSessionId = "",
  activeNav,
  loading,
}: Props) => {
  const router = useRouter();
  const pathname = usePathname();

  const token = useAuthStore((s) => s.token);
  const queryClient = useQueryClient();

  const {
    data: isValid,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["auth-validate", token ?? ""],
    queryFn: async () => {
      if (!token) {
        const { promise, resolve } = Promise.withResolvers<boolean>();
        setTimeout(() => resolve(false), 3000);
        return promise;
      }
      const r = await fetch("/api/auth", {
        headers: { "x-auth-token": token },
      });
      const d = await r.json();
      return d.valid === true;
    },
    retry: 1,
    staleTime: 0,
  });

  const onNew = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["sessions"] });
    router.push("/");
  }, [router, queryClient]);

  const onSelect = useCallback(
    (id: string) => {
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
      router.push(`/${id}`);
    },
    [router, queryClient]
  );

  if (isLoading) {
    return (
      <div
        className="flex min-h-dvh flex-col"
        style={{ backgroundColor: "var(--color-canvas)" }}
      >
        {loading}
      </div>
    );
  }

  if (!token || isValid === false || isError) {
    return <PasswordGate onSuccess={() => {}} />;
  }

  const title =
    PAGE_TITLES[pathname] ??
    (activeSessionId && pathname === `/${activeSessionId}` ? "대화" : "하치와레 메이트");

  return (
    <SidebarProvider defaultOpen className="h-dvh overflow-hidden">
      <RestoreSidebarState />
      <SessionSidebar
        activeSessionId={activeSessionId}
        activeNav={activeNav}
        onSelect={onSelect}
      />
      <SidebarInset className="min-w-0 overflow-hidden md:border md:border-sidebar-border">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-4 lg:px-6">
          <SidebarTrigger className="-ml-1" />
          <Separator
            orientation="vertical"
            className="mx-2 data-vertical:h-4 data-vertical:self-center"
          />
          <h1 className="min-w-0 truncate text-base font-medium">{title}</h1>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="대화 검색"
              title="대화 검색"
              onClick={() => router.push("/search")}
            >
              <Search />
            </Button>
            <Button variant="ghost" size="sm" onClick={onNew}>
              <SquarePen />
              <span className="hidden md:inline">새 채팅</span>
            </Button>
          </div>
        </header>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
};
