const express = require('express');
const cors = require('cors');
const axios = require('axios');
const Redis = require('redis');

const app = express();

// تنظیمات
app.use(cors());
app.use(express.json());

// // آدرس سرویس‌های دیگه (فعلا local)
// const PRODUCT_SERVICE_URL = 'http://localhost:3002';

const redis = Redis.createClient({
    url: process.env.REDIS_URL || 'redis://localhost:6379'
});

// برای Product Service
const PRODUCT_SERVICE_URL = process.env.PRODUCT_SERVICE_URL || 'http://localhost:3002';

// ذخیره سبدهای خرید در حافظه
// ساختار: { userId: { items: [], totalPrice: 0, createdAt: Date } }
let carts = {};



// تابع کمکی برای ساخت سبد خرید جدید
function createNewCart(userId) {
    return {
        userId: userId,
        items: [],
        totalPrice: 0,
        totalItems: 0,
        createdAt: new Date(),
        updatedAt: new Date()
    };
}

// Endpoint برای تست سرویس
app.get('/', (req, res) => {
    res.json({
        service: 'Cart Service',
        status: 'Running',
        activeCarts: Object.keys(carts).length
    });
});

// 📌 دریافت سبد خرید یک کاربر
app.get('/cart/:userId', (req, res) => {
    const { userId } = req.params;
    console.log(`🛒 درخواست سبد خرید کاربر: ${userId}`);
    
    // اگه سبد خرید نداره، یکی جدید میسازیم
    if (!carts[userId]) {
        carts[userId] = createNewCart(userId);
    }
    
    res.json({
        success: true,
        cart: carts[userId]
    });
});

// 📌 اضافه کردن محصول به سبد خرید
app.post('/cart/:userId/add', async (req, res) => {
    const { userId } = req.params;
    const { productId, quantity = 1 } = req.body;
    
    console.log(`➕ اضافه کردن محصول ${productId} به سبد ${userId}`);
    
    try {
        // اول چک میکنیم محصول وجود داره یا نه
        const productResponse = await axios.get(`${PRODUCT_SERVICE_URL}/products/${productId}`);
        const product = productResponse.data.product;
        
        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'محصول پیدا نشد'
            });
        }
        
        // چک میکنیم موجودی کافی باشه
        if (product.stock < quantity) {
            return res.status(400).json({
                success: false,
                message: 'موجودی کافی نیست',
                availableStock: product.stock
            });
        }
        
        // اگه سبد خرید نداره، میسازیم
        if (!carts[userId]) {
            carts[userId] = createNewCart(userId);
        }
        
        const cart = carts[userId];
        
        // چک میکنیم این محصول قبلا توی سبد هست یا نه
        const existingItemIndex = cart.items.findIndex(item => item.productId === productId);
        
        if (existingItemIndex > -1) {
            // اگه هست، تعدادش رو زیاد میکنیم
            cart.items[existingItemIndex].quantity += quantity;
            cart.items[existingItemIndex].subtotal = 
                cart.items[existingItemIndex].quantity * cart.items[existingItemIndex].price;
        } else {
            // اگه نیست، اضافه میکنیم
            cart.items.push({
                productId: productId,
                name: product.name,
                price: product.price,
                quantity: quantity,
                subtotal: product.price * quantity
            });
        }
        
        // مجموع سبد رو محاسبه میکنیم
        cart.totalPrice = cart.items.reduce((total, item) => total + item.subtotal, 0);
        cart.totalItems = cart.items.reduce((total, item) => total + item.quantity, 0);
        cart.updatedAt = new Date();
        
        res.json({
            success: true,
            message: 'محصول به سبد اضافه شد',
            cart: cart
        });
        
    } catch (error) {
        console.error('خطا در اضافه کردن به سبد:', error.message);
        res.status(500).json({
            success: false,
            message: 'خطا در اضافه کردن محصول به سبد'
        });
    }
});

