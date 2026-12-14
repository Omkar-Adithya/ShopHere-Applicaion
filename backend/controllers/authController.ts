import bcrypt from 'bcryptjs';
import type { Response } from 'express';
import {
  clearAuthCookie,
  constantTimeMatch,
  extractOptionalAuthUser,
  setAuthCookie,
  signToken,
  type AuthenticatedRequest,
} from '../middleware/auth.js';
import { asCleanString, isValidEmail } from '../middleware/sanitize.js';
import { repository, type UserRecord } from '../services/repository.js';

function publicUser(user: UserRecord) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    addresses: user.addresses || [],
    createdAt: user.createdAt,
  };
}

export async function register(req: AuthenticatedRequest, res: Response): Promise<void> {
  const name = asCleanString(req.body?.name, 100);
  const email = asCleanString(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const phone = asCleanString(req.body?.phone, 30);

  if (!name || name.length < 2) {
    res.status(400).json({ message: 'Please enter your full name (at least 2 characters).' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ message: 'Please enter a valid email address.' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    return;
  }

  const existing = await repository.findUserByEmail(email);
  if (existing) {
    res.status(409).json({ message: 'An account with this email already exists.' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await repository.createUser({
    name,
    email,
    password: passwordHash,
    phone,
    role: 'customer',
  });

  const token = signToken({ userId: user._id, role: user.role });
  setAuthCookie(req, res, token);
  res.status(201).json({ user: publicUser(user), token });
}

export async function login(req: AuthenticatedRequest, res: Response): Promise<void> {
  const email = asCleanString(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email) || !password) {
    res.status(400).json({ message: 'Email and password are required.' });
    return;
  }

  // Check if configured environment admin credentials match
  const envAdminPass = process.env.ADMIN_PASSWORD?.trim();
  const envAdminEmail = (process.env.ADMIN_EMAIL?.trim() || 'admin@shophere.com').toLowerCase();

  if (envAdminPass && email === envAdminEmail) {
    if (!constantTimeMatch(password, envAdminPass)) {
      res.status(401).json({ message: 'Invalid email or password.' });
      return;
    }
    let adminUser = await repository.findUserByEmail(envAdminEmail);
    const passwordHash = await bcrypt.hash(envAdminPass, 10);
    if (!adminUser) {
      adminUser = await repository.createUser({
        name: 'Store Administrator',
        email: envAdminEmail,
        password: passwordHash,
        role: 'admin',
      });
    } else if (adminUser.role !== 'admin') {
      adminUser = (await repository.updateUser(adminUser._id, { role: 'admin', password: passwordHash }))!;
    }
    const token = signToken({ userId: adminUser._id, role: 'admin' });
    setAuthCookie(req, res, token);
    res.json({ user: publicUser(adminUser), token });
    return;
  }

  const user = await repository.findUserByEmail(email);
  if (!user) {
    res.status(401).json({ message: 'Invalid email or password.' });
    return;
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    res.status(401).json({ message: 'Invalid email or password.' });
    return;
  }

  const token = signToken({ userId: user._id, role: user.role });
  setAuthCookie(req, res, token);
  res.json({ user: publicUser(user), token });
}

export async function getSession(req: AuthenticatedRequest, res: Response): Promise<void> {
  const user = await extractOptionalAuthUser(req);
  if (!user) {
    res.json({ authenticated: false, user: null, token: null });
    return;
  }
  const refreshedToken = signToken({ userId: user._id, role: user.role });
  res.json({ authenticated: true, user: publicUser(user), token: refreshedToken });
}

export async function getMe(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ message: 'Not authenticated.' });
    return;
  }
  const refreshedToken = signToken({ userId: req.user._id, role: req.user.role });
  res.json({ user: publicUser(req.user), token: refreshedToken });
}

export async function logout(req: AuthenticatedRequest, res: Response): Promise<void> {
  clearAuthCookie(req, res);
  res.json({ message: 'Signed out successfully.' });
}

export async function getAdminStatus(_req: AuthenticatedRequest, res: Response): Promise<void> {
  const hasAdmin = await repository.hasAnyAdmin();
  const envAdminConfigured = Boolean(process.env.ADMIN_PASSWORD?.trim());
  res.json({ hasAdmin, envAdminConfigured });
}

export async function claimAdmin(req: AuthenticatedRequest, res: Response): Promise<void> {
  const envAdminConfigured = Boolean(process.env.ADMIN_PASSWORD?.trim());
  if (envAdminConfigured) {
    res.status(409).json({
      message: 'Admin credentials are already configured via environment variables.',
    });
    return;
  }

  const hasAdmin = await repository.hasAnyAdmin();
  if (hasAdmin) {
    res.status(409).json({
      message: 'An administrator account has already been claimed. Please sign in.',
    });
    return;
  }

  const name = asCleanString(req.body?.name, 100);
  const email = asCleanString(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!name || name.length < 2) {
    res.status(400).json({ message: 'Administrator name is required.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ message: 'Please enter a valid administrator email.' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ message: 'Admin password must be at least 8 characters long.' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const existing = await repository.findUserByEmail(email);
  let adminUser: UserRecord;
  if (existing) {
    adminUser = (await repository.updateUser(existing._id, {
      name,
      password: passwordHash,
      role: 'admin',
    }))!;
  } else {
    adminUser = await repository.createUser({
      name,
      email,
      password: passwordHash,
      role: 'admin',
    });
  }

  const token = signToken({ userId: adminUser._id, role: 'admin' });
  setAuthCookie(req, res, token);
  res.status(201).json({ user: publicUser(adminUser), token });
}

export async function updateProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ message: 'Authentication required.' });
    return;
  }
  const name = asCleanString(req.body?.name, 100);
  const phone = asCleanString(req.body?.phone, 30);

  if (!name || name.length < 2) {
    res.status(400).json({ message: 'Name must be at least 2 characters.' });
    return;
  }

  const updated = await repository.updateUser(req.user._id, { name, phone });
  if (!updated) {
    res.status(404).json({ message: 'User not found.' });
    return;
  }
  res.json({ user: publicUser(updated) });
}

export async function changePassword(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ message: 'Authentication required.' });
    return;
  }
  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

  if (!currentPassword || newPassword.length < 6) {
    res.status(400).json({
      message: 'Please provide your current password and a new password of at least 6 characters.',
    });
    return;
  }

  const isMatch = await bcrypt.compare(currentPassword, req.user.password);
  if (!isMatch) {
    res.status(400).json({ message: 'Current password is incorrect.' });
    return;
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await repository.updateUser(req.user._id, { password: passwordHash });
  res.json({ message: 'Password updated successfully.' });
}

