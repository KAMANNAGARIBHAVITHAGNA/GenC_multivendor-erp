import { apiClient } from './client';

export interface UserInfo {
  id: string;
  email: string;
  role: 'ADMIN' | 'VENDOR_MANAGER' | 'STORE_MANAGER' | 'CUSTOMER';
  firstName: string;
  lastName: string;
  storeId?: string | null;
  storeName?: string | null;
  storeCode?: string | null;
  vendorId?: string | null;
  customerId?: string | null;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  data: {
    accessToken: string;
    user: UserInfo;
  };
}

export const authApi = {
  login: async (credentials: { email: string; password: string }): Promise<LoginResponse> => {
    const response = await apiClient.post('/auth/login', credentials);
    return response.data;
  },

  refresh: async () => {
    const response = await apiClient.post('/auth/refresh');
    return response.data;
  },

  logout: async () => {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      localStorage.removeItem('genc_access_token');
      localStorage.removeItem('genc_user');
    }
  },
};
