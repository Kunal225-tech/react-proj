# e-RajPatra — 4-Student Viva Division (Sumit, Kunal, Shivam, Aditya)

> **Speaking Order (Recommended):** **Sumit** (Project Intro & Architecture) → **Shivam** (Backend System) → **Kunal** (Admin Portal) → **Aditya** (Public Citizen Portal & Multi-Lingual System).

---

## Quick Overview Table

| Student | Role in Viva | Main Focus | Key Files / Modules |
| :--- | :--- | :--- | :--- |
| **Sumit** | Project Introduction & Architecture | Problem statement, Tech stack, End-to-end flow, Auto-bootstrap & Deployment | `README.md`, `App.jsx`, `server.js` (overview), `utils/seed.js`, `render.yaml` / `vercel.json` |
| **Shivam** | Backend System | Express server, MongoDB schemas, Auth middleware, PDF storage, Socket.IO server & Gemini AI API | `backend/server.js`, `config/db.js`, `models/*`, `routes/*`, `controllers/*`, `middleware/*`, `services/cloudinaryService.js`, `socket/index.js` |
| **Kunal** | Admin Portal | Admin Login, Protected Routes, Dashboard stats, Orders table, 3-language Order Form + PDF upload | `frontend/src/admin/*`, `AdminLayout.jsx`, `ProtectedRoute.jsx`, `AuthContext.jsx`, `api.js` (admin methods) |
| **Aditya** | Public Citizen Portal & Multi-Lingual System | Home page, Search/Filter directory, Order Detail + AI Summary UI, `en`/`hi`/`pa` translation & Live Toast UI | `frontend/src/pages/*`, `LanguageContext.jsx`, `translations.js`, `SocketContext.jsx`, `RealtimeToast.jsx`, `Navbar.jsx`, `OrderCard.jsx`, `url.js` |

---

## 1. Sumit — Project Introduction, Tech Stack & Overall Architecture

### Sumit Kya Explain Karega?
Sumit sabse pehle examiner ko **poora project introduce** karega — project kya hai, kya problem solve karta hai, kaunsi technologies use hui hain, aur frontend-backend-database aapas mein kaise connect hote hain.

### Key Points (Hinglish Explanation)
1. **Project Kya Hai (e-RajPatra):**
   - Yeh ek **Real-Time Multi-Lingual Government Order Publishing Platform** hai jo **MERN Stack** (MongoDB, Express.js, React, Node.js) par bana hai.
2. **Real-World Problem & Solution:**
   - **Problem:** Traditional govt websites par orders sirf ek language mein hote hain, naye order ka turant pata nahi chalta, aur legal/official language aam logon ko samajh nahi aati.
   - **Solution:**
     - **3 Languages (`en`, `hi`, `pa`):** English, Hindi aur Punjabi mein poora portal aur har order available hai.
     - **Real-Time Alerts (Socket.IO):** Jaise hi Admin order publish karta hai, bina page refresh kiye citizens ko live notification milta hai.
     - **AI Plain-Language Summary (Google Gemini):** Koi bhi citizen 1 click mein order ki 3-bullet simple summary padh sakta hai.
3. **High-Level Architecture Flow:**
   - **Frontend (React + Vite + Tailwind CSS)** → Axios ke through REST APIs call karta hai aur Socket.IO Client se live events sunta hai.
   - **Backend (Node.js + Express)** → JWT authentication, Multer PDF upload, Socket.IO broadcasting, aur Gemini AI calls handle karta hai.
   - **Database (MongoDB + Mongoose)** → `Admin` aur `GovernmentOrder` collections store karta hai.
   - **Storage & Deployment:** PDFs **Cloudinary** (ya fallback mein `backend/uploads/`) mein store hote hain. Production mein `server.js` `frontend/dist` ko single-service ki tarah serve bhi kar sakta hai.
4. **Auto-Bootstrapping Highlight:**
   - Fresh database par server start hote hi default superadmin aur sample orders + PDFs automatically create ho jaate hain (`ensureAdminBootstrapped`, `ensureOrdersBootstrapped`).

### Sumit's Viva Intro Script (Bolne Ke Liye)
> *"Good morning Sir/Ma'am. Hamare project ka naam **e-RajPatra** hai — jo ek Real-Time Multi-Lingual Government Order Publishing Platform hai, built on the **MERN Stack**. Normal government portals par 3 badi problems hoti hain: language barrier, real-time updates ki kami, aur complex legal language. Hamne isse solve karne ke liye 3 languages (**English, Hindi, Punjabi**) ka support diya hai, **Socket.IO** se instant live notifications lagaye hain, aur **Google Gemini AI** se 3-bullet citizen-friendly summary feature banaya hai. Ab Shivam backend system, Kunal admin portal, aur Aditya public citizen portal aur multilingual system detail mein explain karenge."*

