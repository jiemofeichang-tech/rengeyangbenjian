module.exports = {
  apps: [
    {
      name: "rengeyangbenjian",
      cwd: "/var/www/rengeyangbenjian",
      script: "npm",
      args: "start",
      env: {
        NODE_ENV: "production",
        PORT: "3210"
      },
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "512M",
      time: true
    }
  ]
};
