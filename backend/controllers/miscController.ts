import type { Request, Response } from 'express';
import { asCleanString, isValidEmail } from '../middleware/sanitize.js';
import { repository } from '../services/repository.js';

export async function subscribeNewsletter(req: Request, res: Response): Promise<void> {
  const email = asCleanString(req.body?.email, 160).toLowerCase();
  if (!isValidEmail(email)) {
    res.status(400).json({ message: 'Please enter a valid email address.' });
    return;
  }
  const { alreadySubscribed } = await repository.subscribeNewsletter(email);
  if (alreadySubscribed) {
    res.json({ message: 'You are already subscribed to ShopHere updates.' });
    return;
  }
  res.status(201).json({ message: 'Welcome to ShopHere. Your newsletter subscription is confirmed.' });
}

export async function submitContact(req: Request, res: Response): Promise<void> {
  const name = asCleanString(req.body?.name, 100);
  const email = asCleanString(req.body?.email, 160);
  const subject = asCleanString(req.body?.subject, 160);
  const message = asCleanString(req.body?.message, 2000);

  if (!name || !isValidEmail(email) || !subject || !message) {
    res.status(400).json({ message: 'Please complete all fields with a valid email.' });
    return;
  }

  await repository.saveContactMessage({ name, email, subject, message });
  res.status(201).json({ message: 'Thank you for reaching out. Our concierge team will respond shortly.' });
}
