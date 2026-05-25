module.exports = {
  apps: [
    {
      name: 'hrms-server',
      script: 'server/dist/index.js',
      cwd: '/home/bulls/publish/hrms',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 5011
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 5011
      },
      // Logs - using relative paths to avoid permission issues
      log_file: './logs/pm2-combined.log',
      out_file: './logs/pm2-out.log',
      error_file: './logs/pm2-error.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      
      // Process management
      watch: false,
      ignore_watch: [
        'node_modules',
        'logs',
        'uploads'
      ],
      
      // Resource limits
      max_memory_restart: '1G',
      
      // Auto restart
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',
      
      // Graceful shutdown
      kill_timeout: 5000,
      
      // Source map support
      source_map_support: true,
      
      // Environment file
      env_file: './.env'
    }
  ]
}; 