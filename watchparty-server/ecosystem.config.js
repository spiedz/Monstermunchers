module.exports = {
  apps: [{
    name: 'watchparty-server',
    script: 'server.js',
    instances: 1,
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3002
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 3002,
      ALLOWED_ORIGINS: 'https://monstermunchers.club,http://localhost:3000',
      DATABASE_PATH: './data/watchparty.db',
      MAX_ROOMS: '1000',
      MAX_PARTICIPANTS_PER_ROOM: '10',
      ROOM_CLEANUP_INTERVAL: '300000',
      MAX_MESSAGE_HISTORY: '100',
      MESSAGE_RATE_LIMIT: '10'
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true,
    max_memory_restart: '1G',
    node_args: '--max-old-space-size=1024'
  }]
};