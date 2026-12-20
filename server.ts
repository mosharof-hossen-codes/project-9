import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {
  clearSessionCookie,
  hashPassword,
  parseCookies,
  setSessionCookie,
  signJwt,
  verifyAdmin,
  verifyCustomer,
  verifyJwt,
  verifyPassword,
  verifyTechnician,
  verifyToken,
  type AuthenticatedRequest,
} from './server/auth';
import {
  enrichService,
  generateId,
  getDb,
  getUserByEmail,
  saveDb,
  toPublicUser,
  type CheckoutSessionRecord,
} from './server/db';
import {
  canPayBooking,
  canTransitionStatus,
  FREE_TECHNICIAN_SERVICE_LIMIT,
  hasActiveRequestForService,
  isFutureOrTodayDate,
  isValidEmail,
  PRO_PLAN_PRICE_USD,
  queryPublicServices,
  sanitizeSignupRole,
  validatePassword,
} from './src/shared/rules';
import {
  SERVICE_CATEGORIES,
  SERVICE_MODES,
  type Booking,
  type BookingStatus,
  type PaymentRecord,
  type RepairService,
  type ServiceCategory,
  type ServiceMode,
  type UserRole,
} from './src/shared/types';

const PORT = Number(process.env.PORT) || 3000;
const UPLOADS_DIR = path.resolve(process.cwd(), '.data', 'uploads');

const ALLOWED_IMAGE_MIME: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
};

