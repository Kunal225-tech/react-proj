# e-RajPatra (Real-Time Multi-Lingual Government Order Publishing Platform) — Complete Project Workflow (Hinglish Guide for Viva)

> **Viva Tip:** Is document ko is tarah likha gaya hai ki aap har ek feature aur code flow ko **simple Hinglish** mein samajh sako aur examiner ke samne confidently explain kar sako.

---

## 1. Project Overview (Project Kya Hai Aur Kyu Banaya?)

**e-RajPatra** ek **MERN Stack** (MongoDB, Express.js, React, Node.js) web application hai jo **Real-Time Multi-Lingual Government Order Publishing Platform** ki tarah kaam karta hai.

- **Problem Statement:** Normal government portals pe orders sirf ek language mein hote hain, citizens ko naye orders ka turant pata nahi chalta (refresh karna padta hai), aur official legal language aam logon ko samajh nahi aati.
- **Solution (Hamara Project):**
  1. **3 Languages Support (Multi-lingual):** Har order aur poora UI **English (`en`)**, **Hindi (`hi`)**, aur **Punjabi (`pa`)** mein kaam karta hai.
  2. **Real-Time Notifications (Socket.IO):** Jaise hi Admin koi naya order publish karta hai, bina page refresh kiye saare connected citizens ke browser par live toast banner + notification bell update ho jaati hai.
  3. **AI Plain-Language Summary (Google Gemini):** Citizen kisi bhi order ko **3 simple bullet points** mein samajh sakta hai (English, Hindi ya Punjabi mein) using Google Gemini AI (`@google/genai`).
  4. **Secure Admin Panel:** Admin JWT authentication se login karke orders Create, Edit, Publish/Draft toggle, Delete aur PDF upload kar sakta hai.
  5. **PDF Document Management:** Official PDFs ko **Cloudinary** (cloud storage) ya **local disk (`backend/uploads/`)** par store aur serve kiya jata hai.

---

## 2. Tech Stack Summary (Kaunsi Technology Kis Kaam Aati Hai?)

### Frontend (`frontend/`)
- **React 18 + Vite:** Fast UI rendering aur bundling ke liye.
- **React Router DOM v6:** Client-side routing (Public pages vs Protected Admin pages).
- **Tailwind CSS:** Responsive, clean government-portal style UI design ke liye.
- **Axios (`services/api.js`):** Backend REST APIs ko call karne aur JWT token attach karne ke liye.
- **Socket.IO Client (`socket.io-client`):** Backend se real-time WebSocket events sunne ke liye.
- **Lucide React:** Clean icons ke liye.

### Backend (`backend/`)
- **Node.js + Express.js:** REST API server aur middleware pipeline chalane ke liye.
- **MongoDB + Mongoose:** NoSQL database jisme `Admin` aur `GovernmentOrder` collections store hote hain.
- **JSON Web Token (`jsonwebtoken`) + `bcryptjs`:** Admin authentication aur password hashing ke liye.
- **Socket.IO (`socket.io`):** Real-time bi-directional event broadcasting ke liye.
- **Multer (`multer`) + Cloudinary (`cloudinary`) + `streamifier`:** PDF files ko memory buffer mein receive karke Cloudinary ya local disk par save karne ke liye.
- **Google GenAI SDK (`@google/genai`):** Gemini model (`gemini-2.5-flash`) se 3-bullet citizen-friendly summary generate karne ke liye.

---

## 3. Folder & File Architecture (Kaunsi File Kya Karti Hai?)

