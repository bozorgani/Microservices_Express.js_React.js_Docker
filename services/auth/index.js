// پکیج‌های مورد نیاز رو وارد می‌کنیم
const express = require('express');
const cors = require('cors');

// یک برنامه Express میسازیم
const app = express();

// تنظیمات اولیه
app.use(cors());        // اجازه میده React به ما درخواست بزنه
app.use(express.json()); // اجازه میده JSON بفرستیم و بگیریم

// اولین endpoint - فقط برای تست
app.get('/', (req, res) => {
    res.json({ 
        service: 'Auth Service',
        status: 'Running',
        time: new Date()
    });
});

// یک endpoint ساده برای لاگین (فعلا fake)
app.post('/login', (req, res) => {
    // دیتایی که کاربر فرستاده رو میگیریم
    const { email, password } = req.body;
    
    // فعلا به صورت fake چک میکنیم
    if (email === 'test@test.com' && password === '1234') {
        res.json({
            success: true,
            user: {
                id: '123',
                email: email,
                name: 'Test User'
            },
            token: 'fake-token-123'
        });
    } else {
        res.status(401).json({
            success: false,
            message: 'ایمیل یا پسورد اشتباه است'
        });
    }
});

// سرور رو روی پورت 3001 اجرا میکنیم
const PORT = 3001;
app.listen(PORT, () => {
    console.log(`✅ Auth Service Connect Port: ${PORT}`);
});