FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
COPY common/package*.json ./common/
COPY publisher/package*.json ./publisher/

RUN npm install

COPY common/ ./common/
COPY publisher/ ./publisher/

RUN npm run build -w @brisq/common

WORKDIR /app/publisher

RUN npm run build

ENV NODE_ENV=production

CMD ["npm", "start"]