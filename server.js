
require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const bcrypt = require('bcryptjs');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.set('trust proxy', 1);

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/campus_lost_found';

const categories = [
  'Electronics', 'ID & Cards', 'Bags', 'Books',
  'Clothing', 'Accessories', 'Keys', 'Other'
];

const statuses = ['Open', 'Claim pending', 'Returned', 'Closed'];

const isProduction = process.env.NODE_ENV === 'production';

if (isProduction && !process.env.SESSION_SECRET) {
  console.error('SESSION_SECRET must be configured in production.');
  process.exit(1);
}

// ===============================
// DATABASE MODELS
// ===============================

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 8 },
  role: { type: String, enum: ['user', 'admin'], default: 'user' }
}, { timestamps: true });

const itemSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 100 },
  type: { type: String, enum: ['Lost', 'Found'], required: true },
  category: { type: String, enum: categories, required: true },
  description: { type: String, required: true, trim: true, maxlength: 1200 },
  location: { type: String, required: true, trim: true, maxlength: 120 },
  date: { type: Date, required: true },
  imageUrl: { type: String, trim: true, maxlength: 500 },
  status: { type: String, enum: statuses, default: 'Open' },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

const claimSchema = new mongoose.Schema({
  item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
  claimant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  message: { type: String, required: true, trim: true, maxlength: 1000 },
  status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' }
}, { timestamps: true });

claimSchema.index({ item: 1, claimant: 1 }, { unique: true });

const User = mongoose.model('User', userSchema);
const Item = mongoose.model('Item', itemSchema);
const Claim = mongoose.model('Claim', claimSchema);

// ===============================
// MIDDLEWARE
// ===============================

app.disable('x-powered-by');

app.use(helmet({
  contentSecurityPolicy: false
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));

app.use(session({
  name: 'campus.sid',
  secret: process.env.SESSION_SECRET || 'development-only-change-this-secret',
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: MONGODB_URI,
    collectionName: 'sessions'
  }),
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
    maxAge: 1000 * 60 * 60 * 8,
    path: '/'
  }
}));

app.use('/api/auth', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false
}));

app.use(express.static(path.join(__dirname, 'public')));

// ===============================
// HELPER FUNCTIONS
// ===============================

const asyncRoute = fn =>
  (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);

const auth = (req, res, next) => {
  if (req.session && req.session.user) {
    return next();
  }

  return res.status(401).json({
    error: 'Please sign in to continue.'
  });
};

const admin = (req, res, next) => {
  if (req.session?.user?.role === 'admin') {
    return next();
  }

  return res.status(403).json({
    error: 'Administrator access required.'
  });
};

const cleanUser = user => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role
});

const escapeRegex = value =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Explicitly save session before sending login/register response.
const saveSession = req =>
  new Promise((resolve, reject) => {
    req.session.save(err => {
      if (err) return reject(err);
      resolve();
    });
  });

// ===============================
// HEALTH AND STATISTICS
// ===============================

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    database: mongoose.connection.readyState === 1
      ? 'connected'
      : 'connecting'
  });
});

app.get('/api/stats', asyncRoute(async (req, res) => {
  const [items, returned] = await Promise.all([
    Item.countDocuments(),
    Item.countDocuments({ status: 'Returned' })
  ]);

  res.json({ items, returned });
}));

// ===============================
// AUTHENTICATION
// ===============================

app.get('/api/auth/me', (req, res) => {
  res.set('Cache-Control', 'no-store');

  res.json({
    user: req.session?.user || null
  });
});

app.post('/api/auth/register', asyncRoute(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (
    name.length < 2 ||
    name.length > 80 ||
    !/^\S+@\S+\.\S+$/.test(email) ||
    password.length < 8
  ) {
    return res.status(400).json({
      error: 'Enter a name, valid email, and password of at least 8 characters.'
    });
  }

  if (await User.exists({ email })) {
    return res.status(409).json({
      error: 'An account with this email already exists.'
    });
  }

  const user = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 12)
  });

  req.session.user = cleanUser(user);

  await saveSession(req);

  res.status(201).json({
    user: req.session.user
  });
}));

