export interface MallProduct {
  id: number;
  name: string;
  description: string | null;
  category: string;
  priceCents: number;
  maxCoins: number;
  icon: string;
  color: string;
}

export interface MallOrder {
  id: number;
  productId: number;
  productName: string;
  productIcon: string;
  productColor: string;
  category: string;
  priceCents: number;
  coinsUsed: number;
  cashPaidCents: number;
  status: string;
  createdAt: string;
}