### Sumit Ke Possible Viva Questions
- **Q: Is project ko banane ke liye MERN stack hi kyu chuna?**
  - **Ans:** Kyunki frontend, backend aur database sab JSON/JavaScript par kaam karte hain, jisse development fast hoti hai aur Socket.IO jaise real-time tools easily integrate ho jaate hain.
- **Q: Agar database bilkul blank ho toh project kaise chalega?**
  - **Ans:** `backend/server.js` mein auto-bootstrapping functions hain jo startup par check karte hain — agar Admin ya Orders empty hon toh default superadmin aur sample orders + PDFs automatically create ho jaate hain.

---

## 2. Shivam — Backend System (APIs, Database, Auth, PDF Storage, Socket.IO & AI)

### Owned Files
- `backend/server.js`, `backend/config/db.js`
- `backend/models/Admin.js`, `backend/models/GovernmentOrder.js`
- `backend/routes/authRoutes.js`, `backend/routes/orderRoutes.js`, `backend/routes/adminRoutes.js`
- `backend/controllers/authController.js`, `backend/controllers/orderController.js`
- `backend/middleware/authMiddleware.js`, `backend/middleware/uploadMiddleware.js`, `backend/middleware/errorMiddleware.js`
- `backend/services/cloudinaryService.js`
- `backend/socket/index.js`

### Shivam Ka Part Kaise Kaam Karta Hai (Hinglish Explanation)
1. **Server & Database (`server.js`, `config/db.js`):**
   - `http.createServer(app)` par Express app aur Socket.IO dono ek hi port (`5000`) par run hote hain.
   - `connectDB()` MongoDB se connect hota hai.
2. **Database Models (`models/`):**
   - **`Admin.js`:** `name`, `email`, `password`, `role`. Pre-save hook mein `bcryptjs` se password hash hota hai aur `matchPassword()` login par verify karta hai.
   - **`GovernmentOrder.js`:** `title` aur `description` ke liye `multilingualTextSchema` (`en`, `hi`, `pa` teeno required) banaya hai. Saath hi `orderNumber` (unique), `department`, `category`, `pdfUrl`, `pdfPublicId`, `status` (`draft`/`published`), aur multilingual search ke liye **compound text index** hai.
3. **Authentication & Security (`authController.js`, `authMiddleware.js`):**
   - `/api/auth/login` password verify karke `jsonwebtoken` se **7d expiry wala JWT token** deta hai.
   - `adminRoutes.js` par `router.use(protectAdmin)` laga hai jo `Authorization: Bearer <token>` verify karke `req.admin` attach karta hai.
4. **PDF Upload & Hybrid Storage (`uploadMiddleware.js`, `cloudinaryService.js`):**
   - Multer `memoryStorage()` use karta hai (sirf `.pdf`, max `15MB`) aur file ko buffer mein rakhta hai.
   - Agar `.env` mein Cloudinary keys hain toh `streamifier` se Cloudinary (`raw` type) par upload hota hai; warna fallback mein `backend/uploads/` disk par save hota hai.
5. **Real-Time Socket.IO (`socket/index.js`):**
   - Har client `'public_orders'` room mein join hota hai. Jab order create/publish hota hai toh `emitNewOrder` (`NEW_GOVERNMENT_ORDER`) broadcast hota hai. Update par `ORDER_UPDATED` aur delete par `ORDER_DELETED` emit hota hai.
6. **Google Gemini AI API (`summarizeOrder` in `orderController.js`):**
   - `POST /api/orders/summarize` par `@google/genai` SDK (`gemini-2.5-flash`) ko structured prompt bhejta hai jo selected language mein exact **3 JSON bullet points** return karta hai (3-attempt retry loop ke saath).

### Shivam's Viva Intro Script (Bolne Ke Liye)
> *"Sir/Ma'am, maine is project ka poora **Backend System** handle kiya hai. `server.js` mein maine Express REST APIs aur Socket.IO ko ek hi HTTP server par integrate kiya hai. MongoDB mein maine `Admin` aur `GovernmentOrder` schemas banaye hain jisme `bcryptjs` password hashing aur `en/hi/pa` multilingual sub-schema + text index hai. Admin routes `protectAdmin` JWT middleware se secured hain. PDF uploads ke liye Multer memory buffer + `cloudinaryService` banaya hai jo cloud ya local disk dono par kaam karta hai. Real-time notifications ke liye Socket.IO ka `'public_orders'` room aur AI summary ke liye `@google/genai` (`gemini-2.5-flash`) backend mein integrate kiya hai."*

