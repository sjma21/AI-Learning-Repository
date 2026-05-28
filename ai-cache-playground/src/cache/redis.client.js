import { createClient } from "redis";

const redisClient = createClient({
  url: process.env.REDIS_URL,
});

// Redis connection success
redisClient.on("connect", () => {
  console.log("Redis connecting...");
});

// Redis ready
redisClient.on("ready", () => {
  console.log("Redis ready");
});

// Redis error handling
redisClient.on("error", (error) => {
  console.error(
    "Redis Error:",
    error.message
  );
});

// Redis disconnect
redisClient.on("end", () => {
  console.log("Redis disconnected");
});

// Connect Redis
await redisClient.connect();

export default redisClient;