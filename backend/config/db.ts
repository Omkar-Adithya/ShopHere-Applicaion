import crypto from 'node:crypto';
import mongoose from 'mongoose';

// Runtime-safe signing secret: prefers process.env.JWT_SECRET, falls back to an
// ephemeral 256-bit secret generated in memory per server process.
const EPHEMERAL_JWT_SECRET = crypto.randomBytes(32).toString('hex');
const EPHEMERAL_RAZORPAY_TEST_SECRET = crypto.randomBytes(24).toString('hex');

export function getJwtSecret(): string {
  return process.env.JWT_SECRET?.trim() || EPHEMERAL_JWT_SECRET;
}

export function getRazorpayConfig(): { keyId: string; keySecret: string; isLiveCredentials: boolean } {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (keyId && keySecret) {
    return { keyId, keySecret, isLiveCredentials: true };
  }
  return {
    keyId: 'rzp_test_shophere_sandbox',
    keySecret: EPHEMERAL_RAZORPAY_TEST_SECRET,
    isLiveCredentials: false,
  };
}

let mongoConnected = false;

export function isMongoConnected(): boolean {
  return mongoConnected && mongoose.connection.readyState === 1;
}

export async function connectDatabase(): Promise<{ mode: 'mongodb' | 'local-store' }> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    mongoConnected = false;
    return { mode: 'local-store' };
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    mongoConnected = true;
    return { mode: 'mongodb' };
  } catch (err) {
    console.warn('MongoDB connection unavailable, falling back to persistent local store:', (err as Error).message);
    mongoConnected = false;
    return { mode: 'local-store' };
  }
}
