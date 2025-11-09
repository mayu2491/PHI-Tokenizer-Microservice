FROM node:22-alpine

WORKDIR /app

COPY package.json tsconfig.json ./
COPY dist ./dist
COPY src ./src
COPY bin ./bin
COPY README.md .
COPY .env.example .

ENV NODE_ENV=production

EXPOSE 3000

CMD ["node", "dist/index.js"]
