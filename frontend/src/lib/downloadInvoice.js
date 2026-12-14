import api from './api';

/**
 * Fetch and trigger a reliable browser download for an order's PDF GST invoice.
 */
export async function downloadOrderInvoicePdf(orderId, orderNumber) {
  const response = await api.get(`/orders/${orderId}/invoice`, {
    responseType: 'blob',
  });

  const blob = new Blob([response.data], { type: 'application/pdf' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Invoice-${orderNumber || orderId}.pdf`;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();

  setTimeout(() => {
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }, 1500);
}
