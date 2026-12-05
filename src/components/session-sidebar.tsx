"use client";

import { useEffect, useRef } from "react";

import { useInfiniteQuery } from "@tanstack/react-query";
import {
  Activity,
  CalendarDays,
  CalendarHeart,
  ChevronUp,
  Dices,
  ExternalLink,
  FileText,
  LogOut,
  MapPinned,
  MessageCircle,
  Newspaper,
  Palmtree,
  Settings,
  Upload,
  Wallet,
} from "lucide-react";

import { useRouter } from "next/navigation";

import { Avatar, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { useAuthStore } from "@/lib/auth-store";
import { dayjs } from "@/lib/kst";

const JEJU_URL = "https://jeju.성예은.shop";
const MONITOR_URL = "https://monitor.성예은.shop";

/** Sidebar entry that the current page belongs to. */
export type SidebarNav =
  | "ledger"
  | "calendar"
  | "monitor"
  | "dates"
  | "map"
  | "pick"
  | "search"
  | "instructions"
  | "suggestions"
  | "kakao-chat";

interface Session {
  id: string;
  title: string;
  messageCount: number;
  lastActivity: string;
}

interface Props {
  activeSessionId: string;
  activeNav?: SidebarNav;
  onSelect: (id: string) => void;
}

/** Frequently used in-app features, always visible. */
const APP_NAV = [
  { key: "ledger", href: "/ledger", label: "가계부", icon: Wallet },
  { key: "calendar", href: "/calendar", label: "우리 캘린더", icon: CalendarDays },
  { key: "dates", href: "/dates", label: "데이트 추천", icon: CalendarHeart },
  { key: "map", href: "/map", label: "데이트 지도", icon: MapPinned },
  { key: "pick", href: "/pick", label: "골라 줘", icon: Dices },
  { key: "monitor", href: "/monitor", label: "언론 모니터링", icon: Newspaper },
] as const;

/** Occasionally used chat settings, tucked into the footer menu. */
const SETTINGS_NAV = [
  { key: "instructions", href: "/instructions", label: "지시 사항", icon: FileText },
  { key: "suggestions", href: "/suggestions", label: "추천 질문", icon: MessageCircle },
  { key: "kakao-chat", href: "/kakao-chat", label: "카톡 업로드", icon: Upload },
] as const;

/** Sister sites on other subdomains. */
const EXTERNAL_LINKS = [
  { href: JEJU_URL, label: "제주 여행", icon: Palmtree },
  { href: MONITOR_URL, label: "모니터 사이트", icon: Activity },
] as const;

const SETTINGS_KEYS: readonly string[] = SETTINGS_NAV.map((n) => n.key);

interface MoreMenuProps {
  activeNav?: SidebarNav;
}

/** Footer menu holding chat settings, sister-site links and logout. */
const MoreMenu = ({ activeNav }: MoreMenuProps) => {
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);
  const inSettings = !!activeNav && SETTINGS_KEYS.includes(activeNav);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<SidebarMenuButton isActive={inSettings} />}>
        <Settings />
        <span>설정 · 더보기</span>
        <ChevronUp className="ml-auto" />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start">
        <DropdownMenuGroup>
          <DropdownMenuLabel>채팅 설정</DropdownMenuLabel>
          {SETTINGS_NAV.map(({ key, href, label, icon: Icon }) => (
            <DropdownMenuItem
              key={key}
              onClick={() => router.push(href)}
              className={activeNav === key ? "bg-accent text-accent-foreground" : ""}
            >
              <Icon />
              {label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>바로가기</DropdownMenuLabel>
          {EXTERNAL_LINKS.map(({ href, label, icon: Icon }) => (
            <DropdownMenuItem key={href} render={<a href={href} />}>
              <Icon />
              <span className="flex-1">{label}</span>
              <ExternalLink className="text-muted-soft" />
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={logout}>
          <LogOut />
          로그아웃
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export const SessionSidebar = ({ activeSessionId, activeNav, onSelect }: Props) => {
  const tk = useAuthStore((s) => s.token);
  const router = useRouter();
  const sentinelRef = useRef<HTMLDivElement>(null);

  const {
    data,
    isLoading: loading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["sessions"],
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams();
      if (pageParam) params.set("cursor", pageParam);
      const r = await fetch(`/api/sessions?${params}`, {
        headers: { "x-auth-token": tk },
      });
      const d = await r.json();
      return d as { sessions: Session[]; nextCursor: string | null };
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    staleTime: 10_000,
  });

  const sessions = data?.pages.flatMap((p) => p.sessions) ?? [];

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <Sidebar variant="inset" collapsible="offcanvas">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              className="h-auto p-1.5"
              tooltip="하치와레 메이트"
              onClick={() => router.push("/")}
            >
              <Avatar size="sm">
                <AvatarImage src="/munjackgui.png" alt="하치와레" />
              </Avatar>
              <div className="grid flex-1 text-left leading-tight">
                <span className="truncate text-sm font-semibold">하치와레 메이트</span>
                <span className="truncate text-xs text-muted-foreground">
                  개인 AI 메이트
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="overflow-hidden">
        <SidebarGroup>
          <SidebarGroupLabel>메뉴</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {APP_NAV.map(({ key, href, label, icon: Icon }) => (
                <SidebarMenuItem key={key}>
                  <SidebarMenuButton
                    isActive={activeNav === key}
                    tooltip={label}
                    onClick={() => router.push(href)}
                  >
                    <Icon />
                    <span>{label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup className="min-h-0 flex-1">
          <SidebarGroupLabel>최근 대화</SidebarGroupLabel>
          <SidebarGroupContent className="min-h-0 flex-1 [scrollbar-width:thin] overflow-y-auto pr-1.5 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-sidebar-border">
            {loading && (
              <div className="px-2 py-2 text-xs text-sidebar-foreground/60">
                불러오는 중…
              </div>
            )}
            {!loading && !sessions.length && (
              <div className="px-2 py-2 text-xs text-sidebar-foreground/60">
                아직 채팅이 없습니다
              </div>
            )}
            <SidebarMenu>
              {sessions.map((s) => (
                <SidebarMenuItem key={s.id}>
                  <SidebarMenuButton
                    isActive={s.id === activeSessionId}
                    tooltip={s.title}
                    className="pr-1"
                    onClick={() => onSelect(s.id)}
                  >
                    <span className="flex-1 truncate">{s.title}</span>
                    <span className="shrink-0 text-[11px] text-sidebar-foreground/60 tabular-nums">
                      {dayjs(s.lastActivity).fromNow()}
                    </span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
            {/* Infinite scroll sentinel */}
            <div ref={sentinelRef} className="h-px" />
            {isFetchingNextPage && (
              <div className="px-2 py-3 text-center text-xs text-sidebar-foreground/60">
                불러오는 중…
              </div>
            )}
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <MoreMenu activeNav={activeNav} />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
};
