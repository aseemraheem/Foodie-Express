# FOODIE EXPRESS — User Manual

## Customer Guide

1. **Browse & Search:** Visit the Home page or click **Restaurants** to browse all 10 partner kitchens, filter by cuisine chips (`Burgers`, `Pizza`, `Biryani`, `BBQ & Grill`, `Sushi`, etc.), filter by **Open Now**, or search any dish name.
2. **Register / Sign In:** Click **Sign up** in the header to create a customer account.
3. **Add Food to Cart:** Open any restaurant card, optionally filter menu items (`Popular`, `Vegetarian`, `Spicy`), tap a dish to open the customization modal, enter special instructions, adjust quantity, and click **Add**.
4. **Single-Restaurant Basket Protection:** If you add a dish from a different kitchen while your cart isn't empty, Foodie Express asks whether to keep your current basket or replace it cleanly.
5. **Apply Promo Codes:** In the Cart page (`/cart`), enter:
   - `FOODIE10` — 10% off (orders Rs. 500+, max Rs. 500 off)
   - `WELCOME200` — Rs. 200 off (orders Rs. 800+)
   - `EXPRESS50` — Rs. 150 off (orders Rs. 600+)
   - Orders over **Rs. 2,500** automatically unlock **Free Delivery**!
6. **Checkout:** Go to `/checkout`, select or create a delivery address, choose **Cash on Delivery (COD)** or **Demo Online Pay**, add optional notes, and click **Place Order**.
7. **Live Tracking:** You are immediately taken to `/orders/<id>`, which receives real-time status updates (`Pending → Confirmed → Preparing → Out for Delivery → Delivered`) over Server-Sent Events (SSE). Orders may be cancelled while `Pending` or `Confirmed`.
8. **Profile & Address Book:** Open `/profile` to update your name/phone, add multiple addresses (`Home`, `Office`, `Hostel`), switch your default address, or log out.

## Administrator Guide

1. Log in at `/login` with your administrator credentials.
2. Open **Admin** in the top navigation bar (`/admin`).
3. Use the top pill tabs to manage:
   - **Overview:** Revenue KPIs, 7-day sales bar chart, and top-performing restaurants.
   - **Orders:** Filter by status, view live incoming orders, and change order status (`Pending` through `Delivered` or `Cancelled`). Marking a COD order **Delivered** automatically marks its payment **Paid**.
   - **Restaurants:** Add, edit, toggle open/featured status, or delete partner kitchens.
   - **Menu Items:** Add dishes, update prices, toggle availability/dietary flags, or remove items.
   - **Categories:** Manage cuisine categories shown on the home carousel.
   - **Users:** Inspect customer order counts, total spent, and deactivate/reactivate accounts.