### Backend (`backend/`)
- `server.js` → Main entry point. Express app, HTTP server, Socket.IO, CORS, static `/uploads` serving, API routes (`/api/auth`, `/api/orders`, `/api/admin/orders`), auto-bootstrapping, aur production React `dist` serving yahin setup hota hai.
- `config/db.js` → `mongoose.connect()` se MongoDB database se connection banata hai.
- `models/Admin.js` → Admin schema (`name`, `email`, `password`, `role`). Pre-save hook mein `bcrypt` se password hash hota hai aur `matchPassword()` method password verify karta hai.
- `models/GovernmentOrder.js` → Order schema (`title.{en,hi,pa}`, `description.{en,hi,pa}`, `orderNumber`, `department`, `category`, `pdfUrl`, `pdfPublicId`, `status` [`draft`/`published`], `publicationDate`, `createdBy`). Isme **compound text index** bhi hai multilingual search ke liye.
- `routes/authRoutes.js` → `/api/auth/login`, `/api/auth/setup-initial`, `/api/auth/me`.
- `routes/orderRoutes.js` → Public routes: `/api/orders`, `/api/orders/:id`, `/api/orders/meta/departments`, `/api/orders/meta/categories`, `/api/orders/summarize`.
- `routes/adminRoutes.js` → Protected routes (`protectAdmin` middleware ke baad): CRUD operations, status toggle, aur `/stats/summary`.
- `controllers/authController.js` → Login verify karna, JWT token banana (`7d` expiry), aur profile return karna.
- `controllers/orderController.js` → Saara business logic: search/filter/pagination, create/update/delete order, PDF upload trigger, Socket emit, dashboard stats, aur Gemini AI summarization.
- `middleware/authMiddleware.js` → `protectAdmin`: `Authorization: Bearer <token>` header check karta hai, `jwt.verify()` se decode karta hai, aur `req.admin` set karta hai.
- `middleware/uploadMiddleware.js` → `multer.memoryStorage()` use karta hai, sirf `.pdf` files allow karta hai, aur max size `15MB` rakhta hai.
- `middleware/errorMiddleware.js` → `notFound` (404) aur global `errorHandler`.
- `services/cloudinaryService.js` → Agar `.env` mein Cloudinary keys hain toh `streamifier` se Cloudinary par `raw` PDF upload karta hai, warna fallback ke taur par `backend/uploads/` mein save karta hai.
- `socket/index.js` → Socket.IO initialize karta hai, har client ko `'public_orders'` room mein join karata hai, aur `NEW_GOVERNMENT_ORDER`, `ORDER_UPDATED`, `ORDER_DELETED` events emit karta hai.
- `utils/generatePdf.js`, `sampleOrders.js`, `seed.js` → Fresh database hone par sample orders aur valid PDFs automatically disk par generate karne ke liye.

### Frontend (`frontend/src/`)
- `main.jsx` → React app ko `root` div mein mount karta hai.
- `App.jsx` → Saare Context Providers (`LanguageProvider`, `AuthProvider`, `SocketProvider`) aur `BrowserRouter` routes wrap karta hai.
- `services/api.js` → Axios instance + Request interceptor (har request mein `localStorage` se `rajpatra_admin_token` header mein lagata hai) + Response interceptor (401 aane par token clear karke `/admin/login` par bhejta hai).
- `context/LanguageContext.jsx` → Language (`en`, `hi`, `pa`) aur font size (`-1`, `0`, `1`) manage karta hai. `t(key)` static UI text deta hai aur `getLocalized(fieldObj)` order ke multilingual fields (`title`/`description`) current language mein nikalta hai.
- `context/AuthContext.jsx` → Admin login state, `localStorage` persistence, aur mount par `/api/auth/me` se session verify karta hai.
- `context/SocketContext.jsx` → Backend se Socket.IO connection banata hai, `NEW_GOVERNMENT_ORDER` event sunta hai, notifications list + `unreadCount` update karta hai, aur 8 seconds ke liye `activeToast` dikhata hai.
- `layouts/PublicLayout.jsx` & `layouts/AdminLayout.jsx` → Public portal aur Admin panel ke common layout (Navbar, Footer, Sidebar, Toast).
- `components/ProtectedRoute.jsx` → Check karta hai ki `isAuthenticated` true hai ya nahi; agar nahi toh `/admin/login` par redirect karta hai.
- `pages/HomePage.jsx` → Hero section, quick search bar, stats strip, department cards, aur latest 6 published orders. Jab naya socket notification aata hai toh `fetchOrders()` auto-refresh hota hai.
- `pages/OrdersListPage.jsx` → Full directory with search, department/category/date filters, aur pagination.
- `pages/OrderDetailPage.jsx` → Single order view, language tabs (`en`/`hi`/`pa`), PDF download/preview, Print/Share, aur **AI Plain-Language Summary** button.
- `admin/AdminLoginPage.jsx`, `AdminDashboardPage.jsx`, `AdminOrdersListPage.jsx`, `AdminOrderFormPage.jsx` → Admin login, stats overview, orders table (publish/draft toggle & delete), aur create/edit form with 3-language tabs + PDF upload.

---

## 4. Step-by-Step End-to-End Workflows (Har Cheez Kaise Kaam Karti Hai?)

### Workflow 1: Server Startup & Auto-Bootstrapping (`backend/server.js`)
Jab aap `npm run dev` ya `node server.js` chalate ho:
1. `dotenv.config()` `.env` variables load karta hai.
2. `connectDB()` MongoDB se connect hota hai.
3. `http.createServer(app)` Express app ko HTTP server mein wrap karta hai (kyunki Socket.IO ko raw HTTP server chahiye hota hai).
4. `initSocket(server)` usi HTTP server par Socket.IO attach karta hai.
5. `server.listen(PORT)` start hone ke baad 3 automatic checks chalte hain:
   - **`ensureAdminBootstrapped()`**: Agar `Admin` collection empty hai (`countDocuments() === 0`), toh automatically ek default `superadmin` create ho jata hai (`admin@rajpatra.gov.in` / `Admin@12345` ya `.env` values).
   - **`ensureOrdersBootstrapped()`**: Agar `GovernmentOrder` collection empty hai, toh `sampleOrders.js` se sample orders aur unke PDFs database mein auto-populate ho jaate hain.
   - **`ensureAllOrderPDFsExist()`**: Check karta hai ki har order ka local PDF file `backend/uploads/` mein maujood hai ya nahi (taaki download karne par kabhi 404 na aaye).

