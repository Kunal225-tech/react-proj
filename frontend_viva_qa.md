# e-RajPatra — Frontend (React) Viva Q&A (Short & Concise)

> **Tip:** Har answer 2–3 lines mein crisp rakha gaya hai taaki aap viva mein turant aur confidently bol sakein.

---

## 1. React & Vite Basics

1. **Q: Create React App (CRA) ki jagah Vite kyu use kiya?**
   - **Ans:** Vite native ES modules use karta hai, jisse dev server turant start hota hai, HMR (Hot Module Replacement) fast milta hai, aur `vite build` lightweight production bundle banata hai.

2. **Q: `main.jsx` mein `<React.StrictMode>` kya karta hai?**
   - **Ans:** Yeh development mode mein potential bugs, unsafe lifecycles, aur missing `useEffect` cleanups pakadne ke liye components ko double-check karta hai. Production build par iska koi effect nahi hota.

3. **Q: Virtual DOM kya hota hai aur React kaise fast kaam karta hai?**
   - **Ans:** Virtual DOM real DOM ki ek lightweight JavaScript copy hoti hai. State change hone par React pehle Virtual DOM mein diffing karta hai aur sirf wahi exact nodes real DOM mein update karta hai jo change hue hain.

4. **Q: `package.json` mein `"type": "module"` ka kya matlab hai?**
   - **Ans:** Iska matlab frontend project ES Modules (`import`/`export` syntax) use karta hai, CommonJS (`require`/`module.exports`) nahi.

---

## 2. Context API & State Management

5. **Q: Redux ki jagah Context API kyu use kiya?**
   - **Ans:** Hamari app mein 3 global states hain (`LanguageContext`, `AuthContext`, `SocketContext`). Medium-scale app ke liye React ka built-in Context API bina extra Redux boilerplate ke cleanly kaam karta hai.

6. **Q: `App.jsx` mein teeno Providers ko kis order mein aur kyu wrap kiya hai?**
   - **Ans:** `LanguageProvider` → `AuthProvider` → `SocketProvider` → `BrowserRouter`. Isse poore app ke har route aur component ko language, auth, aur socket state `useContext` ke through mil jaati hai.

7. **Q: Custom hooks (`useAuth`, `useLanguage`, `useSocket`) kyu banaye?**
   - **Ans:** Taaki har component mein baar-baar `useContext(AuthContext)` na likhna pade, aur agar koi component Provider ke bahar hook call kare toh clear error throw ho jaye.

8. **Q: Page refresh karne par login aur selected language lost kyu nahi hoti?**
   - **Ans:** Kyunki `AuthContext` JWT token ko `localStorage` (`rajpatra_admin_token`) mein aur `LanguageContext` language ko `localStorage` (`rajpatra_language`) mein persist karta hai.

---

## 3. React Hooks (`useState`, `useEffect`, `useParams`, `useNavigate`)

9. **Q: `useEffect` mein dependency array (`[]`, `[id]`, `[notifications]`) kaise kaam karta hai?**
   - **Ans:**
     - `[]` (Empty): Sirf component mount par 1 baar chalta hai (jaise `AuthContext` mein session verify karna).
     - `[id]`: Jab URL param `id` badalta hai tab chalta hai (jaise `OrderDetailPage.jsx`).
     - `[notifications]`: Jab naya socket notification aata hai tab `HomePage.jsx` mein `fetchOrders()` auto-trigger hota hai.

10. **Q: `SocketContext.jsx` mein `useEffect` ke andar `return () => socketInstance.disconnect()` kyu likha hai?**
    - **Ans:** Yeh cleanup function hai. Component unmount hone par WebSocket connection close karne ke liye likha hai taaki memory leak ya duplicate listeners na banein.

11. **Q: `useNavigate` aur `<Link>` mein kya farak hai?**
    - **Ans:** `<Link>` declarative navigation ke liye hai (user click kare), jabki `useNavigate` programmatic navigation ke liye hai — jaise `HomePage.jsx` mein search form submit hone par `navigate('/orders?search=...')` call karna.

12. **Q: `useParams` ka use kahan aur kaise kiya hai?**
    - **Ans:** `OrderDetailPage.jsx` mein order `id` nikalne ke liye, aur `AdminOrderFormPage.jsx` mein check karne ke liye ki form **Create** mode mein hai ya **Edit** mode (`isEditing = Boolean(id)`).

