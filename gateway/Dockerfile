FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
COPY common/package*.json ./common/
COPY gateway/package*.json ./gateway/

RUN npm install

COPY common/ ./common/
COPY gateway/ ./gateway/

RUN npm run build -w @brisq/common
RUN npm run build -w gateway

WORKDIR /app/gateway

EXPOSE 3000

CMD ["npm", "run", "dev"]
