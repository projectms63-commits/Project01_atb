const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const path = require('path');

const env = require('./config/env');
const { checkPostgresHealth } = require('./config/postgres');
const { checkMongoHealth } = require('./config/mongodb');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const catalogRoutes = require('./routes/catalogRoutes');
const cartWishlistRoutes = require('./routes/cartWishlistRoutes');
const orderPaymentRoutes = require('./routes/orderPaymentRoutes');
const customDesignRoutes = require('./routes/customDesignRoutes');
const shippingRoutes = require('./routes/shippingRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const allowedOrigins = env.clientUrl.split(',').map((o) => o.trim());
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return cb(null, true);
      }
      if (env.nodeEnv === 'development' && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) {
        return cb(null, true);
      }
      return cb(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.nodeEnv === 'development' ? 2000 : 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please slow down and try again.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.nodeEnv === 'development' ? 200 : 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Please try again later.' },
});

app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/forgot-password', authLimiter);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());
app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

// Serve uploaded images safely
app.use('/uploads', express.static(path.resolve(__dirname, 'uploads')));

// Health check covering BOTH PostgreSQL and MongoDB independently
app.get('/api/health', async (req, res) => {
  const [postgres, mongodb] = await Promise.all([checkPostgresHealth(), checkMongoHealth()]);
  const allHealthy = postgres.connected && mongodb.connected;
  const degraded = postgres.connected && !mongodb.connected;

  res.status(postgres.connected ? 200 : 503).json({
    success: postgres.connected,
    service: 'ARCHITHA Thread Bangles API',
    status: allHealthy ? 'healthy' : degraded ? 'degraded' : 'unhealthy',
    timestamp: new Date().toISOString(),
    databases: {
      postgresql: postgres,
      mongodb,
    },
  });
});

// Mount API Routes
app.use('/api/auth', authRoutes);
app.use('/api', catalogRoutes);
app.use('/api', cartWishlistRoutes);
app.use('/api', orderPaymentRoutes);
app.use('/api/custom-designs', customDesignRoutes);
app.use('/api/shipping', shippingRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