---

## 4. React Router v6 & Protected Routes

13. **Q: React Router v6 mein `<Outlet />` kya karta hai?**
    - **Ans:** `<Outlet />` parent layout route (`PublicLayout` ya `AdminLayout`) ke andar child route ka component render karne ke liye placeholder ka kaam karta hai.

14. **Q: `ProtectedRoute.jsx` kaise kaam karta hai?**
    - **Ans:** Yeh `useAuth()` se `loading` aur `isAuthenticated` check karta hai. Jab tak token verify ho raha hai tab loader dikhata hai; agar authenticated nahi hai toh `<Navigate to="/admin/login" replace />` kar deta hai; warna `<Outlet />` render karta hai.

15. **Q: `<Navigate to="..." replace />` mein `replace` prop kyu lagate hain?**
    - **Ans:** `replace` browser history stack mein current entry ko replace kar deta hai, taaki user Back button dabakar wapas unauthorized ya invalid route par na aa sake.

16. **Q: `App.jsx` mein `path="*"` route kyu rakha hai?**
    - **Ans:** Yeh catch-all fallback route hai — agar user koi galat URL dale toh app crash hone ki jagah automatically `/` (HomePage) par redirect ho jaati hai.

---

## 5. Forms, API Integration & Axios Interceptors

17. **Q: Controlled component kya hota hai? Aapne kahan use kiya hai?**
    - **Ans:** Jisme input ki value React `useState` control karta hai (`value` + `onChange`). `HomePage.jsx` ka search bar aur `AdminOrderFormPage.jsx` ke saare inputs controlled components hain.

18. **Q: `AdminOrderFormPage.jsx` mein `title` aur `description` ko `JSON.stringify` karke `FormData` mein kyu bheja?**
    - **Ans:** Kyunki PDF upload ke liye `multipart/form-data` use hota hai aur `FormData` nested JS objects (`{ en, hi, pa }`) directly nahi bhej sakta, isliye JSON string banakar bhejte hain.

19. **Q: `services/api.js` mein Axios Interceptors kya karte hain?**
    - **Ans:**
      - **Request Interceptor:** Har API call ke header mein `localStorage` se `Authorization: Bearer <token>` automatically attach karta hai.
      - **Response Interceptor:** Agar backend `401 Unauthorized` bheje, toh token clear karke user ko `/admin/login` par redirect karta hai.

20. **Q: Frontend ko kaise pata chalta hai ki dev mein `localhost:5000` aur production mein live URL use karna hai?**
    - **Ans:** `api.js` aur `url.js` mein `import.meta.env.VITE_API_URL` aur `import.meta.env.PROD` check hota hai — dev mein `http://localhost:5000/api` aur single-service production mein relative `/api` (ya `window.location.origin`) use hota hai.

---

## 6. Performance, Multi-Lingual & Styling

21. **Q: `OrderDetailPage.jsx` mein AI Summary ke liye caching kaise ki hai?**
    - **Ans:** `aiSummaries` state object mein language key ke hisaab se result store hota hai (`{ [lang]: bullets }`). Agar us language ki summary pehle se state mein hai toh dobara API call nahi hoti.

22. **Q: `LanguageContext.jsx` mein `t()` aur `getLocalized()` mein kya difference hai?**
    - **Ans:** `t(key)` `translations.js` se static UI labels (buttons, headings) translate karta hai, jabki `getLocalized(fieldObj)` MongoDB se aane wale dynamic order object `{ en, hi, pa }` se current language ka text nikalta hai.

23. **Q: Font size accessibility feature kaise kaam karta hai?**
    - **Ans:** `LanguageContext` ka `adjustFontSize(-1 / 0 / 1)` `document.documentElement.style.fontSize` ko `14px`, `16px`, ya `18px` set karta hai, jisse Tailwind ki `rem`-based typography automatically scale ho jaati hai.

24. **Q: Tailwind CSS use karne ka kya fayda hua?**
    - **Ans:** Utility-first classes (`flex`, `grid`, `sm:`, `md:`) se alag CSS files likhe bina fast aur mobile-responsive government portal UI ban gaya.
