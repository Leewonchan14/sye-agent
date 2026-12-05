"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import Image from "next/image";

import { Eye, EyeOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { useAuthStore } from "@/lib/auth-store";

interface PasswordGateProps {
  onSuccess: () => void;
}

export const PasswordGate = ({ onSuccess }: PasswordGateProps) => {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isShaking, setIsShaking] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const login = useAuthStore((s) => s.login);
  const inputRef = useRef<HTMLInputElement>(null);

  /**
   * Bitwarden(및 브라우저 자동완성)은 `element.value = ...` 로 값을 직접 대입한 뒤
   * input/change 이벤트를 발생시킨다. React의 value tracker가 그 대입을 이미 흡수해
   * onChange가 호출되지 않으므로, 네이티브 이벤트에서 DOM 값을 상태로 동기화한다.
   */
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;

    const syncValue = () => setPassword(input.value);

    input.addEventListener("input", syncValue);
    input.addEventListener("change", syncValue);
    return () => {
      input.removeEventListener("input", syncValue);
      input.removeEventListener("change", syncValue);
    };
  }, []);

  const handleSubmit = useCallback(
    async (e?: React.SyntheticEvent) => {
      e?.preventDefault();
      // 자동완성으로 채워진 값은 DOM이 원본이므로 제출 시점의 DOM 값을 신뢰한다.
      const value = inputRef.current?.value ?? password;
      if (!value.trim()) return;

      setIsLoading(true);
      setError("");

      try {
        const res = await fetch("/api/auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: value }),
        });

        const data = await res.json();

        if (data.success) {
          login(data.token);
          onSuccess();
        } else {
          setError(data.error || "비밀번호가 틀렸습니다.");
          setIsShaking(true);
          setTimeout(() => setIsShaking(false), 500);
          setPassword("");
          inputRef.current?.focus();
        }
      } catch {
        setError("서버에 연결할 수 없습니다.");
        setIsShaking(true);
        setTimeout(() => setIsShaking(false), 500);
      } finally {
        setIsLoading(false);
      }
    },
    [password, onSuccess, login]
  );

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="border-b border-hairline">
        <div className="mx-auto flex h-14 w-full max-w-4xl items-center gap-3 px-4">
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-ink">하치와레 메이트</span>
            <span className="text-xs text-muted-foreground">개인 AI 메이트</span>
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <form
          onSubmit={handleSubmit}
          className={`flex w-full max-w-[420px] flex-col items-center gap-5 rounded-xl border border-hairline bg-surface p-6 shadow-sm ${
            isShaking && "animate-shake"
          }`}
        >
          <Image
            src="/munjackgui.png"
            alt="munjackgu"
            width={80}
            height={80}
            className="rounded-full border-2 border-primary"
            priority
          />

          <h1 className="text-lg font-medium text-ink">하치와레 메이트</h1>

          <p className="text-center text-xs leading-relaxed text-muted-foreground">
            알고 있어?〜 100일케이크 밑판에 적힌 문구…
            <br />
            그게 힌트…라는 거야!?
            <br />
            띄워쓰기 없이, 느낌표 없이 입력하는 거야…!
          </p>

          <div className="w-full space-y-3">
            <InputGroup className="border-primary! has-[[data-slot=input-group-control]:focus-visible]:ring-0">
              <InputGroupInput
                ref={inputRef}
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="비밀번호"
                aria-label="비밀번호"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                className="text-center tracking-widest"
                autoFocus
              />

              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  size="icon-xs"
                  onClick={() => setShowPassword((visible) => !visible)}
                  disabled={isLoading}
                  aria-label={showPassword ? "비밀번호 숨기기" : "비밀번호 보기"}
                  className="text-muted-foreground"
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>

            <Button
              type="submit"
              className="w-full border border-primary"
              disabled={isLoading || !password.trim()}
            >
              {isLoading ? "확인 중..." : "입장하기"}
            </Button>
          </div>

          {error && <p className="text-sm font-medium text-destructive">{error}</p>}
        </form>
      </main>
    </div>
  );
};