---

### Workflow 2: Citizen / Public Portal Flow (Bina Login Ke)
1. User browser mein `/` kholta hai → `App.jsx` mein `PublicLayout` aur `HomePage` render hota hai.
2. `HomePage` mount hote hi `getPublicOrders({ page: 1, limit: 6 })` call karta hai → `GET /api/orders`.
3. Backend `orderController.getPublicOrders` sirf `status: 'published'` wale orders MongoDB se fetch karta hai (draft orders public ko kabhi nahi dikhte).
4. **Search & Filter (`OrdersListPage`):**
   - User search bar mein English, Hindi, Punjabi ya Order Number likhta hai.
   - Backend mein `RegExp` ke saath `$or` query chalti hai jo `title.en`, `title.hi`, `title.pa`, `description.en`, `description.hi`, `description.pa`, aur `orderNumber` sab mein case-insensitive search karti hai.
   - Department, Category, Start Date, End Date, aur Pagination (`skip` + `limit`) bhi backend par apply hote hain.
5. **Order Detail (`OrderDetailPage`):**
   - User kisi order par click karta hai → `/orders/:id` khulta hai → `GET /api/orders/:id`.
   - `getPdfFullUrl(order.pdfUrl)` (`frontend/src/utils/url.js`) check karta hai: agar URL `http://` ya `https://` se start hota hai (Cloudinary) toh wahi use hota hai, warna backend base URL + `/uploads/...` jod kar full PDF link banata hai.

---

### Workflow 3: Multi-Lingual System (`en`, `hi`, `pa`) Kaise Kaam Karta Hai?
Is project mein translation **2 levels** par hoti hai:
1. **Static UI Text (Buttons, Headings, Labels):**
   - `frontend/src/utils/translations.js` mein `en`, `hi`, aur `pa` ke dictionaries rakhe hain.
   - `LanguageContext` ka `t('heroTitle')` function current `language` ke hisaab se text return karta hai.
2. **Dynamic Database Content (Order Title & Description):**
   - MongoDB mein `GovernmentOrder` document ke andar `title` aur `description` simple string nahi, balki **embedded object** hain: `{ en: "...", hi: "...", pa: "..." }`.
   - Frontend mein `getLocalized(order.title)` current language ki value return karta hai (fallback `en`).
   - Jab user Navbar se language switch karta hai, toh `localStorage` (`rajpatra_language`) aur `<html lang="...">` update hota hai, aur poora UI + saare orders turant us language mein dikhne lagte hain.
   - Accessibility ke liye `adjustFontSize(-1 / 0 / 1)` root `html` font-size (`14px` / `16px` / `18px`) bhi change karta hai.

---

### Workflow 4: Admin Authentication & Security Flow (JWT + bcrypt)
1. Admin `/admin/login` par email aur password dalta hai → `POST /api/auth/login`.
2. Backend `authController.loginAdmin`:
   - Email se `Admin` ko DB mein dhundta hai.
   - `admin.matchPassword(password)` call hota hai jo `bcrypt.compare()` se plain password ko hashed password se match karta hai.
   - Match hone par `jwt.sign({ id: admin._id }, JWT_SECRET, { expiresIn: '7d' })` se JWT token generate hota hai aur response mein `{ token, admin }` bheja jata hai.
3. Frontend `AuthContext.login()`:
   - Token ko `localStorage` (`rajpatra_admin_token`) aur admin info ko `rajpatra_admin_data` mein save karta hai.
4. **Protected Routes:**
   - Frontend par `ProtectedRoute.jsx` check karta hai ki `isAuthenticated` true hai ya nahi (warna `/admin/login` par bhej deta hai).
   - Har API call par Axios request interceptor automatically `Authorization: Bearer <token>` header attach karta hai.
   - Backend par `adminRoutes.js` mein `router.use(protectAdmin)` laga hai — har admin endpoint par pehle `jwt.verify()` se token verify hota hai, phir `req.admin` attach hota hai.
   - Agar token invalid/expired ho aur backend `401` bheje, toh Axios response interceptor automatically `localStorage` clear karke `/admin/login` par redirect kar deta hai.

---

