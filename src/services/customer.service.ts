import api from '@/lib/axios';
import { UpdateCustomerInput, SiteCustomersResponse } from '@/schemas/customer.schema';

export const customerService = {
  getAllCustomers: (status?: string) =>
    api.get('/customers', { params: status ? { status } : {} }),

  getSiteCustomers: (siteId: string): Promise<SiteCustomersResponse> =>
    api.get(`/sites/${siteId}/customers`),

  getFlatCustomer: (siteId: string, flatId: string) =>
    api.get(`/sites/${siteId}/flats/${flatId}/customer`),

  updateCustomer: (siteId: string, flatId: string, customerId: string, data: UpdateCustomerInput) =>
    api.put(`/sites/${siteId}/flats/${flatId}/customer/${customerId}`, data),

  cancelBooking: (siteId: string, flatId: string, customerId: string) =>
    api.delete(`/sites/${siteId}/flats/${flatId}/customer/${customerId}`),
};
