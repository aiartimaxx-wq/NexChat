# ✦ NexChat - پیام‌رسان کامل

پیام‌رسان واقعی با قابلیت‌های تلگرام - ساخته شده با React, Node.js, Socket.io

## ✨ قابلیت‌ها

- 🔐 **احراز هویت** - ثبت‌نام و ورود با Username و رمز عبور
- 💬 **پیام مستقیم** - چت با هر کاربر
- 👥 **گروه** - ساخت گروه، اضافه کردن عضو، مدیریت ادمین
- 📢 **کانال** - ارسال پیام فقط توسط ادمین، پیوستن با username
- 📎 **فایل** - ارسال عکس، ویدیو، صدا، فایل (تا ۵۰MB)
- ↩ **پاسخ دادن** - reply به پیام‌ها
- ✏️ **ویرایش/حذف** - ویرایش و حذف پیام‌های ارسالی
- ⚡ **Real-time** - پیام‌های لحظه‌ای با WebSocket
- ⌨️ **نشانگر تایپ** - نمایش "در حال تایپ..."
- 🟢 **وضعیت آنلاین** - نمایش کاربران آنلاین
- 🔢 **پیام‌های خوانده‌نشده** - نمایش تعداد
- 🖼 **لایتباکس عکس** - بزرگ‌نمایی تصاویر
- 📱 **ریسپانسیو** - پشتیبانی از موبایل
- 🌙 **تم تاریک** - رابط کاربری زیبا با طراحی فارسی

---

## 🚀 راه‌اندازی محلی (برای تست)

### پیش‌نیاز‌ها
- Node.js 16+
- npm یا yarn

### ۱. نصب سرور
```bash
cd server
cp .env.example .env
# JWT_SECRET را در .env تغییر بده
npm install
npm start
```

### ۲. نصب کلاینت
```bash
cd client
npm install
npm start
```

سایت روی `http://localhost:3000` و سرور روی `http://localhost:3001` اجرا می‌شود.

---

## 🌐 دیپلوی روی هاست (VPS/Server)

### روش ۱ - Docker (توصیه می‌شود)

```bash
# نصب Docker و docker-compose
git clone <your-repo>
cd messenger

# ویرایش .env
cp server/.env.example server/.env
nano server/.env  # JWT_SECRET و BASE_URL را تنظیم کن

# اجرا
docker-compose up -d
```

### روش ۲ - دستی با Nginx

#### ۱. سرور Node.js را اجرا کن
```bash
cd server
npm install --production
# پیشنهاد: از PM2 استفاده کن
npm install -g pm2
pm2 start index.js --name nexchat
pm2 save
pm2 startup
```

#### ۲. کلاینت React را بیلد کن
```bash
cd client
# REACT_APP_API_URL را خالی بذار اگه سرور و کلاینت یک domain دارن
REACT_APP_API_URL="" npm run build
# فایل‌های build را به /var/www/nexchat کپی کن
cp -r build/* /var/www/nexchat/
```

#### ۳. تنظیم Nginx
```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /var/www/nexchat;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
    }

    location /socket.io {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
    }

    location /uploads {
        proxy_pass http://localhost:3001;
    }
}
```

#### ۴. SSL با Certbot (HTTPS)
```bash
apt install certbot python3-certbot-nginx
certbot --nginx -d your-domain.com
```

---

## 📁 ساختار پروژه

```
messenger/
├── server/               # بک‌اند Node.js
│   ├── index.js          # نقطه ورود + Socket.io
│   ├── database.js       # تنظیم SQLite
│   ├── routes/
│   │   ├── auth.js       # ثبت‌نام و ورود
│   │   ├── users.js      # کاربران
│   │   ├── chats.js      # چت، گروه، کانال
│   │   ├── messages.js   # پیام‌ها
│   │   └── upload.js     # آپلود فایل
│   └── middleware/
│       └── auth.js       # JWT middleware
│
└── client/               # فرانت‌اند React
    └── src/
        ├── pages/        # صفحات اصلی
        ├── components/   # کامپوننت‌ها
        ├── contexts/     # Context های Auth و Socket
        └── api.js        # HTTP client
```

---

## 🔧 تنظیمات محیطی (server/.env)

```
PORT=3001
JWT_SECRET=your-very-long-random-secret-key
BASE_URL=https://your-domain.com
```

---

## 🗄️ دیتابیس

از SQLite استفاده شده که فایل `messenger.db` در پوشه server ذخیره می‌شود.
برای production می‌توانید به PostgreSQL یا MySQL مهاجرت کنید.

---

## 📝 نکات امنیتی برای production

1. **JWT_SECRET** را به یک رشته طولانی و تصادفی تغییر دهید
2. از **HTTPS** استفاده کنید
3. **Rate limiting** اضافه کنید (npm install express-rate-limit)
4. فایروال را تنظیم کنید (فقط پورت 80 و 443)
5. دیتابیس را به طور منظم بکاپ بگیرید
