// src/config/proxy.ts
export interface ProxyConfig {
  host: string;
  port: number;
  auth?: {
    username: string;
    password: string;
  };
}

// Add these to your .env file:
// PROXY_HOST=your-proxy-host
// PROXY_PORT=your-proxy-port
// PROXY_USERNAME=your-username
// PROXY_PASSWORD=your-password

export const getProxyConfig = (): ProxyConfig | undefined => {
  if (process.env.PROXY_HOST && process.env.PROXY_PORT) {
    return {
      host: process.env.PROXY_HOST,
      port: parseInt(process.env.PROXY_PORT),
      auth: process.env.PROXY_USERNAME && process.env.PROXY_PASSWORD ? {
        username: process.env.PROXY_USERNAME,
        password: process.env.PROXY_PASSWORD
      } : undefined
    };
  }
  return undefined;
};