// 📌 کم کردن تعداد محصول از سبد
app.post('/cart/:userId/reduce', (req, res) => {
    const { userId } = req.params;
    const { productId, quantity = 1 } = req.body;
    
    console.log(`➖ کم کردن ${quantity} عدد از محصول ${productId}`);
    
    if (!carts[userId]) {
        return res.status(404).json({
            success: false,
            message: 'سبد خرید یافت نشد'
        });
    }
    
    const cart = carts[userId];
    const itemIndex = cart.items.findIndex(item => item.productId === productId);
    
    if (itemIndex === -1) {
        return res.status(404).json({
            success: false,
            message: 'این محصول در سبد خرید نیست'
        });
    }
    
    // کم میکنیم
    cart.items[itemIndex].quantity -= quantity;
    
    // اگه صفر یا منفی شد، حذفش میکنیم
    if (cart.items[itemIndex].quantity <= 0) {
        cart.items.splice(itemIndex, 1);
    } else {
        // قیمت رو آپدیت میکنیم
        cart.items[itemIndex].subtotal = 
            cart.items[itemIndex].quantity * cart.items[itemIndex].price;
    }
    
    // مجموع سبد رو محاسبه میکنیم
    cart.totalPrice = cart.items.reduce((total, item) => total + item.subtotal, 0);
    cart.totalItems = cart.items.reduce((total, item) => total + item.quantity, 0);
    cart.updatedAt = new Date();
    
    res.json({
        success: true,
        message: 'سبد خرید آپدیت شد',
        cart: cart
    });
});

// 📌 حذف محصول از سبد
app.delete('/cart/:userId/item/:productId', (req, res) => {
    const { userId, productId } = req.params;
    
    console.log(`🗑️ حذف محصول ${productId} از سبد ${userId}`);
    
    if (!carts[userId]) {
        return res.status(404).json({
            success: false,
            message: 'سبد خرید یافت نشد'
        });
    }
    
    const cart = carts[userId];
    const itemIndex = cart.items.findIndex(item => item.productId === productId);
    
    if (itemIndex === -1) {
        return res.status(404).json({
            success: false,
            message: 'این محصول در سبد خرید نیست'
        });
    }
    
    // حذف محصول
    cart.items.splice(itemIndex, 1);
    
    // آپدیت مجموع
    cart.totalPrice = cart.items.reduce((total, item) => total + item.subtotal, 0);
    cart.totalItems = cart.items.reduce((total, item) => total + item.quantity, 0);
    cart.updatedAt = new Date();
    
    res.json({
        success: true,
        message: 'محصول از سبد حذف شد',
        cart: cart
    });
});

// 📌 خالی کردن سبد خرید
app.delete('/cart/:userId/clear', (req, res) => {
    const { userId } = req.params;
    
    console.log(`🧹 خالی کردن سبد خرید ${userId}`);
    
    carts[userId] = createNewCart(userId);
    
    res.json({
        success: true,
        message: 'سبد خرید خالی شد',
        cart: carts[userId]
    });
});

// 📌 محاسبه هزینه نهایی (با تخفیف و هزینه ارسال)
app.get('/cart/:userId/checkout', (req, res) => {
    const { userId } = req.params;
    const { coupon } = req.query;
    
    console.log(`💳 محاسبه صورتحساب برای ${userId}`);
    
    if (!carts[userId] || carts[userId].items.length === 0) {
        return res.status(400).json({
            success: false,
            message: 'سبد خرید خالی است'
        });
    }
    
    const cart = carts[userId];
    let subtotal = cart.totalPrice;
    let discount = 0;
    let shippingCost = 50000; // هزینه ارسال ثابت
    
    // اگه بیشتر از 500 هزار تومن خرید کرده، ارسال رایگان
    if (subtotal > 500000) {
        shippingCost = 0;
    }
    
    // چک کردن کد تخفیف
    if (coupon === 'DISCOUNT10') {
        discount = subtotal * 0.1; // 10 درصد تخفیف
    } else if (coupon === 'DISCOUNT20') {
        discount = subtotal * 0.2; // 20 درصد تخفیف
    }
    
    const total = subtotal - discount + shippingCost;
    
    res.json({
        success: true,
        checkout: {
            items: cart.items,
            subtotal: subtotal,
            discount: discount,
            shippingCost: shippingCost,
            total: total,
            itemsCount: cart.totalItems
        }
    });
});

// 📌 دریافت آمار سبدهای خرید (برای ادمین)
app.get('/carts/stats', (req, res) => {
    const stats = {
        totalCarts: Object.keys(carts).length,
        activeCarts: Object.values(carts).filter(c => c.items.length > 0).length,
        totalRevenue: Object.values(carts).reduce((sum, cart) => sum + cart.totalPrice, 0),
        cartsList: Object.entries(carts).map(([userId, cart]) => ({
            userId,
            itemsCount: cart.totalItems,
            totalPrice: cart.totalPrice,
            updatedAt: cart.updatedAt
        }))
    };
    
    res.json({
        success: true,
        stats
    });
});



// سرور رو اجرا میکنیم
const PORT = 3003;
app.listen(PORT, () => {
    console.log(`✅ Cart Service داره روی پورت ${PORT} اجرا میشه`);
    console.log(`🛒 سرویس سبد خرید آماده است`);
});