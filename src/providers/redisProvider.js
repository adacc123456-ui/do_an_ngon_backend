import Redis from "ioredis";
import { env } from "~/config/environment";

let redisClientInstance = null;

const getRedisClient = () => {
  if (!redisClientInstance) {
    redisClientInstance = new Redis(env.REDIS_HOST);
    console.log("Redis connected");
    redisClientInstance.on("error", (err) => {
      console.error("Redis error:", err);
    });
  }
  return redisClientInstance;
};

const setValue = async (key, value, expire) => {
  const redisClient = getRedisClient();
  if (expire) {
    await redisClient.set(key, value, "EX", expire);
  } else {
    await redisClient.set(key, value);
  }
};

const getValue = async (key) => {
  const redisClient = getRedisClient();
  const value = await redisClient.get(key);
  return value;
};

const deleteValue = async (key) => {
  const redisClient = getRedisClient();
  await redisClient.del(key);
};

export const RedisClient = {
  getRedisClient,
  setValue,
  getValue,
  deleteValue
};
