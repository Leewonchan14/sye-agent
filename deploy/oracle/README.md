# oracle 배포

앱(`sye-prod-app`, 3210)과 Postgres(`sye-prod-db`, 127.0.0.1과 172.17.0.1의 5462)를 compose로 띄운다. 외부 접속은 Caddy(`~/caddy-public`)만 받는다.

## 환경변수 (저장소 루트, 권한 600, 커밋 금지)

- `.env.db`: `POSTGRES_USER`, `POSTGRES_DB`, `POSTGRES_PASSWORD`
- `.env.app`: `SITE_PASSWORD`, `DATABASE_URL`(`postgres://...@db:5432/sye`), `HERMES_API_URL`(`http://172.17.0.1:8642/p/hachi`), `HERMES_API_KEY`, `MONITOR_INGEST_KEY`, `MONITOR_CALLBACK_ORIGIN`(`http://172.17.0.1:3210`)

## 배포

```bash
deploy/oracle/deploy.sh            # origin/main
deploy/oracle/deploy.sh <커밋>     # 특정 커밋 (되돌릴 때도)
```

## Caddy

로그인 시도 제한이 접속 IP를 쓰므로 `X-Real-IP`를 반드시 덮어쓴다. 빼면 요청자가 헤더를 위조해 제한을 피할 수 있다.

```caddyfile
xn--oj4bo2g00a.wonchan.kr {
	reverse_proxy 127.0.0.1:3210 {
		header_up X-Real-IP {remote_host}
		flush_interval -1
	}
}
```
