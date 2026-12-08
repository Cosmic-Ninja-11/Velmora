import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
  DEFAULT_CATEGORIES,
  DEMO_COUPONS,
  INITIAL_CUSTOMERS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
  INITIAL_SELLERS,
  INITIAL_USER_PROFILE,
} from './src/data/products.ts';
import type {
  CustomerRecord,
  DemoOrder,
  LocalSeller,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductReview,
  ProductVisualKey,
} from './src/types/marketplace.ts';
import {
  constantTimeEqualText,
  createRateLimiter,
  extractBearerToken,
  hashSecret,
  revokeToken,
  sanitizeSafeImageUrl,
  sanitizeText,
  signBearerToken,
  stripDangerousKeys,
  verifyBearerToken,
  verifySecretHash,
} from './server/security.ts';
import type { SessionTokenPayload } from './server/security.ts';

interface ServerUserRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  authProvider: 'google' | 'email';
  passwordHash?: string;
  verified: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
  verificationBadgeId: string;
  verifiedAt: string;
  joinedAt: string;
  sellerId?: string;
}

interface OtpChallenge {
  codeHash: string;
  channel: 'email' | 'phone';
  target: string;
  expiresAt: number;
  attempts: number;
}

interface AuthenticatedRequest extends Request {
  auth?: SessionTokenPayload;
}

const VALID_ORDER_STATUSES: OrderStatus[] = [
  'Confirmed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const VALID_VISUAL_KEYS: ProductVisualKey[] = [
  'headphones',
  'keyboard',
  'webcam',
  'ssd',
  'overshirt',
  'sneakers',
  'knit',
  'chinos',
  'espresso',
  'kettle',
  'dutchoven',
  'lamp',
  'serum',
  'cream',
  'sunscreen',
  'perfume',
  'book_grid',
  'book_arch',
  'book_focus',
  'book_craft',
  'running_shoe',
  'yogamat',
  'kettlebell',
  'flask',
  'weekender',
  'watch',
  'sunglasses',
  'pen',
  'chess',
  'blocks',
  'rover',
  'tiles',
];

// ==================== AUTHORITATIVE IN-MEMORY SERVER STORE ====================
let adminCredentialHash: string | null = null;

const products: Product[] = INITIAL_PRODUCTS.map((p) => ({
  ...p,
  sellerId:
    p.id === 'home-002'
      ? 'seller-local-01'
      : p.id === 'beau-001'
      ? 'seller-local-02'
      : undefined,
  sellerName:
    p.id === 'home-002'
      ? 'Indiranagar Craft Studio'
      : p.id === 'beau-001'
      ? 'Malabar Botanicals Co.'
      : undefined,
  sellerCity:
    p.id === 'home-002' ? 'Bengaluru' : p.id === 'beau-001' ? 'Kochi' : undefined,
  sellerVerified: p.id === 'home-002' || p.id === 'beau-001' ? true : undefined,
}));

const categories: string[] = [...DEFAULT_CATEGORIES];
const reviews: ProductReview[] = [...INITIAL_REVIEWS];
const sellers: LocalSeller[] = [...INITIAL_SELLERS];
const orders: DemoOrder[] = [...INITIAL_ORDERS];
const customers: CustomerRecord[] = [...INITIAL_CUSTOMERS];
const usersByEmail = new Map<string, ServerUserRecord>();
const otpChallenges = new Map<string, OtpChallenge>();

// Seed verified customer accounts into usersByEmail (never with hardcoded passwords)
for (const cust of INITIAL_CUSTOMERS) {
  const seller = sellers.find((s) => s.ownerUserId === cust.id);
  usersByEmail.set(cust.email.toLowerCase(), {
    id: cust.id,
    name: cust.name,
    email: cust.email.toLowerCase(),
    phone: cust.phone,
    city: cust.city,
    authProvider: cust.authProvider === 'google' ? 'google' : 'email',
    verified: cust.verified,
    emailVerified: cust.emailVerified,
    phoneVerified: cust.phoneVerified,
    verificationBadgeId: cust.verificationBadgeId,
    verifiedAt: INITIAL_USER_PROFILE.verifiedAt,
    joinedAt: cust.joinedAt,
    sellerId: seller?.id,
  });
}

function getConfiguredAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function isAdminConfigured(): boolean {
  return Boolean(getConfiguredAdminPasscode() || adminCredentialHash);
}

function syncCustomerDirectory(user: ServerUserRecord): void {
  const existing = customers.find((c) => c.email.toLowerCase() === user.email.toLowerCase());
  if (existing) {
    existing.name = user.name;
    existing.phone = user.phone;
    existing.city = user.city;
    existing.authProvider = user.authProvider;
    existing.verified = user.verified;
    existing.emailVerified = user.emailVerified;
    existing.phoneVerified = user.phoneVerified;
  } else {
    customers.unshift({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      city: user.city,
      authProvider: user.authProvider,
      verified: user.verified,
      emailVerified: user.emailVerified,
      phoneVerified: user.phoneVerified,
      verificationBadgeId: user.verificationBadgeId,
      joinedAt: user.joinedAt,
      ordersCount: 0,
      totalSpent: 0,
    });
  }
}

function issueUserToken(user: ServerUserRecord): string {
  const role: SessionTokenPayload['role'] = user.sellerId ? 'seller' : 'customer';
  return signBearerToken({
    sub: user.id,
    role,
    email: user.email,
    name: user.name,
    authProvider: user.authProvider,
    verified: user.verified,
    sellerId: user.sellerId,
  });
}

function toSafeUserResponse(user: ServerUserRecord) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    city: user.city,
    authProvider: user.authProvider,
    verified: user.verified,
    emailVerified: user.emailVerified,
    phoneVerified: user.phoneVerified,
    verificationBadgeId: user.verificationBadgeId,
    verifiedAt: user.verifiedAt,
    sellerId: user.sellerId,
  };
}