### Shivam Ke Possible Viva Questions
- **Q: Multer mein `memoryStorage` kyu use kiya `diskStorage` ki jagah?**
  - **Ans:** Taaki file buffer ko `streamifier` ke through directly Cloudinary par stream kar sakein, aur agar Cloudinary configured na ho toh usi buffer ko `fs.promises.writeFile` se local disk par save kar sakein.
- **Q: Public users ko draft orders kyu nahi dikhte?**
  - **Ans:** Kyunki `getPublicOrders` aur `getPublicOrderById` mein query filter `status: 'published'` fixed hai.

---

## 3. Kunal — Admin Portal (Authentication, Dashboard, Orders Management & Form)

### Owned Files
- `frontend/src/context/AuthContext.jsx`
- `frontend/src/components/ProtectedRoute.jsx`
- `frontend/src/layouts/AdminLayout.jsx`
- `frontend/src/admin/AdminLoginPage.jsx`
- `frontend/src/admin/AdminDashboardPage.jsx`
- `frontend/src/admin/AdminOrdersListPage.jsx`
- `frontend/src/admin/AdminOrderFormPage.jsx`
- `frontend/src/services/api.js` (Axios interceptors + Admin API methods)

### Kunal Ka Part Kaise Kaam Karta Hai (Hinglish Explanation)
1. **Admin Login & Session Management (`AdminLoginPage.jsx`, `AuthContext.jsx`):**
   - Admin email/password submit karta hai → `POST /api/auth/login` call hota hai.
   - Success par JWT token `localStorage` (`rajpatra_admin_token`) aur admin details `rajpatra_admin_data` mein save hote hain.
   - Page reload par `AuthContext` automatically `/api/auth/me` call karke session verify karta hai.
2. **Route & Request Protection (`ProtectedRoute.jsx`, `api.js`):**
   - `ProtectedRoute` check karta hai ki `isAuthenticated` true hai ya nahi; warna `/admin/login` par redirect kar deta hai.
   - `services/api.js` mein Axios **Request Interceptor** har API call mein `Authorization: Bearer <token>` lagata hai, aur **Response Interceptor** `401` aane par token clear karke login page par bhej deta hai.
3. **Admin Dashboard (`AdminDashboardPage.jsx`):**
   - `GET /api/admin/orders/stats/summary` se Total Orders, Published Orders, Draft Orders, Department-wise breakdown aur Recent Orders cards dikhata hai.
4. **Orders Management (`AdminOrdersListPage.jsx`):**
   - Yahan Admin saare orders (draft + published) dekh sakta hai, search/filter kar sakta hai, 1 click mein **Publish/Draft status toggle** (`PATCH /api/admin/orders/:id/status`) kar sakta hai, Edit par ja sakta hai, ya Delete (`DELETE /api/admin/orders/:id`) kar sakta hai.
5. **Create / Edit Order Form (`AdminOrderFormPage.jsx`):**
   - Same component Create (`/admin/orders/new`) aur Edit (`/admin/orders/edit/:id`) dono ke liye use hota hai (`isEditing = Boolean(id)`).
   - Isme **3 Language Tabs (`en`, `hi`, `pa`)** hain — teeno mein Title aur Description bharna zaroori hai.
   - PDF file select karne par client-side validation (`.pdf` aur `<= 15MB`) hoti hai.
   - Submit par `FormData` banakar `title` aur `description` ko `JSON.stringify()` karke `multipart/form-data` ke through backend par bheja jata hai.

### Kunal's Viva Intro Script (Bolne Ke Liye)
> *"Sir/Ma'am, maine is project ka **Admin Portal** develop kiya hai. `AuthContext`, `ProtectedRoute`, aur Axios interceptors ke through maine secure JWT-based admin session aur auto-logout on 401 implement kiya hai. Admin Dashboard par live statistics aur department breakdown dikhta hai. `AdminOrdersListPage` se admin saare draft aur published orders manage, delete, aur 1-click publish/unpublish kar sakta hai. `AdminOrderFormPage` mein maine 3-language tab interface (`en`, `hi`, `pa`) aur PDF upload validation (`15MB` limit) banaya hai jo `FormData` ke through create aur edit dono handle karta hai."*

### Kunal Ke Possible Viva Questions
- **Q: `AdminOrderFormPage` mein `title` aur `description` ko `JSON.stringify` karke kyu bhejte hain?**
  - **Ans:** Kyunki jab hum PDF file ke saath `multipart/form-data` bhejte hain, toh nested objects (`{ en, hi, pa }`) directly nahi bheje ja sakte; isliye JSON string banakar bhejte hain aur backend par `parseMultilingual()` use wapas object mein parse karta hai.
- **Q: Create aur Edit ke liye alag-alag page kyu nahi banaye?**
  - **Ans:** Code reusability ke liye ek hi `AdminOrderFormPage` component banaya hai jo `useParams()` se `id` check karke Create ya Edit mode mein switch ho jata hai.

