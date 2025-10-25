# * MonsterMunchers Discord Bot - Dockerfile
FROM node:20-alpine

# * Install dependencies for better-sqlite3
RUN apk add --no-cache python3 make g++

# * Create app directory
WORKDIR /app

# * Copy package files
COPY package*.json ./

# * Install dependencies
RUN npm ci --only=production

# * Copy source code
COPY . .

# * Create data directory for database
RUN mkdir -p /app/data

# * Set environment
ENV NODE_ENV=production

# * Run bot
CMD ["node", "src/index.js"]