### Workflow 5: Admin Order Create / Update & PDF Upload Flow
1. Admin `/admin/orders/new` (`AdminOrderFormPage.jsx`) par form bharta hai:
   - Order Number (unique, uppercase), Department, Category, Publication Date, Status (`draft` ya `published`).
   - **3 Language Tabs (`en`, `hi`, `pa`):** Teeno languages mein Title aur Description bharna mandatory hai.
   - Optional PDF file select karta hai (client-side check: `.pdf` aur `<= 15MB`).
2. Submit karne par frontend `FormData` banata hai (`title` aur `description` ko `JSON.stringify()` karke bhejta hai kyunki `multipart/form-data` nested objects directly nahi bhej sakta) aur `POST /api/admin/orders` call karta hai.
3. Backend par pipeline:
   - `protectAdmin` token verify karta hai.
   - `uploadPDF.single('pdf')` (Multer) file ko `req.file.buffer` mein RAM mein hold karta hai aur check karta hai ki file PDF hai aur 15MB se chhoti hai.
   - `orderController.createOrder` mein `parseMultilingual()` JSON strings ko wapas `{ en, hi, pa }` object mein parse karta hai, aur duplicate `orderNumber` check karta hai.
   - Agar `req.file` hai toh `uploadPDFDocument(buffer, originalname)` call hota hai:
     - **Agar Cloudinary configured hai:** `streamifier` buffer ko stream banakar Cloudinary par `raw` resource type mein upload karta hai aur `secure_url` milta hai.
     - **Agar Cloudinary configured nahi hai:** Local disk par `backend/uploads/<timestamp>_<name>.pdf` save hota hai aur URL `/uploads/...` banta hai.
   - `GovernmentOrder.create(...)` se MongoDB mein document save hota hai.
4. **Update & Delete:**
   - Update (`PUT /api/admin/orders/:id`) mein agar nayi PDF upload ho toh purani PDF `deletePDFDocument(order.pdfPublicId)` se delete ki jaati hai.
   - Delete (`DELETE /api/admin/orders/:id`) mein pehle PDF storage se delete hoti hai, phir MongoDB document delete hota hai.

---

### Workflow 6: Real-Time Notification Flow (Socket.IO)
Yeh project ka sabse impressive feature hai:
1. Jaise hi koi citizen ya admin app kholta hai, `SocketContext.jsx` backend URL par `io(socketUrl)` se WebSocket connection banata hai.
2. Backend (`backend/socket/index.js`) mein `io.on('connection')` trigger hota hai aur us client ko `'public_orders'` room mein join kar deta hai (`socket.join('public_orders')`).
3. Jab Admin:
   - Naya order **published** status ke saath create karta hai, YA
   - Kisi `draft` order ko `published` status mein toggle/update karta hai,
   toh controller `emitNewOrder(order)` call karta hai.
4. `emitNewOrder` `'public_orders'` room mein `'NEW_GOVERNMENT_ORDER'` event broadcast karta hai. (Isi tarah update par `'ORDER_UPDATED'` aur delete par `'ORDER_DELETED'` emit hota hai.)
5. Saare connected browsers mein `SocketContext` ka listener `'NEW_GOVERNMENT_ORDER'` pakadta hai:
   - `notifications` state mein naya item add hota hai.
   - `unreadCount` +1 badhta hai (Navbar ki bell icon par badge dikhta hai).
   - `activeToast` set hota hai → screen par 8 seconds ke liye live Toast Banner dikhta hai (`RealtimeToast.jsx`).
   - `HomePage` mein `notifications` dependency wala `useEffect` trigger hota hai aur latest orders list automatically refresh ho jaati hai!

---

### Workflow 7: AI Plain-Language Summary Flow (Google Gemini)
1. Citizen `OrderDetailPage` par **"AI Plain-Language Summary"** button par click karta hai.
2. Frontend check karta hai ki kya `aiSummaries[activeLangTab]` pehle se cached hai (taaki same language ke liye baar-baar API call na ho).
3. Agar cached nahi hai, toh `POST /api/orders/summarize` par `{ title, description, language }` bheja jata hai.
4. Backend (`orderController.summarizeOrder`):
   - `process.env.GEMINI_API_KEY` check karta hai.
   - `@google/genai` SDK se `GoogleGenAI` initialize karta hai (`gemini-2.5-flash` model default).
   - Prompt mein strict instruction di jaati hai ki citizen ke liye **exact 3 bullet points** mein JSON format (`{"bullets": [...]}`) mein jawab de, aur target language (`en` = plain English, `hi` = Hindi Devanagari, `pa` = Punjabi Gurmukhi) specify ki jaati hai.
   - Network resiliency ke liye **3 attempts ka retry loop** (1.2s, 2.4s delay) laga hai.
   - Response JSON parse karke `bullets` array frontend ko return kiya jata hai.
5. Frontend `aiSummaries` state mein result store karke 3 clean bullet points user ko dikha deta hai.
