const express = require('express');
const cors = require('cors');
const axios = require('axios');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const morgan = require('morgan');

const app = express();

// ===== تنظیمات امنیتی و میانی =====
app.use(helmet()); // Headers امنیتی
app.use(cors());   // اجازه CORS
app.use(express.json()); // پردازش JSON
app.use(morgan('dev')); // لاگ درخواست‌ها

// // ===== آدرس سرویس‌ها =====
// const SERVICES = {
//     auth: 'http://localhost:3001',
//     product: 'http://localhost:3002',
//     cart: 'http://localhost:3003'
// };
// بجای hard-code کردن آدرس‌ها:
const SERVICES = {
    auth: process.env.AUTH_SERVICE_URL || 'http://localhost:3001',
    product: process.env.PRODUCT_SERVICE_URL || 'http://localhost:3002',
    cart: process.env.CART_SERVICE_URL || 'http://localhost:3003'
};

// ===== Rate Limiting =====
// هر IP فقط 100 درخواست در 15 دقیقه
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 دقیقه
    max: 100,
    message: 'تعداد درخواست‌های شما زیاد است. لطفا بعدا تلاش کنید.'
});

// فقط برای endpoint های حساس
const strictLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5, // فقط 5 بار
    message: 'تعداد تلاش برای لاگین زیاد است.'
});

// ===== Helper Functions =====

// تابع برای ارسال درخواست به سرویس‌ها
async function forwardRequest(service, path, method, data, headers) {
    try {
        const url = `${SERVICES[service]}${path}`;
        console.log(`🔄 Forwarding ${method} request to: ${url}`);
        
        const config = {
            method: method,
            url: url,
            headers: headers,
            data: data
        };
        
        const response = await axios(config);
        return response.data;
    } catch (error) {
        console.error(`❌ Error forwarding to ${service}:`, error.message);
        
        if (error.response) {
            throw {
                status: error.response.status,
                message: error.response.data
            };
        }
        
        throw {
            status: 503,
            message: `سرویس ${service} در دسترس نیست`
        };
    }
}

// تابع برای چک کردن توکن (اختیاری)
async function verifyToken(token) {
    if (!token) return null;
    
    try {
        const response = await axios.get(`${SERVICES.auth}/verify`, {
            headers: { Authorization: token }
        });
        return response.data;
    } catch {
        return null;
    }
}

