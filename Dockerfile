FROM node:22-slim AS build

WORKDIR /app

RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:22-slim

WORKDIR /app

RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && apt-get purge -y python3 make g++ && apt-get autoremove -y

COPY --from=build /app/build ./build
COPY --from=build /app/server.js ./server.js

RUN mkdir -p /app/db

VOLUME /app/db

ENV PORT=3000
EXPOSE 3000

CMD ["node", "server.js"]