app.post('/api/auth/login', asyncRoute(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  const user = await User.findOne({ email });

  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({
      error: 'Email or password is incorrect.'
    });
  }

  req.session.user = cleanUser(user);

  await saveSession(req);

  res.set('Cache-Control', 'no-store');

  res.json({
    user: req.session.user
  });
}));

app.post('/api/auth/logout', (req, res, next) => {
  req.session.destroy(err => {
    if (err) return next(err);

    res.clearCookie('campus.sid', {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: isProduction
    });

    res.json({
      message: 'Signed out.'
    });
  });
});

// ===============================
// ITEMS
// ===============================

app.get('/api/items', asyncRoute(async (req, res) => {
  const { q, category, location, type, sort = 'newest', status } = req.query;

  const filter = {};

  if (q) {
    filter.$or = ['title', 'description', 'location'].map(k => ({
      [k]: {
        $regex: escapeRegex(String(q).slice(0, 80)),
        $options: 'i'
      }
    }));
  }

  if (category && categories.includes(category)) {
    filter.category = category;
  }

  if (location) {
    filter.location = {
      $regex: escapeRegex(String(location).slice(0, 80)),
      $options: 'i'
    };
  }

  if (['Lost', 'Found'].includes(type)) {
    filter.type = type;
  }

  if (statuses.includes(status)) {
    filter.status = status;
  }

  const order = sort === 'oldest' ? 1 : -1;

  const items = await Item.find(filter)
    .sort({ date: order, createdAt: -1 })
    .limit(100)
    .populate('owner', 'name');

  res.json({ items });
}));

app.get('/api/items/:id', asyncRoute(async (req, res) => {
  const item = await Item.findById(req.params.id)
    .populate('owner', 'name');

  if (!item) {
    return res.status(404).json({
      error: 'Item not found.'
    });
  }

  res.json({ item });
}));

// REPORT LOST OR FOUND ITEM
app.post('/api/items', auth, asyncRoute(async (req, res) => {
  const {
    title,
    type,
    category,
    description,
    location,
    date,
    imageUrl
  } = req.body;

  if (
    typeof title !== 'string' ||
    title.trim().length < 3 ||
    !['Lost', 'Found'].includes(type) ||
    !categories.includes(category) ||
    typeof description !== 'string' ||
    description.trim().length < 8 ||
    typeof location !== 'string' ||
    !location.trim() ||
    !date ||
    Number.isNaN(Date.parse(date))
  ) {
    return res.status(400).json({
      error: 'Complete all required fields with valid values.'
    });
  }

  if (
    imageUrl &&
    (typeof imageUrl !== 'string' ||
      !/^https:\/\//i.test(imageUrl) ||
      imageUrl.length > 500)
  ) {
    return res.status(400).json({
      error: 'Image URL must use HTTPS.'
    });
  }

  const item = await Item.create({
    title: title.trim(),
    type,
    category,
    description: description.trim(),
    location: location.trim(),
    date,
    imageUrl,
    owner: req.session.user.id
  });

  const titlePattern = title.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(escapeRegex)
    .join('|');

  const similar = await Item.find({
    _id: { $ne: item._id },
    title: { $regex: titlePattern, $options: 'i' },
    category,
    location: {
      $regex: escapeRegex(location.trim()),
      $options: 'i'
    },
    status: 'Open'
  })
    .limit(3)
    .select('title type location date');

  res.status(201).json({
    item,
    possibleDuplicates: similar
  });
}));

