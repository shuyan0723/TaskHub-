import { get, post } from './http';
import type { MallOrder, MallProduct } from '@/types/mall';

export const mallApi = {
  products: () => get<MallProduct[]>('/api/mall/products'),
  orders: () => get<MallOrder[]>('/api/mall/orders'),
  createOrder: (productId: number, coinsToUse: number) =>
    post<MallOrder>('/api/mall/orders', { productId, coinsToUse }),
};
