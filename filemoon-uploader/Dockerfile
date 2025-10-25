FROM node:18-alpine

# * Set working directory
WORKDIR /app

# * Install dependencies
COPY package*.json ./
RUN npm ci --only=production

# * Copy source code
COPY . .

# * Create necessary directories
RUN mkdir -p server/torrents server/uploads server/database logs

# * Expose port
EXPOSE 3001

# * Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3001/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# * Start service
CMD ["npm", "start"]





