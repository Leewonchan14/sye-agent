# sye-agent 운영 이미지 (oracle, arm64). 루트 Dockerfile은 개발용 Postgres라 따로 둔다.
FROM node:24-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# NEXT_PUBLIC_* 값은 빌드할 때 코드에 박힌다.
ARG NEXT_PUBLIC_SITE_URL
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
RUN npm run build

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3210
# 체크아웃한 파일의 권한(umask)과 관계없이 node 사용자가 읽을 수 있게 소유자를 지정한다.
COPY --from=build --chown=node:node /app/package.json /app/package-lock.json /app/next.config.ts ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/.next ./.next
COPY --from=build --chown=node:node /app/public ./public
# 임베딩 모델 캐시 (카카오톡 업로드에서 처음 쓸 때 내려받는다)
RUN mkdir -p node_modules/@huggingface/transformers/.cache \
  && chown node:node node_modules/@huggingface/transformers/.cache
USER node
EXPOSE 3210
CMD ["sh", "-c", "exec node_modules/.bin/next start -H 0.0.0.0 -p ${PORT}"]
