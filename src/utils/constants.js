export const WHITELIST_DOMAINS = [
  "http://localhost:3000",
  "http://127.0.0.1:3000"
];

export const API_ROOT = "/api";

export const ORDER_STATUSES = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  PREPARING: "preparing",
  READY: "ready",
  DELIVERING: "delivering",
  DELIVERED: "delivered",
  CANCELLED: "cancelled"
};

export const PAYMENT_METHODS = {
  COD: "COD",
  CASH: "CASH",
  CREDIT_CARD: "CREDIT_CARD",
  E_WALLET: "E_WALLET"
};

export const RESTAURANT_SORT_OPTIONS = ["popularity", "rating", "price", "distance", "newest"];
export const MENU_SORT_OPTIONS = ["popularity", "price", "rating"];

export const MENU_CATEGORIES = [
  {
    key: "com",
    name: "Cơm"
  },
  {
    key: "bun-pho-chao",
    name: "Bún - Phở - Cháo"
  },
  {
    key: "hai-san",
    name: "Hải sản"
  },
  {
    key: "coffee",
    name: "Coffee"
  },
  {
    key: "do-an-nhe",
    name: "Đồ ăn nhẹ"
  },
  {
    key: "do-an-nhanh",
    name: "Đồ ăn nhanh"
  }
];