function toPublicSeller(s: LocalSeller) {
  return {
    id: s.id,
    ownerUserId: s.ownerUserId,
    ownerName: s.ownerName,
    shopName: s.shopName,
    category: s.category,
    city: s.city,
    state: s.state,
    pinCode: s.pinCode,
    description: s.description,
    licenseType: s.licenseType,
    licenseCode: s.licenseCode ? `${s.licenseCode.slice(0, 4)}••••${s.licenseCode.slice(-3)}` : '',
    verified: s.verified,
    status: s.status,
    verificationBadgeId: s.verificationBadgeId,
    joinedAt: s.joinedAt,
    rating: s.rating,
    productCount: products.filter((p) => p.sellerId === s.id).length,
  };
}

// ==================== EXPRESS APP & SECURITY MIDDLEWARE ====================
const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  next();
});

const uploadsDir = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

app.use(
  '/uploads',
  express.static(uploadsDir, {
    fallthrough: true,
    index: false,
    dotfiles: 'deny',
    maxAge: '1d',
  })
);
app.use('/uploads', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'Uploaded photo not found.' });
});

const standardJsonParser = express.json({ limit: '100kb' });
const uploadJsonParser = express.json({ limit: '5mb' });

app.use((req: Request, res: Response, next: NextFunction) => {
  if (req.path === '/api/sellers/upload') {
    uploadJsonParser(req, res, next);
    return;
  }
  standardJsonParser(req, res, next);
});

app.use((req: Request, res: Response, next: NextFunction) => {
  if (req.body && typeof req.body === 'object') {
    req.body = stripDangerousKeys(req.body);
  }

  // Same-origin / CSRF guard on mutating API calls
  if (
    req.path.startsWith('/api/') &&
    ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)
  ) {
    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
    const customHeader = req.headers['x-requested-with'];

    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        if (originHost !== host && customHeader !== 'VelmoraSPA') {
          res.status(403).json({ error: 'Cross-origin request blocked by security policy.' });
          return;
        }
      } catch {
        res.status(403).json({ error: 'Invalid request origin.' });
        return;
      }
    }
  }
  next();
});

const apiLimiter = createRateLimiter(240, 60_000);
const authLimiter = createRateLimiter(40, 60_000);
app.use('/api', apiLimiter);

function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (token) {
    const payload = verifyBearerToken(token);
    if (payload) {
      req.auth = payload;
    }
  }
  next();
}

function requireUser(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const payload = verifyBearerToken(token);
  if (!payload || (payload.role !== 'customer' && payload.role !== 'seller' && payload.role !== 'admin')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  req.auth = payload;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const payload = verifyBearerToken(token);
  if (!payload || payload.role !== 'admin') {
    res.status(403).json({ error: 'Administrator authorization required.' });
    return;
  }
  req.auth = payload;
  next();
}

// ==================== PUBLIC HEALTH & STOREFRONT BOOTSTRAP ====================
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, service: 'velmora-marketplace' });
});

app.get('/api/store/bootstrap', (_req: Request, res: Response) => {
  res.json({
    products,
    categories,
    reviews,
    sellers: sellers.filter((s) => s.status === 'Verified').map(toPublicSeller),
  });
});

app.get('/api/sellers', (_req: Request, res: Response) => {
  res.json({
    sellers: sellers.filter((s) => s.status === 'Verified').map(toPublicSeller),
  });
});

// ==================== CUSTOMER AUTH, GOOGLE AUTH & OTP VERIFICATION ====================
app.get('/api/auth/config', (_req: Request, res: Response) => {
  const envPass = getConfiguredAdminPasscode();
  res.json({
    googleClientId: (process.env.GOOGLE_CLIENT_ID || '').trim() || null,
    adminConfigured: isAdminConfigured(),
    adminSource: envPass ? 'env' : adminCredentialHash ? 'claimed' : 'unclaimed',
  });
});

app.get('/api/auth/session', requireUser, (req: AuthenticatedRequest, res: Response) => {
  const auth = req.auth!;
  if (auth.role === 'admin') {
    res.json({
      authenticated: true,
      role: 'admin',
      user: {
        id: auth.sub,
        name: auth.name,
        email: auth.email,
        verified: true,
        authProvider: 'admin',
      },
      seller: null,
    });
    return;
  }

  const user = usersByEmail.get(auth.email.toLowerCase());
  if (!user) {
    res.status(401).json({ error: 'Session account no longer exists.' });
    return;
  }
  const seller = user.sellerId ? sellers.find((s) => s.id === user.sellerId) || null : null;
  res.json({
    authenticated: true,
    role: auth.role,
    user: toSafeUserResponse(user),
    seller: seller ? toPublicSeller(seller) : null,
  });
});

