FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
COPY common/package*.json ./common/
COPY post/package*.json ./post/

RUN npm install

COPY common/ ./common/
COPY post/ ./post/

RUN npm run build -w @brisq/common

WORKDIR /app/post

RUN npx prisma generate
RUN npm run build

ENV NODE_ENV=production

EXPOSE 3002

CMD ["sh", "-c", "npm run migrate && exec npm start"]