---

## 4. Aditya — Public Citizen Portal, Multi-Lingual System & Real-Time UI

### Owned Files
- `frontend/src/context/LanguageContext.jsx`, `frontend/src/utils/translations.js`, `frontend/src/utils/url.js`
- `frontend/src/context/SocketContext.jsx`, `frontend/src/components/RealtimeToast.jsx`
- `frontend/src/layouts/PublicLayout.jsx`, `frontend/src/components/Navbar.jsx`, `frontend/src/components/Footer.jsx`, `frontend/src/components/OrderCard.jsx`
- `frontend/src/pages/HomePage.jsx`, `frontend/src/pages/OrdersListPage.jsx`, `frontend/src/pages/OrderDetailPage.jsx`

### Aditya Ka Part Kaise Kaam Karta Hai (Hinglish Explanation)
1. **Multi-Lingual System (`LanguageContext.jsx`, `translations.js`):**
   - Poora citizen portal **English (`en`), Hindi (`hi`), aur Punjabi (`pa`)** mein instantly switch hota hai aur choice `localStorage` (`rajpatra_language`) mein save rehti hai.
   - `t(key)` function `translations.js` se static UI labels (Navbar, buttons, headings) translate karta hai.
   - `getLocalized(fieldObj)` order ke database fields (`title` / `description`) ko current language mein return karta hai.
   - Accessibility ke liye `adjustFontSize(-1 / 0 / 1)` root font size (`14px` / `16px` / `18px`) change karta hai.
2. **Public Home Page (`HomePage.jsx`):**
   - Hero section, quick search bar (jo `/orders?search=...` par le jaata hai), metrics counter strip, 6 department quick-cards, aur latest 6 published orders dikhata hai.
   - Jab bhi naya Socket notification aata hai, `HomePage` automatically `fetchOrders()` karke latest list update kar deta hai.
3. **Orders Directory & Filters (`OrdersListPage.jsx`, `OrderCard.jsx`):**
   - Full searchable directory jisme keyword search (teeno languages + order number), Department dropdown, Category dropdown, Start/End Date filters, aur Pagination integrated hain.
4. **Order Detail Page & AI Summary UI (`OrderDetailPage.jsx`, `url.js`):**
   - Citizen kisi bhi order ko 3 language tabs mein padh sakta hai, `window.print()` se print aur `navigator.share` / clipboard se share kar sakta hai.
   - `getPdfFullUrl()` Cloudinary URLs aur local `/uploads/...` PDFs dono ke liye sahi download/preview link banata hai.
   - **AI Plain-Language Summary** button dabane par `POST /api/orders/summarize` call hota hai aur 3 simple bullet points dikhte hain (jo `aiSummaries` state mein language-wise cache bhi hote hain).
5. **Real-Time Notification UI (`SocketContext.jsx`, `RealtimeToast.jsx`, `Navbar.jsx`):**
   - `SocketContext` backend se `'NEW_GOVERNMENT_ORDER'` event sunta hai, Navbar ki notification bell par `unreadCount` badge badhata hai, aur screen par 8 seconds ka live `RealtimeToast` banner dikhata hai.

### Aditya's Viva Intro Script (Bolne Ke Liye)
> *"Sir/Ma'am, maine **Public Citizen Portal aur Multi-Lingual System** develop kiya hai. `LanguageContext` aur `translations.js` ki help se poora UI aur database se aane wale orders bina reload kiye English, Hindi aur Punjabi mein switch hote hain, saath hi font-size accessibility controls bhi hain. Public portal mein maine Home page, multi-filter Orders Directory with pagination, aur Order Detail page banaya hai jahan citizens official PDF view/download kar sakte hain, print/share kar sakte hain, aur 1 click mein **AI Plain-Language Summary** dekh sakte hain. Saath hi `SocketContext` aur `RealtimeToast` ke through naye orders ka live pop-up notification bhi show hota hai."*

### Aditya Ke Possible Viva Questions
- **Q: Static UI aur Database order content dono kaise translate hote hain?**
  - **Ans:** Static UI ke liye `translations.js` dictionary + `t(key)` use hota hai, aur dynamic database content ke liye `getLocalized(order.title)` use hota hai jo MongoDB object `{ en, hi, pa }` se current language ki value nikalta hai.
- **Q: Agar user AI Summary ek baar generate kar le aur language tab badal kar wapas aaye toh kya dobara API call hoti hai?**
  - **Ans:** Nahi, `OrderDetailPage` mein `aiSummaries` object state mein language-wise caching ki gayi hai (`aiSummaries[lang]`), isliye same language ke liye dobara Gemini API call nahi hoti.