app.patch('/api/items/:id', auth, asyncRoute(async (req, res) => {
  const item = await Item.findById(req.params.id);

  if (!item) {
    return res.status(404).json({
      error: 'Item not found.'
    });
  }

  if (
    item.owner.toString() !== req.session.user.id &&
    req.session.user.role !== 'admin'
  ) {
    return res.status(403).json({
      error: 'You can only update your own listing.'
    });
  }

  const allowed = [
    'title', 'category', 'description',
    'location', 'date', 'imageUrl', 'status'
  ];

  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      item[key] = req.body[key];
    }
  }

  if (
    item.status === 'Returned' &&
    !['Returned', 'Closed'].includes(req.body.status) &&
    req.body.status !== undefined
  ) {
    return res.status(400).json({
      error: 'Invalid status.'
    });
  }

  await item.save();

  res.json({ item });
}));

app.delete('/api/items/:id', auth, asyncRoute(async (req, res) => {
  const item = await Item.findById(req.params.id);

  if (!item) {
    return res.status(404).json({
      error: 'Item not found.'
    });
  }

  if (
    item.owner.toString() !== req.session.user.id &&
    req.session.user.role !== 'admin'
  ) {
    return res.status(403).json({
      error: 'You can only remove your own listing.'
    });
  }

  await Claim.deleteMany({ item: item._id });
  await item.deleteOne();

  res.json({
    message: 'Listing removed.'
  });
}));

// ===============================
// CLAIMS
// ===============================

app.post('/api/items/:id/claims', auth, asyncRoute(async (req, res) => {
  const item = await Item.findById(req.params.id);

  if (!item) {
    return res.status(404).json({
      error: 'Item not found.'
    });
  }

  if (item.owner.toString() === req.session.user.id) {
    return res.status(400).json({
      error: 'You cannot claim your own listing.'
    });
  }

  if (item.status !== 'Open') {
    return res.status(409).json({
      error: 'This listing is not open for claims.'
    });
  }

  const message = String(req.body.message || '').trim();

  if (message.length < 10 || message.length > 1000) {
    return res.status(400).json({
      error: 'Claim message must be between 10 and 1000 characters.'
    });
  }

  if (await Claim.exists({
    item: item._id,
    claimant: req.session.user.id
  })) {
    return res.status(409).json({
      error: 'You already submitted a claim for this item.'
    });
  }

  const claim = await Claim.create({
    item: item._id,
    claimant: req.session.user.id,
    message
  });

  item.status = 'Claim pending';
  await item.save();

  res.status(201).json({ claim });
}));

app.get('/api/claims/mine', auth, asyncRoute(async (req, res) => {
  const claims = await Claim.find({
    claimant: req.session.user.id
  })
    .sort({ createdAt: -1 })
    .populate('item', 'title type location status')
    .populate('claimant', 'name');

  res.json({ claims });
}));

app.get('/api/claims/received', auth, asyncRoute(async (req, res) => {
  const owned = await Item.find({
    owner: req.session.user.id
  }).select('_id');

  const claims = await Claim.find({
    item: { $in: owned.map(x => x._id) }
  })
    .sort({ createdAt: -1 })
    .populate('item', 'title type location')
    .populate('claimant', 'name email');

  res.json({ claims });
}));

app.patch('/api/claims/:id', auth, asyncRoute(async (req, res) => {
  const claim = await Claim.findById(req.params.id).populate('item');

  if (!claim) {
    return res.status(404).json({
      error: 'Claim not found.'
    });
  }

  if (
    claim.item.owner.toString() !== req.session.user.id &&
    req.session.user.role !== 'admin'
  ) {
    return res.status(403).json({
      error: 'Only the listing owner can review this claim.'
    });
  }

  if (!['Approved', 'Rejected'].includes(req.body.status)) {
    return res.status(400).json({
      error: 'Status must be Approved or Rejected.'
    });
  }

  claim.status = req.body.status;
  await claim.save();

  claim.item.status =
    req.body.status === 'Approved' ? 'Returned' : 'Open';

  await claim.item.save();

  res.json({ claim });
}));

// ===============================
// USER DASHBOARD
// ===============================

