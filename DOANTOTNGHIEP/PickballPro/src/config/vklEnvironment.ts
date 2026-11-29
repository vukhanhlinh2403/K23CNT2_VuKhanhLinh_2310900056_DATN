import crypto from "node:crypto";
import dotenv from "dotenv";

dotenv.config();

const runtimeFallbackSecret = crypto.randomBytes(32).toString("hex");

export const vklEnvironment = {
  port: Number(process.env.PORT ?? 5000),
  nodeEnv: process.env.NODE_ENV ?? "development",
  dbHost: process.env.DB_HOST ?? "localhost",
  dbPort: Number(process.env.DB_PORT ?? 3306),
  dbUser: process.env.DB_USER ?? "root",
  dbName: process.env.DB_NAME ?? "vkl_pickleballpro_db",
  jwtSecret: process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32
    ? process.env.JWT_SECRET
    : runtimeFallbackSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "1d",
  corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:5173,http://localhost:3000",
};

export default vklEnvironment;