app.post('/api/auth/google', authLimiter, async (req: Request, res: Response) => {
  const body = (req.body || {}) as Record<string, unknown>;
  const idToken = typeof body.idToken === 'string' ? body.idToken.trim() : '';
  const configuredGoogleId = (process.env.GOOGLE_CLIENT_ID || '').trim();

  let verifiedEmail = '';
  let verifiedName = '';

  if (idToken && configuredGoogleId) {
    try {
      const verifyUrl = new URL('https://oauth2.googleapis.com/tokeninfo');
      verifyUrl.searchParams.set('id_token', idToken);
      const tokenResp = await fetch(verifyUrl.toString());
      if (!tokenResp.ok) {
        res.status(401).json({ error: 'Google ID token verification failed.' });
        return;
      }
      const tokenData = (await tokenResp.json()) as Record<string, string>;
      if (tokenData.aud !== configuredGoogleId || tokenData.email_verified !== 'true') {
        res.status(401).json({ error: 'Google account audience or email verification mismatch.' });
        return;
      }
      verifiedEmail = sanitizeText(tokenData.email, 120).toLowerCase();
      verifiedName = sanitizeText(tokenData.name || tokenData.email.split('@')[0], 80);
    } catch {
      res.status(502).json({ error: 'Unable to verify Google token at this time.' });
      return;
    }
  } else {
    verifiedEmail = sanitizeText(body.email, 120).toLowerCase();
    verifiedName = sanitizeText(body.name, 80);
    if (!verifiedName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(verifiedEmail)) {
      res.status(400).json({ error: 'Please provide a valid name and Google email address.' });
      return;
    }
  }

  const phone = sanitizeText(body.phone, 24) || '+91 98765 43210';
  const city = sanitizeText(body.city, 60) || 'Bengaluru';
  const today = new Date().toISOString().slice(0, 10);

  let user = usersByEmail.get(verifiedEmail);
  if (user) {
    user.name = verifiedName || user.name;
    user.authProvider = 'google';
    user.emailVerified = true;
    user.verified = user.emailVerified && user.phoneVerified;
    user.verifiedAt = today;
  } else {
    user = {
      id: verifiedEmail === 'anu@velmora.demo' ? 'cust-anu-01' : `cust-${crypto.randomBytes(4).toString('hex')}`,
      name: verifiedName,
      email: verifiedEmail,
      phone,
      city,
      authProvider: 'google',
      verified: true,
      emailVerified: true,
      phoneVerified: true,
      verificationBadgeId: `VLM-KYC-${crypto.randomInt(1000, 9999)}`,
      verifiedAt: today,
      joinedAt: today,
    };
    usersByEmail.set(verifiedEmail, user);
  }

  syncCustomerDirectory(user);
  const seller = user.sellerId ? sellers.find((s) => s.id === user.sellerId) || null : null;
  const token = issueUserToken(user);

  res.json({
    token,
    user: toSafeUserResponse(user),
    seller: seller ? toPublicSeller(seller) : null,
  });
});

app.post('/api/auth/register', authLimiter, (req: Request, res: Response) => {
  const body = (req.body || {}) as Record<string, unknown>;
  const name = sanitizeText(body.name, 80);
  const email = sanitizeText(body.email, 120).toLowerCase();
  const phone = sanitizeText(body.phone, 24);
  const city = sanitizeText(body.city, 60) || 'Bengaluru';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Valid name and email address are required.' });
    return;
  }
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
    return;
  }
  if (phone.replace(/\D/g, '').length < 10) {
    res.status(400).json({ error: 'Valid 10-digit mobile number is required for customer verification.' });
    return;
  }
  if (usersByEmail.has(email)) {
    res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  const user: ServerUserRecord = {
    id: `cust-${crypto.randomBytes(4).toString('hex')}`,
    name,
    email,
    phone,
    city,
    authProvider: 'email',
    passwordHash: hashSecret(password),
    verified: false,
    emailVerified: false,
    phoneVerified: false,
    verificationBadgeId: `VLM-KYC-${crypto.randomInt(1000, 9999)}`,
    verifiedAt: '',
    joinedAt: today,
  };
  usersByEmail.set(email, user);
  syncCustomerDirectory(user);

  const token = issueUserToken(user);
  res.status(201).json({
    token,
    user: toSafeUserResponse(user),
    seller: null,
  });
});