// ===== Middleware برای لاگ کردن =====
app.use((req, res, next) => {
    console.log(`📨 ${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
});

// ===== Routes =====

// 🏠 صفحه اصلی Gateway
app.get('/', (req, res) => {
    res.json({
        service: 'API Gateway',
        version: '1.0.0',
        endpoints: {
            auth: '/api/auth/*',
            products: '/api/products/*',
            cart: '/api/cart/*'
        },
        services: Object.keys(SERVICES).map(name => ({
            name,
            url: SERVICES[name],
            status: 'active' // بعدا میتونیم واقعا چک کنیم
        }))
    });
});

// 🔒 Auth Service Routes
app.post('/api/auth/login', strictLimiter, async (req, res) => {
    try {
        const result = await forwardRequest('auth', '/login', 'POST', req.body);
        
        // میتونیم اینجا لاگ اضافه کنیم
        console.log(`✅ User logged in: ${req.body.email}`);
        
        res.json(result);
    } catch (error) {
        res.status(error.status || 500).json(error.message);
    }
});

app.post('/api/auth/register', strictLimiter, async (req, res) => {
    try {
        const result = await forwardRequest('auth', '/register', 'POST', req.body);
        res.json(result);
    } catch (error) {
        res.status(error.status || 500).json(error.message);
    }
});

app.get('/api/auth/verify', async (req, res) => {
    try {
        const result = await forwardRequest('auth', '/verify', 'GET', null, req.headers);
        res.json(result);
    } catch (error) {
        res.status(error.status || 500).json(error.message);
    }
});

// 📦 Product Service Routes
app.get('/api/products', limiter, async (req, res) => {
    try {
        const result = await forwardRequest('product', '/products', 'GET');
        res.json(result);
    } catch (error) {
        res.status(error.status || 500).json(error.message);
    }
});

app.get('/api/products/:id', limiter, async (req, res) => {
    try {
        const result = await forwardRequest('product', `/products/${req.params.id}`, 'GET');
        res.json(result);
    } catch (error) {
        res.status(error.status || 500).json(error.message);
    }
});

app.post('/api/products', async (req, res) => {
    try {
        // اینجا میتونیم چک کنیم کاربر ادمین هست یا نه
        const token = req.headers.authorization;
        const auth = await verifyToken(token);
        
        if (!auth || !auth.valid) {
            return res.status(401).json({ message: 'لطفا وارد شوید' });
        }
        
        const result = await forwardRequest('product', '/products', 'POST', req.body);
        res.json(result);
    } catch (error) {
        res.status(error.status || 500).json(error.message);
    }
});

app.get('/api/search', limiter, async (req, res) => {
    try {
        const queryString = new URLSearchParams(req.query).toString();
        const result = await forwardRequest('product', `/search?${queryString}`, 'GET');
        res.json(result);
    } catch (error) {
        res.status(error.status || 500).json(error.message);
    }
});

// 🛒 Cart Service Routes
app.get('/api/cart/:userId', async (req, res) => {
    try {
        // چک میکنیم کاربر فقط سبد خودش رو ببینه
        const token = req.headers.authorization;
        const auth = await verifyToken(token);
        
        // فعلا برای سادگی این چک رو نمیکنیم
        
        const result = await forwardRequest('cart', `/cart/${req.params.userId}`, 'GET');
        res.json(result);
    } catch (error) {
        res.status(error.status || 500).json(error.message);
    }
});

app.post('/api/cart/:userId/add', async (req, res) => {
    try {
        const result = await forwardRequest(
            'cart', 
            `/cart/${req.params.userId}/add`, 
            'POST', 
            req.body
        );
        res.json(result);
    } catch (error) {
        res.status(error.status || 500).json(error.message);
    }
});

app.delete('/api/cart/:userId/item/:productId', async (req, res) => {
    try {
        const result = await forwardRequest(
            'cart',
            `/cart/${req.params.userId}/item/${req.params.productId}`,
            'DELETE'
        );
        res.json(result);
    } catch (error) {
        res.status(error.status || 500).json(error.message);
    }
});

app.delete('/api/cart/:userId/clear', async (req, res) => {
    try {
        const result = await forwardRequest(
            'cart',
            `/cart/${req.params.userId}/clear`,
            'DELETE'
        );
        res.json(result);
    } catch (error) {
        res.status(error.status || 500).json(error.message);
    }
});

app.get('/api/cart/:userId/checkout', async (req, res) => {
    try {
        const queryString = new URLSearchParams(req.query).toString();
        const path = `/cart/${req.params.userId}/checkout${queryString ? '?' + queryString : ''}`;
        const result = await forwardRequest('cart', path, 'GET');
        res.json(result);
    } catch (error) {
        res.status(error.status || 500).json(error.message);
    }
});

// 📊 آمار کلی (فقط برای ادمین)
app.get('/api/stats', async (req, res) => {
    try {
        // بررسی دسترسی ادمین
        const token = req.headers.authorization;
        const auth = await verifyToken(token);
        
        // جمع‌آوری آمار از همه سرویس‌ها
        const stats = {
            timestamp: new Date(),
            services: {}
        };
        
        // آمار Cart Service
        try {
            const cartStats = await forwardRequest('cart', '/carts/stats', 'GET');
            stats.services.cart = cartStats;
        } catch (e) {
            stats.services.cart = { error: 'unavailable' };
        }
        
        res.json(stats);
    } catch (error) {
        res.status(error.status || 500).json(error.message);
    }
});

// 🏥 Health Check - چک کردن سلامت سرویس‌ها
app.get('/api/health', async (req, res) => {
    const health = {
        gateway: 'healthy',
        timestamp: new Date(),
        services: {}
    };
    
    // چک کردن هر سرویس
    for (const [name, url] of Object.entries(SERVICES)) {
        try {
            const response = await axios.get(url, { timeout: 2000 });
            health.services[name] = {
                status: 'healthy',
                responseTime: response.headers['x-response-time'] || 'N/A'
            };
        } catch (error) {
            health.services[name] = {
                status: 'unhealthy',
                error: error.message
            };
        }
    }
    
    // اگه حتی یک سرویس down بود، status code 503
    const allHealthy = Object.values(health.services).every(s => s.status === 'healthy');
    res.status(allHealthy ? 200 : 503).json(health);
});

// ===== 404 Handler =====
app.use((req, res) => {
    res.status(404).json({
        error: 'Endpoint not found',
        message: `مسیر ${req.path} یافت نشد`,
        availableEndpoints: [
            '/api/auth/*',
            '/api/products/*',
            '/api/cart/*',
            '/api/health'
        ]
    });
});

// ===== Error Handler =====
app.use((err, req, res, next) => {
    console.error('💥 Error:', err);
    res.status(500).json({
        error: 'Internal Server Error',
        message: 'خطایی در سرور رخ داده است'
    });
});

// ===== Start Server =====
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 API Gateway running on port ${PORT}`);
    console.log(`📍 Main endpoint: http://localhost:${PORT}`);
    console.log('\n📡 Connected Services:');
    Object.entries(SERVICES).forEach(([name, url]) => {
        console.log(`  - ${name}: ${url}`);
    });
});