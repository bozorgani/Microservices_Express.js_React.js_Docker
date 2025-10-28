# از کدوم image پایه استفاده کنیم؟ Node 18 روی Alpine Linux (سبک و سریع)
FROM node:18-alpine

# پوشه کاری داخل container
WORKDIR /app

# اول فقط package.json رو کپی میکنیم (برای cache بهتر)
COPY package*.json ./

# نصب dependencies
RUN npm install --production

# حالا بقیه فایل‌ها رو کپی میکنیم
COPY . .

# این سرویس روی چه پورتی کار میکنه؟
EXPOSE 3001

# دستور اجرای سرویس
CMD ["node", "index.js"]