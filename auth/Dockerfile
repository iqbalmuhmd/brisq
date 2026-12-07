FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
COPY common/package*.json ./common/
COPY auth/package*.json ./auth/

RUN npm install

COPY common/ ./common/
COPY auth/ ./auth/

RUN npm run build -w @brisq/common

WORKDIR /app/auth

RUN npx prisma generate
RUN npm run build

ENV NODE_ENV=production

EXPOSE 3001

CMD ["sh", "-c", "npm run migrate && exec npm start"]