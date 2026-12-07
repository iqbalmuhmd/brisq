FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
COPY common/package*.json ./common/
COPY asset/package*.json ./asset/

RUN npm install

COPY common/ ./common/
COPY asset/ ./asset/

RUN npm run build -w @brisq/common

WORKDIR /app/asset

RUN npm run build

ENV NODE_ENV=production

EXPOSE 3003

CMD ["npm", "start"]