app.get('/api/dashboard', auth, asyncRoute(async (req, res) => {
  const [myListings, myClaims, receivedClaims] = await Promise.all([
    Item.find({
      owner: req.session.user.id
    }).sort({ createdAt: -1 }),

    Claim.find({
      claimant: req.session.user.id
    })
      .sort({ createdAt: -1 })
      .populate('item', 'title type status'),

    Claim.find()
      .populate({
        path: 'item',
        match: { owner: req.session.user.id },
        select: 'title type location'
      })
      .populate('claimant', 'name email')
      .sort({ createdAt: -1 })
  ]);

  res.json({
    myListings,
    myClaims,
    receivedClaims: receivedClaims.filter(c => c.item)
  });
}));

// ===============================
// ADMIN
// ===============================

app.get('/api/admin/stats', auth, admin, asyncRoute(async (req, res) => {
  const [
    users,
    items,
    claims,
    openItems,
    pendingClaims,
    returned
  ] = await Promise.all([
    User.countDocuments(),
    Item.countDocuments(),
    Claim.countDocuments(),
    Item.countDocuments({ status: 'Open' }),
    Claim.countDocuments({ status: 'Pending' }),
    Item.countDocuments({ status: 'Returned' })
  ]);

  res.json({
    users,
    items,
    claims,
    openItems,
    pendingClaims,
    returned
  });
}));

app.get('/api/admin/items', auth, admin, asyncRoute(async (req, res) => {
  const items = await Item.find()
    .sort({ createdAt: -1 })
    .populate('owner', 'name email');

  res.json({ items });
}));

app.get('/api/admin/claims', auth, admin, asyncRoute(async (req, res) => {
  const claims = await Claim.find()
    .sort({ createdAt: -1 })
    .populate('item', 'title type')
    .populate('claimant', 'name email');

  res.json({ claims });
}));

// ===============================
// ERROR HANDLING
// ===============================

app.use('/api', (req, res) => {
  res.status(404).json({
    error: 'API route not found.'
  });
});

app.use((err, req, res, next) => {
  console.error(err);

  if (err.code === 11000) {
    return res.status(409).json({
      error: 'This record already exists.'
    });
  }

  if (
    err.name === 'ValidationError' ||
    err.name === 'CastError'
  ) {
    return res.status(400).json({
      error: 'Invalid input.'
    });
  }

  res.status(500).json({
    error: 'An unexpected server error occurred.'
  });
});

// ===============================
// DATABASE CONNECTION & SERVER
// ===============================

mongoose.connect(MONGODB_URI)
  .then(async () => {
    if (
      process.env.ADMIN_EMAIL &&
      process.env.ADMIN_PASSWORD &&
      process.env.ADMIN_PASSWORD.length >= 16 &&
      !process.env.ADMIN_PASSWORD.toLowerCase().startsWith('replace-') &&
      !(await User.exists({
        email: process.env.ADMIN_EMAIL.toLowerCase()
      }))
    ) {
      await User.create({
        name: 'Campus Administrator',
        email: process.env.ADMIN_EMAIL.toLowerCase(),
        password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12),
        role: 'admin'
      });

      console.log(
        `Administrator account initialized: ${process.env.ADMIN_EMAIL}`
      );
    } else if (
      process.env.ADMIN_EMAIL &&
      process.env.ADMIN_PASSWORD &&
      (
        process.env.ADMIN_PASSWORD.length < 16 ||
        process.env.ADMIN_PASSWORD.toLowerCase().startsWith('replace-')
      )
    ) {
      console.warn(
        'Set a unique ADMIN_PASSWORD of at least 16 characters; the admin account was not initialized.'
      );
    }

    app.listen(PORT, () => {
      console.log(`Campus Lost & Found running on port ${PORT}`);
    });
  })
  .catch(error => {
    console.error('Could not connect to MongoDB:', error.message);
    process.exit(1);
  });
