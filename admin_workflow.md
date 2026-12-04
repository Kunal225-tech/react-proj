# e-RajPatra — Admin Portal Complete Workflow (Kunal's Part — Hinglish Guide)

> **Purpose:** Yeh file poora **Admin Part** step-by-step explain karti hai — Login se lekar Dashboard, Orders Management, Create/Edit Form, PDF Upload, aur Route Protection tak.

---

## 1. Admin Part Mein Kaun-Kaun Si Files Hain?

### Frontend (`frontend/src/`)
1. `context/AuthContext.jsx` → Admin login state, JWT token, `localStorage` persistence, aur session verification.
2. `components/ProtectedRoute.jsx` → Route guard jo bina login wale user ko `/admin/login` par bhejta hai.
3. `layouts/AdminLayout.jsx` → Admin Sidebar, Top status header, User info card, Logout button, aur `<Outlet />`.
4. `admin/AdminLoginPage.jsx` → Login form + auto-fill demo credentials (`admin@rajpatra.gov.in` / `Admin@12345`).
5. `admin/AdminDashboardPage.jsx` → 4 Metric cards, Recent orders table, aur Department breakdown.
6. `admin/AdminOrdersListPage.jsx` → Saare orders (draft + published) ki table, search, status filter, pagination, publish/draft toggle, aur delete confirmation.
7. `admin/AdminOrderFormPage.jsx` → Create (`/admin/orders/new`) aur Edit (`/admin/orders/edit/:id`) dono ke liye single reusable form with 3 language tabs (`en`, `hi`, `pa`) aur PDF upload.
8. `services/api.js` → Axios interceptors (JWT attach karna + `401` handle karna) aur admin API functions.

### Backend Connection (Jo Admin Requests Handle Karta Hai)
- `routes/authRoutes.js` & `controllers/authController.js` → `/api/auth/login` aur `/api/auth/me`.
- `middleware/authMiddleware.js` (`protectAdmin`) → Har admin request par JWT token verify karta hai.
- `routes/adminRoutes.js` & `controllers/orderController.js` → Admin CRUD, stats summary, aur Socket.IO trigger.

---

## 2. Step-by-Step Admin Workflow (Kaise Kaam Karta Hai?)

### Step 1: Admin Login Flow (`AdminLoginPage.jsx` + `AuthContext.jsx`)
1. User `/admin/login` par jata hai.
2. `useEffect` check karta hai: agar `isAuthenticated` pehle se `true` hai, toh seedha `/admin/dashboard` par redirect (`replace: true`) kar deta hai.
3. Form submit karne par `handleSubmit` `AuthContext` ka `login(email, password)` call karta hai:
   - `api.post('/auth/login', { email, password })` backend ko jata hai.
   - Backend `Admin` model mein `bcrypt.compare()` se password check karta hai aur 7-day expiry wala **JWT token** return karta hai.
   - `AuthContext` token ko `localStorage` mein `'rajpatra_admin_token'` key se aur admin object ko `'rajpatra_admin_data'` key se save karta hai.
   - Uske baad `navigate('/admin/dashboard')` chal jata hai.

---

### Step 2: Session Persistence & Route Protection (`AuthContext.jsx` + `ProtectedRoute.jsx` + `api.js`)
Jab admin page reload karta hai ya directly `/admin/dashboard` kholta hai:
1. **`AuthContext` Mount Check (`useEffect` with `[]`):**
   - `localStorage` se `'rajpatra_admin_token'` padhta hai.
   - Agar token hai, toh `getAdminProfile()` (`GET /api/auth/me`) call karke backend se verify karta hai ki token valid hai aur admin exist karta hai.
   - Agar token invalid/expired nikle toh `logout()` call karke `localStorage` clear kar deta hai.
2. **`ProtectedRoute.jsx` Guard:**
   - Jab tak `loading === true` hai, spinner dikhata hai (`"Verifying Administrative Session..."`).
   - Agar `isAuthenticated` `false` hai, toh `<Navigate to="/admin/login" replace />` kar deta hai.
   - Agar `true` hai, toh `<Outlet />` render karta hai → jisse `AdminLayout` aur uske child pages khulte hain.
3. **Axios Interceptors (`services/api.js`):**
   - **Request Interceptor:** Har API call ke header mein automatically `Authorization: Bearer <token>` lagata hai.
   - **Response Interceptor:** Agar kisi bhi admin API se `401 Unauthorized` aaye, toh automatically `localStorage` clear karke `window.location.href = '/admin/login'` par bhej deta hai.

---

### Step 3: Admin Layout & Navigation (`AdminLayout.jsx`)
- Left side mein fixed **Sidebar** hai jisme:
  - Active route highlight (`useLocation().pathname === path`) ke saath links hain: **Dashboard** (`/admin/dashboard`), **Manage Orders** (`/admin/orders`), **Publish New Order** (`/admin/orders/new`), aur **View Citizen Portal** (`/` new tab mein).
  - Bottom mein logged-in Admin ka naam, email, aur **Logout** button hai (`logout()` + `navigate('/admin/login')`).
- Right side mein Top status bar aur `<Outlet />` hai jahan Dashboard, Orders List, ya Order Form render hota hai.

---