export async function updateAddresses(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ message: 'Authentication required.' });
    return;
  }

  const rawAddresses = Array.isArray(req.body?.addresses) ? req.body.addresses : null;
  if (!rawAddresses) {
    res.status(400).json({ message: 'Addresses array is required.' });
    return;
  }

  const cleanAddresses = rawAddresses.slice(0, 10).map((addr: Record<string, unknown>, idx: number) => ({
    _id: typeof addr._id === 'string' ? addr._id : undefined,
    label: asCleanString(addr.label, 40) || 'Home',
    fullName: asCleanString(addr.fullName, 100),
    phone: asCleanString(addr.phone, 30),
    street: asCleanString(addr.street, 200),
    city: asCleanString(addr.city, 80),
    state: asCleanString(addr.state, 80),
    postalCode: asCleanString(addr.postalCode, 20),
    country: asCleanString(addr.country, 80) || 'United States',
    isDefault: Boolean(addr.isDefault) || idx === 0,
  }));

  for (const addr of cleanAddresses) {
    if (!addr.fullName || !addr.phone || !addr.street || !addr.city || !addr.state || !addr.postalCode) {
      res.status(400).json({ message: 'All address fields are required.' });
      return;
    }
  }

  const updated = await repository.updateUser(req.user._id, { addresses: cleanAddresses });
  res.json({ user: publicUser(updated!) });
}
