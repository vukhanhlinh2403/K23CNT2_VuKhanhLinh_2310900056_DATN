import jwt, { SignOptions } from "jsonwebtoken";
import vklEnvironment from "../config/vklEnvironment";

export interface VklJwtPayload {
  id: number;
  role: "admin" | "customer" | string;
}

export const signToken = (payload: VklJwtPayload): string =>
  jwt.sign(payload, vklEnvironment.jwtSecret, {
    expiresIn: vklEnvironment.jwtExpiresIn as SignOptions["expiresIn"],
  });

export const verifyToken = (token: string): VklJwtPayload =>
  jwt.verify(token, vklEnvironment.jwtSecret) as VklJwtPayload;
