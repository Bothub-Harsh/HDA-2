module.exports = {
  apps: [
    {
      name: 'kova-api',
      script: './src/server.js',
      cwd: '/var/www/kova/backend',
      instances: 'max',
      exec_mode: 'cluster',
      env_production: {
        NODE_ENV: 'production',
        PORT: 5050,
      },
      max_memory_restart: '512M',
      merge_logs: true,
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      out_file: '/var/log/kova/api-out.log',
      error_file: '/var/log/kova/api-err.log',
      listen_timeout: 8000,
      kill_timeout: 5000,
    },
  ],
};