function sanitizeString(value: unknown, maxLength = 500): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function finalizePaidSession(session: CheckoutSessionRecord): {
  payment: PaymentRecord;
  alreadyPaid: boolean;
} {
  const db = getDb();
  const existing = db.payments.find((p) => p.stripeSessionId === session.sessionId);
  if (existing) {
    return { payment: existing, alreadyPaid: true };
  }

  const nowIso = new Date().toISOString();
  const txId = session.transactionId || `pi_${crypto.randomBytes(10).toString('hex')}`;
  session.status = 'paid';
  session.transactionId = txId;
  session.paidAt = nowIso;

  let ticketCode = '#PRO-SUB';
  if (session.mode === 'repair' && session.bookingId) {
    const booking = db.bookings.find((b) => b._id === session.bookingId);
    if (booking) {
      booking.paymentStatus = 'paid';
      ticketCode = booking.ticketCode;
      if (!booking.statusHistory.some((h) => h.status === 'paid')) {
        booking.statusHistory.push({ status: 'paid', changedAt: nowIso });
      }
    }
  } else if (session.mode === 'pro_subscription') {
    const tech = db.users.find(
      (u) => u.email.toLowerCase() === session.customerEmail.toLowerCase()
    );
    if (tech) {
      tech.plan = 'pro';
    }
  }

  const payment: PaymentRecord = {
    _id: generateId('pay'),
    bookingId: session.bookingId || `sub-${session.customerEmail}`,
    ticketCode,
    type: session.mode,
    serviceTitle: session.serviceTitle,
    customerName: session.customerName,
    customerEmail: session.customerEmail,
    technicianName: session.technicianName,
    technicianEmail: session.technicianEmail,
    amount: session.amount,
    currency: session.currency,
    transactionId: txId,
    stripeSessionId: session.sessionId,
    paymentStatus: 'paid',
    paidAt: nowIso,
  };

  db.payments.unshift(payment);
  saveDb(db);
  return { payment, alreadyPaid: false };
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  // Raw body for Stripe webhook verification if configured
  app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), (req, res) => {
    try {
      const payloadStr = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : JSON.stringify(req.body);
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();

      if (webhookSecret) {
        const sigHeader = req.headers['stripe-signature'];
        if (typeof sigHeader !== 'string') {
          res.status(400).json({ error: 'Missing Stripe-Signature header.' });
          return;
        }
        const parts = Object.fromEntries(
          sigHeader.split(',').map((kv) => {
            const [k, v] = kv.split('=');
            return [k, v];
          })
        );
        const signedPayload = `${parts.t}.${payloadStr}`;
        const expected = crypto
          .createHmac('sha256', webhookSecret)
          .update(signedPayload)
          .digest('hex');
        const sigBuf = Buffer.from(parts.v1 || '');
        const expBuf = Buffer.from(expected);
        if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
          res.status(400).json({ error: 'Invalid Stripe webhook signature.' });
          return;
        }
      }

      const event = JSON.parse(payloadStr) as {
        type?: string;
        data?: { object?: { id?: string; payment_status?: string } };
      };
      if (
        event.type === 'checkout.session.completed' &&
        event.data?.object?.id &&
        event.data.object.payment_status === 'paid'
      ) {
        const db = getDb();
        const session = db.checkoutSessions.find((s) => s.sessionId === event.data?.object?.id);
        if (session) {
          finalizePaidSession(session);
        }
      }
      res.json({ received: true });
    } catch {
      res.status(400).json({ error: 'Invalid webhook payload.' });
    }
  });

  app.use(express.json({ limit: '8mb' }));

  // Serve uploaded local images safely with strict path confinement
  app.get('/uploads/:filename', (req, res) => {
    const rawName = path.basename(req.params.filename || '');
    if (!/^[a-zA-Z0-9_-]+\.(png|jpg|webp)$/.test(rawName)) {
      res.status(400).json({ error: 'Invalid file name.' });
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, rawName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    res.sendFile(resolved);
  });

  // ==========================================
  // AUTH ROUTES
  // ==========================================
  app.post('/api/auth/signup', (req, res) => {
    const name = sanitizeString(req.body?.name, 80);
    const email = sanitizeString(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const role = sanitizeSignupRole(req.body?.role);

    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const pwdCheck = validatePassword(password);
    if (!pwdCheck.valid) {
      res.status(400).json({ error: pwdCheck.errors[0] });
      return;
    }

    const db = getDb();
    if (getUserByEmail(email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const newUser = {
      _id: generateId('usr'),
      name,
      email,
      image: '',
      role,
      phone: '',
      area: '',
      bio: '',
      plan: 'free' as const,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    db.users.unshift(newUser);
    saveDb(db);

    const token = signJwt(newUser);
    setSessionCookie(req, res, token);
    res.status(201).json({ user: toPublicUser(newUser), token });
  });

  app.post('/api/auth/signin', (req, res) => {
    const email = sanitizeString(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = getUserByEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signJwt(user);
    setSessionCookie(req, res, token);
    res.json({ user: toPublicUser(user), token });
  });

  // One-click demo account switcher for seeded evaluation accounts (no hardcoded passwords!)
  app.post('/api/auth/demo', (req, res) => {
    const email = sanitizeString(req.body?.email, 120).toLowerCase();
    const allowedDemoEmails = new Set([
      'customer@fixmate.com',
      'rahim.tech@fixmate.com',
      'nusrat.tech@fixmate.com',
      'admin@fixmate.com',
    ]);
    if (!allowedDemoEmails.has(email)) {
      res.status(400).json({ error: 'Unsupported demo account.' });
      return;
    }
    const user = getUserByEmail(email);
    if (!user) {
      res.status(404).json({ error: 'Demo account not found.' });
      return;
    }
    const token = signJwt(user);
    setSessionCookie(req, res, token);
    res.json({ user: toPublicUser(user), token });
  });

  app.post('/api/auth/signout', (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.get('/api/auth/session', (req, res) => {
    const authHeader = req.headers.authorization;
    let token = '';
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else {
      const cookies = parseCookies(req.headers.cookie);
      token = cookies.fixmate_session || '';
    }
    if (!token) {
      res.json({ user: null, token: null });
      return;
    }
    const payload = verifyJwt(token);
    if (!payload) {
      res.json({ user: null, token: null });
      return;
    }
    const dbUser = getDb().users.find((u) => u._id === payload.sub);
    if (!dbUser) {
      res.json({ user: null, token: null });
      return;
    }
    const pub = toPublicUser(dbUser);
    res.json({ user: pub, token: signJwt(pub) });
  });

  app.get('/api/auth/me', verifyToken, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const token = signJwt(user);
    res.json({ user, token });
  });

  // ==========================================
  // PROFILE & MEDIA UPLOAD ROUTES
  // ==========================================
  app.patch('/api/users/profile', verifyToken, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u._id === req.authUser!._id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const name = sanitizeString(req.body?.name, 80);
    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Name must be at least 2 characters.' });
      return;
    }

    user.name = name;
    user.phone = sanitizeString(req.body?.phone, 40);
    user.area = sanitizeString(req.body?.area, 120);
    user.bio = sanitizeString(req.body?.bio, 400);

    if (typeof req.body?.image === 'string') {
      const img = req.body.image.trim();
      if (
        img === '' ||
        img.startsWith('/uploads/') ||
        img.startsWith('https://i.ibb.co/') ||
        img.startsWith('https://ibb.co/')
      ) {
        user.image = img;
      }
    }

    // Keep denormalized technicianName in sync on services
    if (user.role === 'technician') {
      for (const svc of db.services) {
        if (svc.technicianEmail.toLowerCase() === user.email.toLowerCase()) {
          svc.technicianName = user.name;
        }
      }
    }

    saveDb(db);
    res.json({ user: toPublicUser(user) });
  });

  app.post('/api/upload', verifyToken, async (req: AuthenticatedRequest, res) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Please upload a valid PNG, JPEG, or WebP image.' });
      return;
    }

    const mime = match[1];
    const base64Data = match[2];
    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.byteLength > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be smaller than 5 MB.' });
      return;
    }

    const imgbbKey = process.env.IMGBB_API_KEY?.trim();
    if (imgbbKey) {
      try {
        const form = new URLSearchParams();
        form.set('image', base64Data);
        const resp = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(imgbbKey)}`, {
          method: 'POST',
          body: form,
        });
        const data = (await resp.json()) as { success?: boolean; data?: { display_url?: string } };
        if (data.success && data.data?.display_url) {
          res.json({ url: data.data.display_url, provider: 'imgbb' });
          return;
        }
      } catch (err) {
        console.error('ImgBB upload fallback to local:', err);
      }
    }

    const ext = ALLOWED_IMAGE_MIME[mime];
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    const fileName = `img_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`;
    const dest = path.resolve(UPLOADS_DIR, fileName);
    if (!dest.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }
    fs.writeFileSync(dest, buffer);
    res.json({ url: `/uploads/${fileName}`, provider: 'local' });
  });

  // ==========================================
  // PUBLIC ROUTES (Stats & Services)
  // ==========================================
  app.get('/api/stats/public', (_req, res) => {
    const db = getDb();
    const approvedServices = db.services.filter((s) => s.approvalStatus === 'approved' && s.isAvailable).length;
    const technicians = db.users.filter((u) => u.role === 'technician').length;
    const completedRepairs = db.bookings.filter((b) => b.status === 'completed').length;
    const categoryCounts: Record<string, number> = {};
    for (const cat of SERVICE_CATEGORIES) {
      categoryCounts[cat] = db.services.filter(
        (s) => s.approvalStatus === 'approved' && s.isAvailable && s.category === cat
      ).length;
    }
    res.json({ approvedServices, technicians, completedRepairs, categoryCounts });
  });

  app.get('/api/services', (req, res) => {
    const db = getDb();
    const enriched = db.services.map((s) => enrichService(s, db));
    const sortParam = req.query.sort;
    const sort: 'newest' | 'price_asc' | 'price_desc' =
      sortParam === 'price_asc' || sortParam === 'price_desc' ? sortParam : 'newest';

    const result = queryPublicServices(enriched, {
      search: typeof req.query.search === 'string' ? req.query.search : '',
      category: typeof req.query.category === 'string' ? req.query.category : '',
      serviceMode: typeof req.query.serviceMode === 'string' ? req.query.serviceMode : '',
      sort,
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 9,
    });
    res.json(result);
  });

  // Technician's own services (must be registered BEFORE /api/services/:id)
  app.get('/api/services/mine', verifyToken, verifyTechnician, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const email = req.authUser!.email.toLowerCase();
    const mine = db.services
      .filter((s) => s.technicianEmail.toLowerCase() === email)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((s) => enrichService(s, db));
    res.json({ services: mine, freeLimit: FREE_TECHNICIAN_SERVICE_LIMIT, plan: req.authUser!.plan });
  });

  app.get('/api/services/:id', (req, res) => {
    const db = getDb();
    const raw = db.services.find((s) => s._id === req.params.id);
    if (!raw || raw.approvalStatus !== 'approved' || !raw.isAvailable) {
      res.status(404).json({ error: 'Service not found or currently unavailable.' });
      return;
    }
    const service = enrichService(raw, db);
    const tech = db.users.find((u) => u.email.toLowerCase() === raw.technicianEmail.toLowerCase());
    const reviews = db.bookings
      .filter((b) => b.serviceId === raw._id && b.review)
      .map((b) => ({
        _id: b._id,
        customerName: b.customerName,
        rating: b.review!.rating,
        comment: b.review!.comment,
        createdAt: b.review!.createdAt,
      }));
    res.json({
      service,
      technician: tech
        ? {
            name: tech.name,
            email: tech.email,
            image: tech.image,
            area: tech.area,
            bio: tech.bio,
            plan: tech.plan,
          }
        : null,
      reviews,
    });
  });

  // ==========================================
  // TECHNICIAN SERVICE CRUD ROUTES
  // ==========================================
  app.post('/api/services', verifyToken, verifyTechnician, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const tech = req.authUser!;
    const currentCount = db.services.filter(
      (s) => s.technicianEmail.toLowerCase() === tech.email.toLowerCase()
    ).length;

    if (tech.plan !== 'pro' && currentCount >= FREE_TECHNICIAN_SERVICE_LIMIT) {
      res.status(403).json({
        error: `Free plan allows up to ${FREE_TECHNICIAN_SERVICE_LIMIT} services. Upgrade to Verified Pro for unlimited listings.`,
      });
      return;
    }

    const title = sanitizeString(req.body?.title, 120);
    const category = req.body?.category as ServiceCategory;
    const description = sanitizeString(req.body?.description, 1000);
    const basePrice = Number(req.body?.basePrice);
    const estimatedDuration = sanitizeString(req.body?.estimatedDuration, 60);
    const serviceMode = req.body?.serviceMode as ServiceMode;
    const serviceArea = sanitizeString(req.body?.serviceArea, 120);
    const image = sanitizeString(req.body?.image, 400);

    if (!title || title.length < 4) {
      res.status(400).json({ error: 'Service title must be at least 4 characters.' });
      return;
    }
    if (!SERVICE_CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Please select a valid repair category.' });
      return;
    }
    if (!description || description.length < 15) {
      res.status(400).json({ error: 'Description must be at least 15 characters.' });
      return;
    }
    if (!Number.isFinite(basePrice) || basePrice <= 0) {
      res.status(400).json({ error: 'Base price must be a positive number.' });
      return;
    }
    if (!estimatedDuration) {
      res.status(400).json({ error: 'Estimated duration is required.' });
      return;
    }
    if (!SERVICE_MODES.includes(serviceMode)) {
      res.status(400).json({ error: 'Please choose Home Visit or Shop Drop-off.' });
      return;
    }
    if (!serviceArea) {
      res.status(400).json({ error: 'Service area is required.' });
      return;
    }

    const validImage =
      image === '' ||
      image.startsWith('/uploads/') ||
      image.startsWith('https://i.ibb.co/') ||
      image.startsWith('https://ibb.co/')
        ? image
        : '';

    const created: RepairService = {
      _id: generateId('svc'),
      title,
      category,
      description,
      image: validImage,
      basePrice: Math.round(basePrice * 100) / 100,
      estimatedDuration,
      serviceMode,
      serviceArea,
      technicianName: tech.name,
      technicianEmail: tech.email,
      approvalStatus: 'pending',
      isAvailable: true,
      createdAt: new Date().toISOString(),
    };

    db.services.unshift(created);
    saveDb(db);
    res.status(201).json({ service: enrichService(created, db) });
  });

  app.patch('/api/services/:id', verifyToken, verifyTechnician, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const svc = db.services.find((s) => s._id === req.params.id);
    if (!svc) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    if (svc.technicianEmail.toLowerCase() !== req.authUser!.email.toLowerCase()) {
      res.status(403).json({ error: 'You can only edit your own services.' });
      return;
    }

    const title = sanitizeString(req.body?.title, 120);
    const category = req.body?.category as ServiceCategory;
    const description = sanitizeString(req.body?.description, 1000);
    const basePrice = Number(req.body?.basePrice);
    const estimatedDuration = sanitizeString(req.body?.estimatedDuration, 60);
    const serviceMode = req.body?.serviceMode as ServiceMode;
    const serviceArea = sanitizeString(req.body?.serviceArea, 120);

    if (!title || title.length < 4) {
      res.status(400).json({ error: 'Service title must be at least 4 characters.' });
      return;
    }
    if (!SERVICE_CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Invalid service category.' });
      return;
    }
    if (!description || description.length < 15) {
      res.status(400).json({ error: 'Description must be at least 15 characters.' });
      return;
    }
    if (!Number.isFinite(basePrice) || basePrice <= 0) {
      res.status(400).json({ error: 'Base price must be greater than $0.' });
      return;
    }
    if (!SERVICE_MODES.includes(serviceMode)) {
      res.status(400).json({ error: 'Invalid service mode.' });
      return;
    }

    svc.title = title;
    svc.category = category;
    svc.description = description;
    svc.basePrice = Math.round(basePrice * 100) / 100;
    svc.estimatedDuration = estimatedDuration || svc.estimatedDuration;
    svc.serviceMode = serviceMode;
    svc.serviceArea = serviceArea || svc.serviceArea;
    if (typeof req.body?.image === 'string') {
      const img = req.body.image.trim();
      if (img === '' || img.startsWith('/uploads/') || img.startsWith('https://i.ibb.co/')) {
        svc.image = img;
      }
    }
    // Business rule: editing a service returns it to pending admin approval
    svc.approvalStatus = 'pending';
    saveDb(db);
    res.json({ service: enrichService(svc, db) });
  });

  app.patch(
    '/api/services/:id/availability',
    verifyToken,
    verifyTechnician,
    (req: AuthenticatedRequest, res) => {
      const db = getDb();
      const svc = db.services.find((s) => s._id === req.params.id);
      if (!svc) {
        res.status(404).json({ error: 'Service not found.' });
        return;
      }
      if (svc.technicianEmail.toLowerCase() !== req.authUser!.email.toLowerCase()) {
        res.status(403).json({ error: 'You can only toggle your own services.' });
        return;
      }
      svc.isAvailable = Boolean(req.body?.isAvailable);
      saveDb(db);
      res.json({ service: enrichService(svc, db) });
    }
  );

  app.delete('/api/services/:id', verifyToken, verifyTechnician, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const idx = db.services.findIndex((s) => s._id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    if (db.services[idx].technicianEmail.toLowerCase() !== req.authUser!.email.toLowerCase()) {
      res.status(403).json({ error: 'You can only delete your own services.' });
      return;
    }
    db.services.splice(idx, 1);
    saveDb(db);
    res.json({ ok: true });
  });

  // ==========================================
  // BOOKINGS ROUTES (Customer & Technician)
  // ==========================================
  app.post('/api/bookings', verifyToken, verifyCustomer, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const customer = req.authUser!;
    const serviceId = sanitizeString(req.body?.serviceId, 80);
    const customerPhone = sanitizeString(req.body?.customerPhone, 40);
    const address = sanitizeString(req.body?.address, 250);
    const preferredDate = sanitizeString(req.body?.preferredDate, 20);
    const problemDescription = sanitizeString(req.body?.problemDescription, 1000);

    const svc = db.services.find((s) => s._id === serviceId);
    if (!svc || svc.approvalStatus !== 'approved' || !svc.isAvailable) {
      res.status(404).json({ error: 'This repair service is not available for booking.' });
      return;
    }
    if (svc.technicianEmail.toLowerCase() === customer.email.toLowerCase()) {
      res.status(403).json({ error: 'You cannot request your own service.' });
      return;
    }
    if (hasActiveRequestForService(db.bookings, svc._id, customer.email)) {
      res.status(409).json({ error: 'You already have an active request for this service' });
      return;
    }
    if (!customerPhone || customerPhone.length < 6) {
      res.status(400).json({ error: 'Please enter a valid contact phone number.' });
      return;
    }
    if (!address || address.length < 6) {
      res.status(400).json({ error: 'Please enter a complete service or pickup address.' });
      return;
    }
    if (!isFutureOrTodayDate(preferredDate)) {
      res.status(400).json({ error: 'Preferred date must be today or a future date.' });
      return;
    }
    if (problemDescription.length < 20) {
      res.status(400).json({ error: 'Problem description must be at least 20 characters.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const ticketNum = db.nextTicketNumber++;
    const booking: Booking = {
      _id: generateId('bkg'),
      ticketCode: `#FM-${ticketNum}`,
      serviceId: svc._id,
      serviceTitle: svc.title,
      serviceImage: svc.image,
      category: svc.category,
      basePrice: svc.basePrice,
      technicianName: svc.technicianName,
      technicianEmail: svc.technicianEmail,
      customerName: customer.name,
      customerEmail: customer.email,
      customerPhone,
      address,
      preferredDate,
      problemDescription,
      status: 'requested',
      finalAmount: svc.basePrice,
      paymentStatus: 'unpaid',
      statusHistory: [{ status: 'requested', changedAt: nowIso }],
      createdAt: nowIso,
    };

    db.bookings.unshift(booking);
    saveDb(db);
    res.status(201).json({ booking });
  });

  app.get('/api/bookings/my', verifyToken, verifyCustomer, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const email = req.authUser!.email.toLowerCase();
    const statusFilter = typeof req.query.status === 'string' ? req.query.status : 'all';
    let list = db.bookings.filter((b) => b.customerEmail.toLowerCase() === email);
    if (statusFilter && statusFilter !== 'all') {
      list = list.filter((b) => b.status === statusFilter);
    }
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({ bookings: list });
  });

  app.patch(
    '/api/bookings/:id/cancel',
    verifyToken,
    verifyCustomer,
    (req: AuthenticatedRequest, res) => {
      const db = getDb();
      const booking = db.bookings.find((b) => b._id === req.params.id);
      if (!booking) {
        res.status(404).json({ error: 'Booking not found.' });
        return;
      }

      const isOwner = booking.customerEmail.toLowerCase() === req.authUser!.email.toLowerCase();
      const check = canTransitionStatus({
        currentStatus: booking.status,
        nextStatus: 'cancelled',
        actorRole: req.authUser!.role,
        isOwner,
      });

      if (!check.allowed) {
        res.status(isOwner ? 400 : 403).json({ error: check.reason });
        return;
      }

      booking.status = 'cancelled';
      booking.statusHistory.push({ status: 'cancelled', changedAt: new Date().toISOString() });
      saveDb(db);
      res.json({ booking });
    }
  );

  app.post(
    '/api/bookings/:id/review',
    verifyToken,
    verifyCustomer,
    (req: AuthenticatedRequest, res) => {
      const db = getDb();
      const booking = db.bookings.find((b) => b._id === req.params.id);
      if (!booking) {
        res.status(404).json({ error: 'Booking not found.' });
        return;
      }
      if (booking.customerEmail.toLowerCase() !== req.authUser!.email.toLowerCase()) {
        res.status(403).json({ error: 'You can only review your own bookings.' });
        return;
      }
      if (booking.status !== 'completed' || booking.paymentStatus !== 'paid') {
        res.status(400).json({ error: 'You can leave a review only after the repair is paid.' });
        return;
      }

      const rating = Number(req.body?.rating);
      const comment = sanitizeString(req.body?.comment, 500);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
        return;
      }
      if (comment.length < 5) {
        res.status(400).json({ error: 'Please write at least 5 characters for your review.' });
        return;
      }

      booking.review = {
        rating,
        comment,
        createdAt: new Date().toISOString(),
      };
      saveDb(db);
      res.json({ booking });
    }
  );

  app.get(
    '/api/bookings/technician',
    verifyToken,
    verifyTechnician,
    (req: AuthenticatedRequest, res) => {
      const db = getDb();
      const email = req.authUser!.email.toLowerCase();
      const statusFilter = typeof req.query.status === 'string' ? req.query.status : 'all';
      let list = db.bookings.filter((b) => b.technicianEmail.toLowerCase() === email);
      if (statusFilter && statusFilter !== 'all') {
        list = list.filter((b) => b.status === statusFilter);
      }
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      res.json({ bookings: list });
    }
  );

  app.patch(
    '/api/bookings/:id/status',
    verifyToken,
    verifyTechnician,
    (req: AuthenticatedRequest, res) => {
      const db = getDb();
      const booking = db.bookings.find((b) => b._id === req.params.id);
      if (!booking) {
        res.status(404).json({ error: 'Booking not found.' });
        return;
      }

      const nextStatus = req.body?.status as BookingStatus;
      const finalAmount =
        req.body?.finalAmount !== undefined ? Number(req.body.finalAmount) : undefined;
      const isOwner = booking.technicianEmail.toLowerCase() === req.authUser!.email.toLowerCase();

      const check = canTransitionStatus({
        currentStatus: booking.status,
        nextStatus,
        actorRole: req.authUser!.role,
        isOwner,
        finalAmount,
      });

      if (!check.allowed) {
        res.status(isOwner ? 400 : 403).json({ error: check.reason });
        return;
      }

      booking.status = nextStatus;
      if (nextStatus === 'completed' && typeof finalAmount === 'number') {
        booking.finalAmount = Math.round(finalAmount * 100) / 100;
      }
      booking.statusHistory.push({ status: nextStatus, changedAt: new Date().toISOString() });
      saveDb(db);
      res.json({ booking });
    }
  );

  // ==========================================
  // PAYMENTS ROUTES (Stripe Test Mode + Idempotency)
  // ==========================================
  app.post(
    '/api/payments/create-checkout-session',
    verifyToken,
    verifyCustomer,
    async (req: AuthenticatedRequest, res) => {
      const db = getDb();
      const bookingId = sanitizeString(req.body?.bookingId, 80);
      const booking = db.bookings.find((b) => b._id === bookingId);
      if (!booking) {
        res.status(404).json({ error: 'Booking not found.' });
        return;
      }

      // Server-enforced payment gate — NEVER trust client amount
      const gate = canPayBooking(booking, req.authUser!.email);
      if (!gate.allowed) {
        res.status(403).json({ error: gate.reason });
        return;
      }

      const appUrl =
        process.env.APP_URL?.trim() ||
        `${req.protocol}://${req.headers['x-forwarded-host'] || req.headers.host}`;
      const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();

      if (stripeKey) {
        try {
          const params = new URLSearchParams();
          params.set('mode', 'payment');
          params.set('customer_email', req.authUser!.email);
          params.set('success_url', `${appUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`);
          params.set('cancel_url', `${appUrl}/payment/cancel`);
          params.set('line_items[0][quantity]', '1');
          params.set('line_items[0][price_data][currency]', 'usd');
          params.set(
            'line_items[0][price_data][unit_amount]',
            String(Math.round(booking.finalAmount * 100))
          );
          params.set('line_items[0][price_data][product_data][name]', booking.serviceTitle);
          params.set('metadata[bookingId]', booking._id);
          params.set('metadata[customerEmail]', req.authUser!.email);

          const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${stripeKey}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: params,
          });
          const stripeData = (await stripeRes.json()) as { id?: string; url?: string; error?: { message?: string } };
          if (stripeRes.ok && stripeData.id && stripeData.url) {
            db.checkoutSessions.push({
              sessionId: stripeData.id,
              mode: 'repair',
              bookingId: booking._id,
              serviceTitle: booking.serviceTitle,
              customerEmail: booking.customerEmail,
              customerName: booking.customerName,
              technicianEmail: booking.technicianEmail,
              technicianName: booking.technicianName,
              amount: booking.finalAmount,
              currency: 'usd',
              status: 'open',
              createdAt: new Date().toISOString(),
            });
            saveDb(db);
            res.json({ sessionId: stripeData.id, url: stripeData.url, external: true });
            return;
          }
        } catch (err) {
          console.error('Stripe API error, falling back to test checkout:', err);
        }
      }

      const sessionId = `cs_test_${crypto.randomBytes(12).toString('hex')}`;
      const session: CheckoutSessionRecord = {
        sessionId,
        mode: 'repair',
        bookingId: booking._id,
        serviceTitle: booking.serviceTitle,
        customerEmail: booking.customerEmail,
        customerName: booking.customerName,
        technicianEmail: booking.technicianEmail,
        technicianName: booking.technicianName,
        amount: booking.finalAmount,
        currency: 'usd',
        status: 'open',
        createdAt: new Date().toISOString(),
      };
      db.checkoutSessions.push(session);
      saveDb(db);

      res.json({ sessionId, url: `/checkout/${sessionId}`, external: false });
    }
  );

  app.post(
    '/api/payments/create-pro-session',
    verifyToken,
    verifyTechnician,
    (req: AuthenticatedRequest, res) => {
      const db = getDb();
      const tech = req.authUser!;
      if (tech.plan === 'pro') {
        res.status(400).json({ error: 'You already have an active Verified Pro plan.' });
        return;
      }

      const sessionId = `cs_test_pro_${crypto.randomBytes(10).toString('hex')}`;
      const session: CheckoutSessionRecord = {
        sessionId,
        mode: 'pro_subscription',
        serviceTitle: 'Verified Pro Technician Plan',
        customerEmail: tech.email,
        customerName: tech.name,
        technicianEmail: 'admin@fixmate.com',
        technicianName: 'FixMate Platform',
        amount: PRO_PLAN_PRICE_USD,
        currency: 'usd',
        status: 'open',
        createdAt: new Date().toISOString(),
      };
      db.checkoutSessions.push(session);
      saveDb(db);
      res.json({ sessionId, url: `/checkout/${sessionId}`, external: false });
    }
  );

  app.get('/api/payments/session/:sessionId', verifyToken, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const session = db.checkoutSessions.find((s) => s.sessionId === req.params.sessionId);
    if (!session) {
      res.status(404).json({ error: 'Checkout session not found.' });
      return;
    }
    if (session.customerEmail.toLowerCase() !== req.authUser!.email.toLowerCase()) {
      res.status(403).json({ error: 'You do not have access to this checkout session.' });
      return;
    }
    res.json({ session });
  });

  app.post('/api/payments/complete-test-session', verifyToken, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const sessionId = sanitizeString(req.body?.sessionId, 120);
    const cardNumber = sanitizeString(req.body?.cardNumber, 30).replace(/\s+/g, '');
    const expiry = sanitizeString(req.body?.expiry, 10);
    const cvc = sanitizeString(req.body?.cvc, 6);
    const cardholderName = sanitizeString(req.body?.cardholderName, 100);

    const session = db.checkoutSessions.find((s) => s.sessionId === sessionId);
    if (!session) {
      res.status(404).json({ error: 'Checkout session not found.' });
      return;
    }
    if (session.customerEmail.toLowerCase() !== req.authUser!.email.toLowerCase()) {
      res.status(403).json({ error: 'Forbidden checkout session.' });
      return;
    }
    if (!/^\d{16}$/.test(cardNumber)) {
      res.status(400).json({ error: 'Enter a valid 16-digit test card number (e.g. 4242 4242 4242 4242).' });
      return;
    }
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) {
      res.status(400).json({ error: 'Enter a valid expiry date in MM/YY format.' });
      return;
    }
    if (!/^\d{3,4}$/.test(cvc)) {
      res.status(400).json({ error: 'Enter a valid 3 or 4 digit CVC.' });
      return;
    }
    if (cardholderName.length < 2) {
      res.status(400).json({ error: 'Cardholder name is required.' });
      return;
    }

    if (session.mode === 'repair' && session.bookingId) {
      const booking = db.bookings.find((b) => b._id === session.bookingId);
      if (!booking) {
        res.status(404).json({ error: 'Associated booking no longer exists.' });
        return;
      }
      if (booking.paymentStatus !== 'paid') {
        const gate = canPayBooking(booking, req.authUser!.email);
        if (!gate.allowed) {
          res.status(403).json({ error: gate.reason });
          return;
        }
      }
    }

    const { payment } = finalizePaidSession(session);
    res.json({ sessionId: session.sessionId, payment });
  });

  app.get('/api/payments/verify', verifyToken, async (req: AuthenticatedRequest, res) => {
    const sessionId = sanitizeString(req.query.session_id, 120);
    if (!sessionId) {
      res.status(400).json({ error: 'Missing session_id parameter.' });
      return;
    }
    const db = getDb();
    const existingPayment = db.payments.find((p) => p.stripeSessionId === sessionId);
    if (existingPayment) {
      if (
        existingPayment.customerEmail.toLowerCase() !== req.authUser!.email.toLowerCase() &&
        req.authUser!.role !== 'admin'
      ) {
        res.status(403).json({ error: 'Forbidden payment record.' });
        return;
      }
      res.json({ payment: existingPayment, verified: true });
      return;
    }

    const session = db.checkoutSessions.find((s) => s.sessionId === sessionId);
    if (!session) {
      res.status(404).json({ error: 'Payment session not found.' });
      return;
    }
    if (session.customerEmail.toLowerCase() !== req.authUser!.email.toLowerCase()) {
      res.status(403).json({ error: 'Forbidden payment session.' });
      return;
    }

    const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
    if (stripeKey && !sessionId.startsWith('cs_test_pro_') && session.status !== 'paid') {
      try {
        const stripeRes = await fetch(
          `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
          { headers: { Authorization: `Bearer ${stripeKey}` } }
        );
        const stripeData = (await stripeRes.json()) as {
          payment_status?: string;
          payment_intent?: string;
        };
        if (stripeData.payment_status === 'paid') {
          session.transactionId = stripeData.payment_intent || undefined;
          const { payment } = finalizePaidSession(session);
          res.json({ payment, verified: true });
          return;
        }
      } catch (err) {
        console.error('Stripe verify error:', err);
      }
    }

    if (session.status === 'paid') {
      const { payment } = finalizePaidSession(session);
      res.json({ payment, verified: true });
      return;
    }

    res.status(400).json({ error: 'Payment has not been completed yet.' });
  });

  app.get('/api/payments/my', verifyToken, verifyCustomer, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const email = req.authUser!.email.toLowerCase();
    const list = db.payments
      .filter((p) => p.customerEmail.toLowerCase() === email && p.type === 'repair')
      .sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime());
    res.json({ payments: list });
  });

  // ==========================================
  // ADMIN ROUTES
  // ==========================================
  app.get('/api/admin/overview', verifyToken, verifyAdmin, (_req, res) => {
    const db = getDb();
    const totalUsers = db.users.length;
    const totalTechnicians = db.users.filter((u) => u.role === 'technician').length;
    const pendingServicesList = db.services.filter((s) => s.approvalStatus === 'pending');
    const totalRevenue = db.payments.reduce((acc, p) => acc + p.amount, 0);

    const statusCounts = {
      requested: db.bookings.filter((b) => b.status === 'requested').length,
      accepted: db.bookings.filter((b) => b.status === 'accepted').length,
      'in-progress': db.bookings.filter((b) => b.status === 'in-progress').length,
      completed: db.bookings.filter((b) => b.status === 'completed').length,
      rejected: db.bookings.filter((b) => b.status === 'rejected').length,
      cancelled: db.bookings.filter((b) => b.status === 'cancelled').length,
    };

    res.json({
      totalUsers,
      totalTechnicians,
      pendingServices: pendingServicesList.length,
      totalRevenue,
      pendingServicesQueue: pendingServicesList,
      statusCounts,
    });
  });

  app.get('/api/admin/users', verifyToken, verifyAdmin, (_req, res) => {
    const db = getDb();
    res.json({ users: db.users.map(toPublicUser) });
  });

  app.patch('/api/admin/users/:id/role', verifyToken, verifyAdmin, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const targetId = req.params.id;
    const nextRole = req.body?.role as UserRole;
    if (!['customer', 'technician', 'admin'].includes(nextRole)) {
      res.status(400).json({ error: 'Invalid role value.' });
      return;
    }
    if (targetId === req.authUser!._id) {
      res.status(400).json({ error: 'You cannot change your own admin role.' });
      return;
    }
    const target = db.users.find((u) => u._id === targetId);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    target.role = nextRole;
    saveDb(db);
    res.json({ user: toPublicUser(target) });
  });

  app.get('/api/admin/services', verifyToken, verifyAdmin, (req, res) => {
    const db = getDb();
    const statusFilter = typeof req.query.status === 'string' ? req.query.status : 'all';
    let list = db.services.map((s) => enrichService(s, db));
    if (statusFilter && statusFilter !== 'all') {
      list = list.filter((s) => s.approvalStatus === statusFilter);
    }
    // Pending first, then newest
    const orderWeight = { pending: 0, approved: 1, rejected: 2 };
    list.sort((a, b) => {
      const diff = orderWeight[a.approvalStatus] - orderWeight[b.approvalStatus];
      if (diff !== 0) return diff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    res.json({ services: list });
  });

  app.patch('/api/admin/services/:id/approval', verifyToken, verifyAdmin, (req, res) => {
    const db = getDb();
    const svc = db.services.find((s) => s._id === req.params.id);
    if (!svc) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    const nextStatus = req.body?.approvalStatus;
    if (nextStatus !== 'approved' && nextStatus !== 'rejected') {
      res.status(400).json({ error: 'Approval status must be approved or rejected.' });
      return;
    }
    svc.approvalStatus = nextStatus;
    saveDb(db);
    res.json({ service: enrichService(svc, db) });
  });

  app.get('/api/admin/bookings', verifyToken, verifyAdmin, (req, res) => {
    const db = getDb();
    const statusFilter = typeof req.query.status === 'string' ? req.query.status : 'all';
    let list = [...db.bookings];
    if (statusFilter && statusFilter !== 'all') {
      list = list.filter((b) => b.status === statusFilter);
    }
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({ bookings: list });
  });

  app.get('/api/admin/payments', verifyToken, verifyAdmin, (_req, res) => {
    const db = getDb();
    const payments = [...db.payments].sort(
      (a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime()
    );
    const totalRevenue = payments.reduce((acc, p) => acc + p.amount, 0);
    res.json({ payments, totalRevenue });
  });

  // Catch-all for unknown /api routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // ==========================================
  // FRONTEND SERVING (Vite dev middleware or built dist/)
  // ==========================================
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FixMate server running on http://localhost:${PORT}`);
  });
}

createApp();