### Step 4: Admin Dashboard (`AdminDashboardPage.jsx`)
1. Page load hote hi `useEffect` `getAdminStats()` (`GET /api/admin/orders/stats/summary`) call karta hai.
2. Backend MongoDB `countDocuments` aur `aggregate` se 4 metrics deta hai:
   - **Total Orders** (`stats.totalOrders`)
   - **Published Orders** (`stats.publishedOrders`)
   - **Drafts** (`stats.draftOrders`)
   - **Active Portfolios** (`stats.departmentBreakdown.length`)
3. Saath hi **Recent Orders Table** dikhta hai jahan se admin directly 1 click mein status **Draft ↔ Published** toggle (`handleToggle` → `toggleAdminOrderStatus(id)`) kar sakta hai aur metrics auto-refresh ho jaate hain.

---

### Step 5: Admin Orders Registry (`AdminOrdersListPage.jsx`)
1. `useEffect([page, status])` `getAdminOrders({ page, limit: 12, search, status })` call karta hai → `GET /api/admin/orders`.
2. Yahan Admin ko saare orders (both `draft` and `published`) dikhte hain — jabki public portal par sirf `published` dikhte hain.
3. **Features:**
   - **Search:** Order number ya title keywords se search (`setPage(1)` + `fetchOrders()`).
   - **Status Filter Tabs:** `all`, `published`, `draft`.
   - **Quick Publish/Draft Toggle:** `PATCH /api/admin/orders/:id/status` call hota hai. Agar order `draft` se `published` hota hai toh backend automatically Socket.IO se `'NEW_GOVERNMENT_ORDER'` broadcast karta hai!
   - **Edit Button:** `/admin/orders/edit/:id` par le jata hai.
   - **Delete Button:** Confirmation ke baad `DELETE /api/admin/orders/:id` call karta hai (jo PDF storage aur MongoDB dono se delete karta hai).

---

### Step 6: Create & Edit Order Form + PDF Upload (`AdminOrderFormPage.jsx`)
Yeh ek **reusable component** hai jo dono routes handle karta hai:
- `/admin/orders/new` → `id` undefined hai → `isEditing = false` (Create Mode)
- `/admin/orders/edit/:id` → `id` present hai → `isEditing = true` (Edit Mode)

**Kaise kaam karta hai:**
1. **Edit Mode Data Load:** Agar `isEditing` true hai, toh `useEffect` `getAdminOrderById(id)` call karke saare fields (`orderNumber`, `department`, `category`, `publicationDate`, `status`, `title`, `description`, `existingPdfUrl`) pre-fill kar deta hai.
2. **3-Language Tabs (`activeLangTab`: `'en' | 'hi' | 'pa'`):**
   - `title` aur `description` state objects hain: `{ en: '', hi: '', pa: '' }`.
   - Submit par validation check karta hai ki **teeno languages** mein Title aur Description bhare hon.
3. **PDF Client-Side Validation (`handleFileChange`):**
   - Check karta hai ki file `.pdf` (`application/pdf`) ho aur size `15MB` se zyada na ho.
4. **FormData Submission (`handleSubmit`):**
   - Kyunki PDF file upload karni hai, isliye normal JSON ki jagah `new FormData()` banaya jata hai.
   - `title` aur `description` objects ko `JSON.stringify()` karke append kiya jata hai (taaki `multipart/form-data` mein nested object pass ho sake).
   - Agar `pdfFile` select ki hai toh `formData.append('pdf', pdfFile)` lagaya jata hai.
   - `isEditing` ke hisaab se `updateAdminOrder(id, formData)` (`PUT`) ya `createAdminOrder(formData)` (`POST`) call hota hai, aur success par `navigate('/admin/orders')` chal jata hai.

---

## 3. Admin Part Ke Important Viva Questions (Short Answers)

1. **Q: `ProtectedRoute.jsx` mein `loading` state check karna kyu zaroori hai?**
   - **Ans:** Kyunki page refresh par `AuthContext` `/api/auth/me` se token verify kar raha hota hai; agar `loading` check na karein toh verification complete hone se pehle hi user `/admin/login` par redirect ho jayega.

2. **Q: Create aur Edit ke liye ek hi `AdminOrderFormPage` component kaise kaam karta hai?**
   - **Ans:** `useParams()` se `id` check karte hain (`isEditing = Boolean(id)`). Edit mode mein `useEffect` existing order fetch karke form pre-fill karta hai aur submit par `PUT` API call hoti hai; Create mode mein blank form aur `POST` API call hoti hai.

3. **Q: `FormData` mein `title` aur `description` ko `JSON.stringify()` kyu kiya?**
   - **Ans:** `multipart/form-data` mein nested JavaScript objects (`{ en, hi, pa }`) directly nahi bheje ja sakte, isliye JSON string banakar bhejte hain aur backend par `parseMultilingual()` use wapas object bana deta hai.

4. **Q: Agar admin ka token expire ho jaye ya koi manually galat token daal de toh kya hoga?**
   - **Ans:** `services/api.js` ka Response Interceptor `401` status catch karta hai, `localStorage` se token aur admin data remove karta hai, aur user ko `/admin/login` par redirect kar deta hai.

5. **Q: Admin jab koi order `draft` se `published` karta hai toh public portal par kya hota hai?**
   - **Ans:** Backend status update karne ke saath Socket.IO se `'NEW_GOVERNMENT_ORDER'` event broadcast karta hai, jisse saare connected public users ko bina refresh kiye live toast notification mil jata hai.