app.post('/api/auth/login', authLimiter, (req: Request, res: Response) => {
  const body = (req.body || {}) as Record<string, unknown>;
  const email = sanitizeText(body.email, 120).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const user = usersByEmail.get(email);
  if (!user || !user.passwordHash || !verifySecretHash(password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const seller = user.sellerId ? sellers.find((s) => s.id === user.sellerId) || null : null;
  const token = issueUserToken(user);

  res.json({
    token,
    user: toSafeUserResponse(user),
    seller: seller ? toPublicSeller(seller) : null,
  });
});

app.post('/api/auth/otp/request', authLimiter, requireUser, (req: AuthenticatedRequest, res: Response) => {
  const auth = req.auth!;
  const user = usersByEmail.get(auth.email.toLowerCase());
  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const channel: 'email' | 'phone' = body.channel === 'phone' ? 'phone' : 'email';
  const target = channel === 'phone' ? user.phone : user.email;
  const code = String(crypto.randomInt(100000, 999999));

  otpChallenges.set(`${user.id}:${channel}`, {
    codeHash: hashSecret(code),
    channel,
    target,
    expiresAt: Date.now() + 5 * 60_000,
    attempts: 0,
  });

  // In preview environments without external SMTP/SMS gateway, return previewCode for interactive testing
  const hasExternalOtpProvider = Boolean(process.env.SMTP_HOST || process.env.TWILIO_ACCOUNT_SID);
  res.json({
    sent: true,
    channel,
    maskedTarget:
      channel === 'phone'
        ? `${target.slice(0, 4)}••••${target.slice(-2)}`
        : `${target.slice(0, 2)}••••@${target.split('@')[1] || 'mail'}`,
    expiresInSeconds: 300,
    previewCode: hasExternalOtpProvider ? undefined : code,
  });
});

app.post('/api/auth/otp/verify', authLimiter, requireUser, (req: AuthenticatedRequest, res: Response) => {
  const auth = req.auth!;
  const user = usersByEmail.get(auth.email.toLowerCase());
  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const channel: 'email' | 'phone' = body.channel === 'phone' ? 'phone' : 'email';
  const code = typeof body.code === 'string' ? body.code.trim() : '';
  const key = `${user.id}:${channel}`;
  const challenge = otpChallenges.get(key);

  if (!challenge || challenge.expiresAt < Date.now()) {
    otpChallenges.delete(key);
    res.status(400).json({ error: 'OTP expired or not requested. Please request a new code.' });
    return;
  }
  if (challenge.attempts >= 5) {
    otpChallenges.delete(key);
    res.status(429).json({ error: 'Too many failed OTP attempts. Please request a new code.' });
    return;
  }

  challenge.attempts += 1;
  if (!verifySecretHash(code, challenge.codeHash)) {
    res.status(401).json({ error: 'Incorrect 6-digit verification code.' });
    return;
  }

  otpChallenges.delete(key);
  if (channel === 'email') user.emailVerified = true;
  if (channel === 'phone') user.phoneVerified = true;
  user.verified = user.emailVerified && user.phoneVerified;
  user.verifiedAt = new Date().toISOString().slice(0, 10);
  syncCustomerDirectory(user);

  const seller = user.sellerId ? sellers.find((s) => s.id === user.sellerId) || null : null;
  const refreshedToken = issueUserToken(user);
  res.json({
    token: refreshedToken,
    user: toSafeUserResponse(user),
    seller: seller ? toPublicSeller(seller) : null,
  });
});

app.post('/api/auth/logout', (req: AuthenticatedRequest, res: Response) => {
  const token = extractBearerToken(req);
  const payload = verifyBearerToken(token);
  if (payload) {
    revokeToken(payload.jti);
  }
  res.json({ ok: true });
});

// ==================== LOCAL SELLER ONBOARDING & PRODUCT MANAGEMENT ====================
app.get('/api/sellers/me', requireUser, (req: AuthenticatedRequest, res: Response) => {
  const auth = req.auth!;
  const user = usersByEmail.get(auth.email.toLowerCase());
  if (!user || !user.sellerId) {
    res.json({ seller: null, listings: [], orders: [] });
    return;
  }
  const seller = sellers.find((s) => s.id === user.sellerId);
  if (!seller) {
    res.json({ seller: null, listings: [], orders: [] });
    return;
  }

  const listings = products.filter((p) => p.sellerId === seller.id);
  const listingIds = new Set(listings.map((l) => l.id));
  const sellerOrders = orders.filter((o) =>
    o.items.some((item) => listingIds.has(item.productId))
  );

  res.json({
    seller: toPublicSeller(seller),
    listings,
    orders: sellerOrders,
  });
});

app.post('/api/sellers/register', authLimiter, requireUser, (req: AuthenticatedRequest, res: Response) => {
  const auth = req.auth!;
  const user = usersByEmail.get(auth.email.toLowerCase());
  if (!user) {
    res.status(404).json({ error: 'Customer account not found.' });
    return;
  }
  if (!user.verified) {
    res.status(403).json({
      error: 'Please complete customer identity verification (Google Auth or Email & Mobile OTP) before opening a local storefront.',
    });
    return;
  }
  if (user.sellerId) {
    const existing = sellers.find((s) => s.id === user.sellerId);
    if (existing) {
      res.json({
        token: issueUserToken(user),
        seller: toPublicSeller(existing),
        user: toSafeUserResponse(user),
      });
      return;
    }
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const shopName = sanitizeText(body.shopName, 80);
  const category = sanitizeText(body.category, 50) || 'Home and Kitchen';
  const city = sanitizeText(body.city, 60);
  const state = sanitizeText(body.state, 60);
  const pinCode = sanitizeText(body.pinCode, 10);
  const description = sanitizeText(body.description, 400);
  const licenseTypeRaw = sanitizeText(body.licenseType, 30);
  const licenseCode = sanitizeText(body.licenseCode, 32).toUpperCase();

  if (!shopName || shopName.length < 3) {
    res.status(400).json({ error: 'Shop name must be at least 3 characters.' });
    return;
  }
  if (!city || !state || !/^[1-9][0-9]{5}$/.test(pinCode)) {
    res.status(400).json({ error: 'Valid city, state, and 6-digit Indian pickup PIN code are required.' });
    return;
  }
  if (!licenseCode || licenseCode.length < 6) {
    res.status(400).json({ error: 'Valid GSTIN, Udyam MSME, or Artisan Registration ID is required.' });
    return;
  }

  const licenseType: LocalSeller['licenseType'] =
    licenseTypeRaw === 'GSTIN' || licenseTypeRaw === 'Udyam MSME' || licenseTypeRaw === 'Artisan Craft ID'
      ? licenseTypeRaw
      : 'Udyam MSME';

  const newSeller: LocalSeller = {
    id: `seller-${crypto.randomBytes(4).toString('hex')}`,
    ownerUserId: user.id,
    ownerName: user.name,
    shopName,
    category,
    city,
    state,
    pinCode,
    description:
      description || `${shopName} — verified local marketplace seller shipping from ${city}.`,
    licenseType,
    licenseCode,
    verified: true,
    status: 'Verified',
    verificationBadgeId: `VLM-SLR-${crypto.randomInt(1000, 9999)}`,
    joinedAt: new Date().toISOString().slice(0, 10),
    rating: 4.8,
  };

  sellers.unshift(newSeller);
  user.sellerId = newSeller.id;
  const refreshedToken = issueUserToken(user);

  res.status(201).json({
    token: refreshedToken,
    seller: toPublicSeller(newSeller),
    user: toSafeUserResponse(user),
  });
});

function detectValidatedImageExtension(buf: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }
  if (
    buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return 'png';
  }
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

app.post('/api/sellers/upload', authLimiter, requireUser, (req: AuthenticatedRequest, res: Response) => {
  const auth = req.auth!;
  const isVerifiedAdmin = auth.role === 'admin';
  const user = usersByEmail.get(auth.email.toLowerCase());
  const seller = user?.sellerId ? sellers.find((s) => s.id === user.sellerId) : undefined;

  if (!isVerifiedAdmin && (!seller || seller.status !== 'Verified')) {
    res.status(403).json({ error: 'Verified local seller account required to upload product photos.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl.trim() : '';
  const match = dataUrl.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) {
    res.status(400).json({ error: 'Invalid photo payload. Upload a JPEG, PNG, or WebP image.' });
    return;
  }

  const buf = Buffer.from(match[2], 'base64');
  if (buf.length < 32 || buf.length > 3 * 1024 * 1024) {
    res.status(400).json({ error: 'Photo must be between 32 bytes and 3 MB.' });
    return;
  }

  const verifiedExt = detectValidatedImageExtension(buf);
  if (!verifiedExt) {
    res.status(400).json({ error: 'Image content failed magic-byte security verification.' });
    return;
  }

  const prefix = isVerifiedAdmin ? 'catalog' : 'seller';
  const filename = `${prefix}-${crypto.randomBytes(10).toString('hex')}.${verifiedExt}`;
  const destination = path.resolve(uploadsDir, filename);
  if (!destination.startsWith(`${uploadsDir}${path.sep}`)) {
    res.status(400).json({ error: 'Invalid upload destination.' });
    return;
  }

  fs.writeFileSync(destination, buf);
  res.status(201).json({
    url: `/uploads/${filename}`,
    sizeBytes: buf.length,
    format: verifiedExt,
  });
});

app.post('/api/sellers/products', requireUser, (req: AuthenticatedRequest, res: Response) => {
  const auth = req.auth!;
  const user = usersByEmail.get(auth.email.toLowerCase());
  const seller = user?.sellerId ? sellers.find((s) => s.id === user.sellerId) : undefined;

  if (!seller || seller.status !== 'Verified') {
    res.status(403).json({ error: 'Verified local seller account required to publish listings.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const name = sanitizeText(body.name, 120);
  const brand = sanitizeText(body.brand, 80) || seller.shopName;
  const category = sanitizeText(body.category, 50) || seller.category;
  const description = sanitizeText(body.description, 800);
  const price = Math.round(Number(body.price));
  const originalPrice = Math.max(price, Math.round(Number(body.originalPrice) || price));
  const stock = Math.max(0, Math.min(100000, Math.round(Number(body.stock) || 0)));
  const rawVisualKey = sanitizeText(body.visualKey, 30) as ProductVisualKey;
  const visualKey: ProductVisualKey = VALID_VISUAL_KEYS.includes(rawVisualKey)
    ? rawVisualKey
    : 'lamp';
  const safeImage = sanitizeSafeImageUrl(body.image);

  if (!name || name.length < 3) {
    res.status(400).json({ error: 'Product name must be at least 3 characters.' });
    return;
  }
  if (!Number.isFinite(price) || price < 1 || price > 10_000_000) {
    res.status(400).json({ error: 'Price must be between ₹1 and ₹1,00,00,000.' });
    return;
  }
  if (typeof body.image === 'string' && body.image.trim() && !safeImage) {
    res.status(400).json({ error: 'Image URL must be a valid HTTPS link or local studio image.' });
    return;
  }

  const discount =
    originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

  const newProduct: Product = {
    id: `local-${crypto.randomBytes(4).toString('hex')}`,
    sku: `VLM-LS-${crypto.randomInt(100, 999)}`,
    name,
    category,
    brand,
    description:
      description || `Locally crafted and dispatched directly by ${seller.shopName} (${seller.city}).`,
    image: safeImage,
    visualKey,
    accentColor: '#7E22CE',
    price,
    originalPrice,
    discount,
    rating: 4.7,
    reviewCount: 1,
    stock,
    isNewArrival: true,
    sellerId: seller.id,
    sellerName: seller.shopName,
    sellerCity: seller.city,
    sellerVerified: seller.verified,
    specs: [
      { label: 'Local Seller', value: `${seller.shopName} (${seller.city})` },
      { label: 'Verification', value: seller.verificationBadgeId },
    ],
    createdAt: new Date().toISOString().slice(0, 10),
  };

  products.unshift(newProduct);
  res.status(201).json({ product: newProduct });
});

app.patch('/api/sellers/products/:id', requireUser, (req: AuthenticatedRequest, res: Response) => {
  const auth = req.auth!;
  const user = usersByEmail.get(auth.email.toLowerCase());
  const seller = user?.sellerId ? sellers.find((s) => s.id === user.sellerId) : undefined;
  if (!seller) {
    res.status(403).json({ error: 'Seller access required.' });
    return;
  }

  const prod = products.find((p) => p.id === req.params.id);
  if (!prod) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  if (prod.sellerId !== seller.id) {
    res.status(403).json({ error: 'You can only modify your own store listings.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  if (body.name !== undefined) {
    const cleanName = sanitizeText(body.name, 120);
    if (cleanName.length >= 3) prod.name = cleanName;
  }
  if (body.price !== undefined) {
    const pNum = Math.round(Number(body.price));
    if (Number.isFinite(pNum) && pNum >= 1 && pNum <= 10_000_000) {
      prod.price = pNum;
      prod.originalPrice = Math.max(prod.originalPrice, pNum);
      prod.discount =
        prod.originalPrice > prod.price
          ? Math.round(((prod.originalPrice - prod.price) / prod.originalPrice) * 100)
          : 0;
    }
  }
  if (body.stock !== undefined) {
    const sNum = Math.round(Number(body.stock));
    if (Number.isFinite(sNum) && sNum >= 0 && sNum <= 100000) {
      prod.stock = sNum;
    }
  }
  if (typeof body.image === 'string') {
    const safeUrl = sanitizeSafeImageUrl(body.image);
    if (body.image.trim() && !safeUrl) {
      res.status(400).json({ error: 'Invalid image URL protocol.' });
      return;
    }
    prod.image = safeUrl;
  }

  res.json({ product: prod });
});

app.delete('/api/sellers/products/:id', requireUser, (req: AuthenticatedRequest, res: Response) => {
  const auth = req.auth!;
  const user = usersByEmail.get(auth.email.toLowerCase());
  const seller = user?.sellerId ? sellers.find((s) => s.id === user.sellerId) : undefined;
  if (!seller) {
    res.status(403).json({ error: 'Seller access required.' });
    return;
  }

  const idx = products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  if (products[idx].sellerId !== seller.id) {
    res.status(403).json({ error: 'You can only remove your own store listings.' });
    return;
  }

  products.splice(idx, 1);
  res.json({ ok: true });
});

// ==================== SERVER-VERIFIED CHECKOUT & ORDER TRACKING ====================
app.post('/api/orders', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  const body = (req.body || {}) as Record<string, unknown>;
  const itemsInput = Array.isArray(body.items) ? body.items : [];
  if (itemsInput.length === 0 || itemsInput.length > 50) {
    res.status(400).json({ error: 'Order must contain between 1 and 50 items.' });
    return;
  }

  const customerName = sanitizeText(body.customerName, 80);
  const customerEmail = sanitizeText(body.customerEmail, 120).toLowerCase();
  const customerPhone = sanitizeText(body.customerPhone, 24);
  const addr = (body.shippingAddress || {}) as Record<string, unknown>;
  const street = sanitizeText(addr.street, 200);
  const city = sanitizeText(addr.city, 80);
  const state = sanitizeText(addr.state, 80);
  const pinCode = sanitizeText(addr.pinCode, 10);
  const paymentMethodRaw = sanitizeText(body.paymentMethod, 12);
  const paymentMethod: PaymentMethod =
    paymentMethodRaw === 'Card' || paymentMethodRaw === 'COD' ? paymentMethodRaw : 'UPI';

  if (!customerName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) || customerPhone.length < 8) {
    res.status(400).json({ error: 'Valid customer contact information is required.' });
    return;
  }
  if (!street || !city || !state || !/^[1-9][0-9]{5}$/.test(pinCode)) {
    res.status(400).json({ error: 'Valid delivery address and 6-digit PIN code are required.' });
    return;
  }

  // Server-authoritative item lookup & pricing (never trust client-submitted prices)
  let subtotal = 0;
  let mrpTotal = 0;
  const snapshots: DemoOrder['items'] = [];

  for (const rawItem of itemsInput) {
    const itemObj = (rawItem || {}) as Record<string, unknown>;
    const productId = sanitizeText(itemObj.productId, 64);
    const quantity = Math.max(1, Math.min(20, Math.round(Number(itemObj.quantity) || 1)));
    const prod = products.find((p) => p.id === productId);
    if (!prod) {
      res.status(400).json({ error: `Product ${productId} is no longer available.` });
      return;
    }
    if (prod.stock < quantity) {
      res.status(409).json({ error: `Insufficient stock for ${prod.name}.` });
      return;
    }

    subtotal += prod.price * quantity;
    mrpTotal += prod.originalPrice * quantity;
    snapshots.push({
      productId: prod.id,
      name: prod.name,
      brand: prod.brand,
      category: prod.category,
      image: prod.image,
      visualKey: prod.visualKey,
      accentColor: prod.accentColor,
      price: prod.price,
      originalPrice: prod.originalPrice,
      quantity,
    });
  }

  const couponCodeInput = sanitizeText(body.couponCode, 24).toUpperCase();
  let shippingFee = subtotal >= 1499 ? 0 : 99;
  let couponDiscount = 0;
  let appliedCoupon: string | null = null;

  if (couponCodeInput) {
    const coupon = DEMO_COUPONS.find((c) => c.code === couponCodeInput);
    if (coupon && subtotal >= coupon.minOrder) {
      appliedCoupon = coupon.code;
      if (coupon.type === 'percent') {
        const raw = Math.round((subtotal * coupon.value) / 100);
        couponDiscount = coupon.maxDiscount ? Math.min(raw, coupon.maxDiscount) : raw;
      } else if (coupon.type === 'flat') {
        couponDiscount = coupon.value;
      } else if (coupon.type === 'shipping') {
        shippingFee = 0;
      }
    }
  }

  const productSavings = Math.max(0, mrpTotal - subtotal);
  const totalAmount = Math.max(0, subtotal - couponDiscount + shippingFee);

  // Deduct stock atomically
  for (const snap of snapshots) {
    const prod = products.find((p) => p.id === snap.productId);
    if (prod) {
      prod.stock = Math.max(0, prod.stock - snap.quantity);
    }
  }

  const authUser = req.auth ? usersByEmail.get(req.auth.email.toLowerCase()) : undefined;
  const matchedCustomer = authUser || usersByEmail.get(customerEmail);

  const etaDate = new Date(Date.now() + 3 * 86_400_000).toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });

  const newOrder: DemoOrder = {
    id: `VLM-2026-${crypto.randomInt(1000, 9999)}`,
    date: new Date().toISOString().slice(0, 10),
    customerName,
    customerEmail,
    customerPhone,
    customerVerified: Boolean(matchedCustomer?.verified),
    shippingAddress: { street, city, state, pinCode },
    paymentMethod,
    items: snapshots,
    subtotal,
    mrpTotal,
    productSavings,
    couponCode: appliedCoupon,
    couponDiscount,
    shippingFee,
    totalAmount,
    status: 'Confirmed',
    estimatedDelivery: etaDate,
    trackingNumber: `VLM-TRK-${crypto.randomInt(100000, 999999)}`,
    courierName: shippingFee === 0 ? 'Velmora Express Air' : 'Velmora Priority Surface',
    currentHub: 'Mumbai Bhiwandi Fulfillment Hub',
    deliveryPinOtp: String(crypto.randomInt(1000, 9999)),
  };

  orders.unshift(newOrder);

  const existingCust = customers.find((c) => c.email.toLowerCase() === customerEmail);
  if (existingCust) {
    existingCust.ordersCount += 1;
    existingCust.totalSpent += totalAmount;
    existingCust.city = city;
  } else {
    customers.unshift({
      id: matchedCustomer?.id || `cust-${crypto.randomBytes(4).toString('hex')}`,
      name: customerName,
      email: customerEmail,
      phone: customerPhone,
      city,
      authProvider: matchedCustomer?.authProvider || 'email',
      verified: Boolean(matchedCustomer?.verified),
      emailVerified: Boolean(matchedCustomer?.emailVerified),
      phoneVerified: Boolean(matchedCustomer?.phoneVerified),
      verificationBadgeId:
        matchedCustomer?.verificationBadgeId || `VLM-KYC-${crypto.randomInt(1000, 9999)}`,
      joinedAt: new Date().toISOString().slice(0, 10),
      ordersCount: 1,
      totalSpent: totalAmount,
    });
  }

  res.status(201).json({ order: newOrder });
});

app.get('/api/orders/track/:query', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  const q = sanitizeText(req.params.query, 64).toLowerCase();
  const order = orders.find(
    (o) =>
      o.id.toLowerCase() === q ||
      (o.trackingNumber && o.trackingNumber.toLowerCase() === q)
  );
  if (!order) {
    res.status(404).json({ error: 'Order or tracking ID not found.' });
    return;
  }

  const isOwnerOrAdmin =
    req.auth?.role === 'admin' ||
    (req.auth?.email && req.auth.email.toLowerCase() === order.customerEmail.toLowerCase());

  if (isOwnerOrAdmin) {
    res.json({ order });
    return;
  }

  // Mask sensitive street & phone PII for unauthenticated public lookup
  res.json({
    order: {
      ...order,
      customerEmail: `${order.customerEmail.slice(0, 2)}••••@••••`,
      customerPhone: '••••••••••',
      deliveryPinOtp: '••••',
      shippingAddress: {
        ...order.shippingAddress,
        street: 'Verified Destination (Sign in to view full street address)',
      },
    },
  });
});

app.post('/api/orders/:id/advance', requireUser, (req: AuthenticatedRequest, res: Response) => {
  const order = orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  const isOwner = req.auth!.email.toLowerCase() === order.customerEmail.toLowerCase();
  const isAdmin = req.auth!.role === 'admin';
  if (!isOwner && !isAdmin) {
    res.status(403).json({ error: 'Not authorized to update this order.' });
    return;
  }

  const pipeline: OrderStatus[] = [
    'Confirmed',
    'Packed',
    'Shipped',
    'Out for Delivery',
    'Delivered',
  ];
  const idx = pipeline.indexOf(order.status);
  if (idx === -1 || idx >= pipeline.length - 1) {
    res.json({ order });
    return;
  }

  const nextStatus = pipeline[idx + 1];
  order.status = nextStatus;
  const hubByStatus: Record<OrderStatus, string> = {
    Confirmed: 'Order Verified · Mumbai Fulfillment Desk',
    Packed: 'Quality Sealed · Bhiwandi Dispatch Bay',
    Shipped: `In Transit · ${order.shippingAddress.city} Regional Sort Center`,
    'Out for Delivery': `Out for Delivery · ${order.shippingAddress.city} Local Hub`,
    Delivered: `Delivered · ${order.shippingAddress.city} (${order.shippingAddress.pinCode})`,
    Cancelled: 'Order Cancelled · Refund Initiated',
  };
  order.currentHub = hubByStatus[nextStatus];
  res.json({ order });
});

// ==================== ADMIN AUTH & PROTECTED OPERATIONS ====================
app.get('/api/admin/status', (_req: Request, res: Response) => {
  const envPass = getConfiguredAdminPasscode();
  res.json({
    configured: isAdminConfigured(),
    source: envPass ? 'env' : adminCredentialHash ? 'claimed' : 'unclaimed',
  });
});

// One-time first-run bootstrap route (locks itself once claimed or when ADMIN_PASSCODE is set)
app.post('/api/admin/bootstrap', authLimiter, (req: Request, res: Response) => {
  if (isAdminConfigured()) {
    res.status(409).json({
      error: 'Admin passcode is already configured. Please sign in with your operator passcode.',
    });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
  const operatorName = sanitizeText(body.name, 60) || 'Anu';
  const operatorEmail = sanitizeText(body.email, 120).toLowerCase() || 'admin@velmora.demo';

  if (passcode.length < 8 || passcode.length > 128) {
    res.status(400).json({ error: 'Admin passcode must be between 8 and 128 characters.' });
    return;
  }

  adminCredentialHash = hashSecret(passcode);
  const token = signBearerToken({
    sub: 'admin-root',
    role: 'admin',
    email: operatorEmail,
    name: operatorName,
    authProvider: 'admin',
    verified: true,
  });

  res.status(201).json({
    token,
    admin: {
      email: operatorEmail,
      name: operatorName,
      role: 'Store Administrator',
      signedInAt: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    },
  });
});

app.post('/api/admin/login', authLimiter, (req: Request, res: Response) => {
  if (!isAdminConfigured()) {
    res.status(412).json({
      error: 'Admin passcode has not been claimed yet. Complete first-run setup first.',
    });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
  const operatorEmail = sanitizeText(body.email, 120).toLowerCase() || 'admin@velmora.demo';

  const envPass = getConfiguredAdminPasscode();
  const isValid = envPass
    ? constantTimeEqualText(passcode, envPass)
    : adminCredentialHash
    ? verifySecretHash(passcode, adminCredentialHash)
    : false;

  if (!isValid) {
    res.status(401).json({ error: 'Invalid operator passcode.' });
    return;
  }

  const token = signBearerToken({
    sub: 'admin-root',
    role: 'admin',
    email: operatorEmail,
    name: 'Anu',
    authProvider: 'admin',
    verified: true,
  });

  res.json({
    token,
    admin: {
      email: operatorEmail,
      name: 'Anu',
      role: 'Store Administrator',
      signedInAt: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    },
  });
});

app.get('/api/admin/customers', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json({ customers, sellers: sellers.map(toPublicSeller) });
});

app.post('/api/admin/customers/:id/verify', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const cust = customers.find((c) => c.id === req.params.id);
  if (!cust) {
    res.status(404).json({ error: 'Customer not found.' });
    return;
  }
  cust.verified = true;
  cust.emailVerified = true;
  cust.phoneVerified = true;

  const user = usersByEmail.get(cust.email.toLowerCase());
  if (user) {
    user.verified = true;
    user.emailVerified = true;
    user.phoneVerified = true;
    user.verifiedAt = new Date().toISOString().slice(0, 10);
  }
  res.json({ customer: cust });
});

app.post('/api/admin/customers/verify-all', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const today = new Date().toISOString().slice(0, 10);
  for (const cust of customers) {
    cust.verified = true;
    cust.emailVerified = true;
    cust.phoneVerified = true;
  }
  for (const user of usersByEmail.values()) {
    user.verified = true;
    user.emailVerified = true;
    user.phoneVerified = true;
    user.verifiedAt = today;
  }
  res.json({ customers });
});

app.post('/api/admin/sellers/:id/status', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const seller = sellers.find((s) => s.id === req.params.id);
  if (!seller) {
    res.status(404).json({ error: 'Seller not found.' });
    return;
  }
  const body = (req.body || {}) as Record<string, unknown>;
  const status = body.status === 'Suspended' ? 'Suspended' : 'Verified';
  seller.status = status;
  seller.verified = status === 'Verified';
  for (const prod of products) {
    if (prod.sellerId === seller.id) {
      prod.sellerVerified = seller.verified;
    }
  }
  res.json({ seller: toPublicSeller(seller) });
});

app.post('/api/admin/products', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const body = (req.body || {}) as Record<string, unknown>;
  const name = sanitizeText(body.name, 120);
  const brand = sanitizeText(body.brand, 80) || 'Velmora Studio';
  const category = sanitizeText(body.category, 50) || 'Electronics';
  const description = sanitizeText(body.description, 800);
  const price = Math.round(Number(body.price));
  const originalPrice = Math.max(price, Math.round(Number(body.originalPrice) || price));
  const stock = Math.max(0, Math.min(100000, Math.round(Number(body.stock) || 0)));
  const rawVisualKey = sanitizeText(body.visualKey, 30) as ProductVisualKey;
  const visualKey: ProductVisualKey = VALID_VISUAL_KEYS.includes(rawVisualKey)
    ? rawVisualKey
    : 'headphones';
  const safeImage = sanitizeSafeImageUrl(body.image);

  if (!name || !Number.isFinite(price) || price < 1) {
    res.status(400).json({ error: 'Valid product name and price are required.' });
    return;
  }
  if (typeof body.image === 'string' && body.image.trim() && !safeImage) {
    res.status(400).json({ error: 'Image URL must be HTTPS or a local /src/assets/images path.' });
    return;
  }

  const product: Product = {
    id: `prod-${crypto.randomBytes(4).toString('hex')}`,
    sku: `VLM-AD-${crypto.randomInt(100, 999)}`,
    name,
    category,
    brand,
    description: description || 'Curated Velmora marketplace release.',
    image: safeImage,
    visualKey,
    accentColor: '#7E22CE',
    price,
    originalPrice,
    discount: originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0,
    rating: 4.6,
    reviewCount: 1,
    stock,
    isNewArrival: true,
    specs: [
      { label: 'Edition', value: 'Marketplace Release' },
      { label: 'Warranty', value: '1 Year Standard' },
    ],
    createdAt: new Date().toISOString().slice(0, 10),
  };

  products.unshift(product);
  res.status(201).json({ product });
});

app.patch('/api/admin/products/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const prod = products.find((p) => p.id === req.params.id);
  if (!prod) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const body = (req.body || {}) as Record<string, unknown>;
  if (body.name !== undefined) {
    const clean = sanitizeText(body.name, 120);
    if (clean) prod.name = clean;
  }
  if (body.brand !== undefined) {
    const clean = sanitizeText(body.brand, 80);
    if (clean) prod.brand = clean;
  }
  if (body.category !== undefined) {
    const clean = sanitizeText(body.category, 50);
    if (clean) prod.category = clean;
  }
  if (body.description !== undefined) {
    prod.description = sanitizeText(body.description, 800);
  }
  if (body.price !== undefined) {
    const num = Math.round(Number(body.price));
    if (Number.isFinite(num) && num >= 1) prod.price = num;
  }
  if (body.originalPrice !== undefined) {
    const num = Math.round(Number(body.originalPrice));
    if (Number.isFinite(num) && num >= prod.price) prod.originalPrice = num;
  }
  prod.discount =
    prod.originalPrice > prod.price
      ? Math.round(((prod.originalPrice - prod.price) / prod.originalPrice) * 100)
      : 0;
  if (body.stock !== undefined) {
    const sNum = Math.round(Number(body.stock));
    if (Number.isFinite(sNum) && sNum >= 0) prod.stock = sNum;
  }
  if (typeof body.image === 'string') {
    const safeUrl = sanitizeSafeImageUrl(body.image);
    if (body.image.trim() && !safeUrl) {
      res.status(400).json({ error: 'Invalid image URL protocol.' });
      return;
    }
    prod.image = safeUrl;
  }
  res.json({ product: prod });
});

app.delete('/api/admin/products/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const idx = products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  products.splice(idx, 1);
  res.json({ ok: true });
});

app.patch('/api/admin/orders/:id/status', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const order = orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  const body = (req.body || {}) as Record<string, unknown>;
  const status = sanitizeText(body.status, 30) as OrderStatus;
  if (!VALID_ORDER_STATUSES.includes(status)) {
    res.status(400).json({ error: 'Invalid order status.' });
    return;
  }
  order.status = status;
  const hubByStatus: Record<OrderStatus, string> = {
    Confirmed: 'Order Verified · Mumbai Fulfillment Desk',
    Packed: 'Quality Sealed · Bhiwandi Dispatch Bay',
    Shipped: `In Transit · ${order.shippingAddress.city} Regional Sort Center`,
    'Out for Delivery': `Out for Delivery · ${order.shippingAddress.city} Local Hub`,
    Delivered: `Delivered · ${order.shippingAddress.city} (${order.shippingAddress.pinCode})`,
    Cancelled: 'Order Cancelled · Refund Initiated',
  };
  order.currentHub = hubByStatus[status];
  res.json({ order });
});

// ==================== VITE DEV MIDDLEWARE / PRODUCTION STATIC ====================
async function startServer() {
  const PORT = 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build artifacts not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Velmora full-stack server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failure:', err);
  process.exit(1);
});
