const express = require('express');
const cors = require('cors');

const app = express();

// تنظیمات
app.use(cors());
app.use(express.json());

// برای شروع، محصولات رو توی حافظه نگه میداریم (بعدا دیتابیس اضافه میکنیم)
let products = [
    {
        id: '1',
        name: 'لپ تاپ ASUS',
        price: 25000000,
        description: 'لپ تاپ گیمینگ با RAM 16GB',
        category: 'electronics',
        stock: 5,
        image: 'https://via.placeholder.com/200'
    },
    {
        id: '2',
        name: 'موبایل Samsung',
        price: 18000000,
        description: 'گوشی هوشمند با دوربین عالی',
        category: 'electronics',
        stock: 10,
        image: 'https://via.placeholder.com/200'
    },
    {
        id: '3',
        name: 'هدفون Sony',
        price: 3500000,
        description: 'هدفون بی‌سیم با کیفیت صدای عالی',
        category: 'electronics',
        stock: 15,
        image: 'https://via.placeholder.com/200'
    }
];

// Endpoint برای تست سرویس
app.get('/', (req, res) => {
    res.json({
        service: 'Product Service',
        status: 'Running',
        totalProducts: products.length
    });
});

// 📌 دریافت همه محصولات
app.get('/products', (req, res) => {
    console.log('📦 درخواست لیست محصولات');
    res.json({
        success: true,
        count: products.length,
        products: products
    });
});

// 📌 دریافت یک محصول با ID
app.get('/products/:id', (req, res) => {
    const productId = req.params.id;
    console.log(`🔍 درخواست محصول با ID: ${productId}`);
    
    const product = products.find(p => p.id === productId);
    
    if (product) {
        res.json({
            success: true,
            product: product
        });
    } else {
        res.status(404).json({
            success: false,
            message: 'محصول پیدا نشد'
        });
    }
});

// 📌 اضافه کردن محصول جدید
app.post('/products', (req, res) => {
    console.log('➕ درخواست اضافه کردن محصول جدید');
    
    // دیتای محصول جدید رو از body میگیریم
    const { name, price, description, category, stock } = req.body;
    
    // یک ID جدید میسازیم (فعلا ساده)
    const newProduct = {
        id: String(products.length + 1),
        name,
        price,
        description,
        category,
        stock,
        image: 'https://via.placeholder.com/200'
    };
    
    // به لیست محصولات اضافه میکنیم
    products.push(newProduct);
    
    res.status(201).json({
        success: true,
        message: 'محصول اضافه شد',
        product: newProduct
    });
});

// 📌 آپدیت محصول
app.put('/products/:id', (req, res) => {
    const productId = req.params.id;
    console.log(`✏️ درخواست آپدیت محصول: ${productId}`);
    
    const productIndex = products.findIndex(p => p.id === productId);
    
    if (productIndex === -1) {
        return res.status(404).json({
            success: false,
            message: 'محصول پیدا نشد'
        });
    }
    
    // محصول رو آپدیت میکنیم
    products[productIndex] = {
        ...products[productIndex],
        ...req.body,
        id: productId // مطمئن میشیم ID تغییر نکنه
    };
    
    res.json({
        success: true,
        message: 'محصول آپدیت شد',
        product: products[productIndex]
    });
});

// 📌 حذف محصول
app.delete('/products/:id', (req, res) => {
    const productId = req.params.id;
    console.log(`🗑️ درخواست حذف محصول: ${productId}`);
    
    const productIndex = products.findIndex(p => p.id === productId);
    
    if (productIndex === -1) {
        return res.status(404).json({
            success: false,
            message: 'محصول پیدا نشد'
        });
    }
    
    // محصول رو حذف میکنیم
    const deletedProduct = products.splice(productIndex, 1);
    
    res.json({
        success: true,
        message: 'محصول حذف شد',
        product: deletedProduct[0]
    });
});

// 📌 جستجو در محصولات
app.get('/search', (req, res) => {
    const { q, category, minPrice, maxPrice } = req.query;
    console.log(`🔎 جستجو: ${q || 'همه'}`);
    
    let filteredProducts = [...products];
    
    // فیلتر بر اساس نام
    if (q) {
        filteredProducts = filteredProducts.filter(p => 
            p.name.toLowerCase().includes(q.toLowerCase()) ||
            p.description.toLowerCase().includes(q.toLowerCase())
        );
    }
    
    // فیلتر بر اساس دسته‌بندی
    if (category) {
        filteredProducts = filteredProducts.filter(p => 
            p.category === category
        );
    }
    
    // فیلتر بر اساس قیمت
    if (minPrice) {
        filteredProducts = filteredProducts.filter(p => 
            p.price >= Number(minPrice)
        );
    }
    
    if (maxPrice) {
        filteredProducts = filteredProducts.filter(p => 
            p.price <= Number(maxPrice)
        );
    }
    
    res.json({
        success: true,
        count: filteredProducts.length,
        products: filteredProducts
    });
});

// سرور رو اجرا میکنیم
const PORT = 3002;
app.listen(PORT, () => {
    console.log(`✅ Product Service داره روی پورت ${PORT} اجرا میشه`);
    console.log(`📦 تعداد ${products.length} محصول در دسترس است`);
});