FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
COPY common/package*.json ./common/
COPY gateway/package*.json ./gateway/

RUN npm install

COPY common/ ./common/
COPY gateway/ ./gateway/

RUN npm run build -w @brisq/common

WORKDIR /app/gateway

RUN npm run build

ENV NODE_ENV=production

EXPOSE 3000

CMD ["npm", "start"]
