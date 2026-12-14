import PDFDocument from 'pdfkit';
import { Invoice } from '../models/Invoice.js';
import { AdminSetting } from '../models/AdminSetting.js';
import { env } from '../config/env.js';

export async function createOrGetInvoiceForOrder(order) {
  const existing = await Invoice.findOne({ order: order._id });
  if (existing) {
    if (existing.paymentStatus !== order.paymentStatus) {
      existing.paymentStatus = order.paymentStatus;
      await existing.save();
    }
    return existing;
  }

  const settings = await AdminSetting.findOne({ key: 'global' });
  const datePart = new Date(order.createdAt || Date.now()).toISOString().slice(0, 10).replace(/-/g, '');
  const randomSuffix = String(Math.floor(1000 + Math.random() * 9000));
  const invoiceNumber = `INV-${datePart}-${randomSuffix}`;

  const addr = order.shippingAddress;
  const formattedAddress = `${addr.houseNumber}, ${addr.street}, ${addr.city}, ${addr.district}, ${addr.state} - ${addr.pinCode}${
    addr.landmark ? ` (Near ${addr.landmark})` : ''
  }`;

  const invoice = await Invoice.create({
    invoiceNumber,
    order: order._id,
    user: order.user,
    invoiceDate: order.createdAt || new Date(),
    sellerDetails: {
      legalName: settings?.businessLegalName || env.business.legalName,
      gstin: settings?.gstin || env.business.gstin,
      address: settings?.businessAddress || env.business.address,
      phone: settings?.contactPhone || env.business.phone,
      email: settings?.contactEmail || env.business.email,
    },
    buyerDetails: {
      name: order.customerDetails.fullName,
      email: order.customerDetails.email,
      phone: order.customerDetails.phone,
      address: formattedAddress,
    },
    items: order.items.map((item) => ({
      name: item.name,
      description: `${item.weight} | Pack of ${item.packSize} wicks`,
      hsnCode: item.hsnCode || '56012190',
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      discount: item.discountAmount,
      taxableAmount: item.taxableAmount,
      gstRate: item.gstRate,
      gstAmount: item.gstAmount,
      lineTotal: item.lineTotal,
    })),
    totals: {
      subtotal: order.pricing.itemsSubtotal,
      discount: (order.pricing.productDiscount || 0) + (order.pricing.couponDiscount || 0),
      taxableAmount: order.pricing.taxableTotal,
      cgst: order.pricing.cgstTotal,
      sgst: order.pricing.sgstTotal,
      totalGst: order.pricing.gstTotal,
      deliveryCharges: order.pricing.deliveryCharges,
      grandTotal: order.pricing.grandTotal,
    },
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
  });

  order.invoice = invoice._id;
  await order.save();

  return invoice;
}

export function buildInvoicePdfBuffer(invoice, order) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 45, size: 'A4' });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header Saffron Banner
    doc.rect(0, 0, doc.page.width, 95).fill('#EA580C');
    doc.fillColor('#FFFFFF').fontSize(22).font('Helvetica-Bold').text('COTTON WICKS STORE', 45, 28);
    doc
      .fontSize(10)
      .font('Helvetica')
      .text('Pure Cotton Wicks for Every Sacred Moment', 45, 55);

    doc
      .fontSize(16)
      .font('Helvetica-Bold')
      .text('TAX INVOICE', 400, 32, { align: 'right', width: 150 });
    doc
      .fontSize(9)
      .font('Helvetica')
      .text(`Invoice #: ${invoice.invoiceNumber}`, 360, 56, { align: 'right', width: 190 });
    doc.text(`Order #: ${order.orderNumber}`, 360, 70, { align: 'right', width: 190 });

    // Seller & Buyer Info
    doc.fillColor('#1F2937').moveDown(3);
    const topY = 115;

    doc.fontSize(10).font('Helvetica-Bold').text('SOLD BY:', 45, topY);
    doc
      .fontSize(9)
      .font('Helvetica')
      .text(invoice.sellerDetails.legalName, 45, topY + 16)
      .text(invoice.sellerDetails.address, 45, topY + 30, { width: 230 })
      .text(`GSTIN: ${invoice.sellerDetails.gstin}`, 45, topY + 62)
      .text(`Phone: ${invoice.sellerDetails.phone}`, 45, topY + 75)
      .text(`Email: ${invoice.sellerDetails.email}`, 45, topY + 88);

    doc.fontSize(10).font('Helvetica-Bold').text('BILL TO / SHIP TO:', 310, topY);
    doc
      .fontSize(9)
      .font('Helvetica')
      .text(invoice.buyerDetails.name, 310, topY + 16)
      .text(invoice.buyerDetails.address, 310, topY + 30, { width: 240 })
      .text(`Phone: ${invoice.buyerDetails.phone}`, 310, topY + 66)
      .text(`Email: ${invoice.buyerDetails.email}`, 310, topY + 79)
      .text(
        `Invoice Date: ${new Date(invoice.invoiceDate).toLocaleDateString('en-IN')}`,
        310,
        topY + 94
      );

    // Table Header
    let y = 240;
    doc.rect(45, y, 505, 24).fill('#FFF7ED');
    doc.fillColor('#9A3412').fontSize(9).font('Helvetica-Bold');
    doc.text('#', 52, y + 7);
    doc.text('Product & Description', 72, y + 7, { width: 190 });
    doc.text('HSN', 265, y + 7, { width: 55 });
    doc.text('Qty', 325, y + 7, { width: 35, align: 'right' });
    doc.text('Unit Price', 365, y + 7, { width: 60, align: 'right' });
    doc.text('GST', 430, y + 7, { width: 50, align: 'right' });
    doc.text('Total', 485, y + 7, { width: 60, align: 'right' });

    y += 28;
    doc.fillColor('#111827').font('Helvetica').fontSize(8.5);

    invoice.items.forEach((item, idx) => {
      if (y > 680) {
        doc.addPage();
        y = 50;
      }
      doc.text(String(idx + 1), 52, y);
      doc.font('Helvetica-Bold').text(item.name, 72, y, { width: 190 });
      doc
        .font('Helvetica')
        .fillColor('#6B7280')
        .fontSize(7.5)
        .text(item.description || '', 72, y + 12, { width: 190 });
      doc.fillColor('#111827').fontSize(8.5);
      doc.text(item.hsnCode || '56012190', 265, y, { width: 55 });
      doc.text(String(item.quantity), 325, y, { width: 35, align: 'right' });
      doc.text(`Rs.${Number(item.unitPrice).toFixed(2)}`, 365, y, { width: 60, align: 'right' });
      doc.text(`Rs.${Number(item.gstAmount).toFixed(2)}`, 430, y, { width: 50, align: 'right' });
      doc.text(`Rs.${Number(item.lineTotal).toFixed(2)}`, 485, y, { width: 60, align: 'right' });

      y += 32;
      doc.moveTo(45, y - 4).lineTo(550, y - 4).strokeColor('#F3F4F6').stroke();
    });

    // Totals box
    y += 14;
    const summaryX = 340;
    const valX = 460;
    const drawSummaryRow = (label, value, bold = false) => {
      doc
        .font(bold ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(bold ? 10.5 : 9)
        .fillColor(bold ? '#EA580C' : '#374151');
      doc.text(label, summaryX, y, { width: 120 });
      doc.text(value, valX, y, { width: 85, align: 'right' });
      y += bold ? 20 : 16;
    };

    drawSummaryRow('Taxable Amount:', `Rs.${Number(invoice.totals.taxableAmount).toFixed(2)}`);
    drawSummaryRow('CGST (2.5%):', `Rs.${Number(invoice.totals.cgst).toFixed(2)}`);
    drawSummaryRow('SGST (2.5%):', `Rs.${Number(invoice.totals.sgst).toFixed(2)}`);
    if (invoice.totals.discount > 0) {
      drawSummaryRow('Total Savings / Discount:', `-Rs.${Number(invoice.totals.discount).toFixed(2)}`);
    }
    drawSummaryRow(
      'Delivery Charges:',
      invoice.totals.deliveryCharges === 0
        ? 'FREE'
        : `Rs.${Number(invoice.totals.deliveryCharges).toFixed(2)}`
    );
    doc.moveTo(summaryX, y - 2).lineTo(545, y - 2).strokeColor('#E5E7EB').stroke();
    y += 6;
    drawSummaryRow('Grand Total:', `Rs.${Number(invoice.totals.grandTotal).toFixed(2)}`, true);

    // Payment Status & Footer
    y += 10;
    doc.fillColor('#374151').font('Helvetica').fontSize(9);
    doc.text(`Payment Method: ${invoice.paymentMethod}`, 45, y);
    doc.text(`Payment Status: ${String(invoice.paymentStatus).toUpperCase()}`, 45, y + 14);

    doc
      .fontSize(8)
      .fillColor('#9CA3AF')
      .text(
        'This is a computer-generated GST invoice and does not require a physical signature. Thank you for shopping at Cotton Wicks Store!',
        45,
        760,
        { align: 'center', width: 505 }
      );

    doc.end();
  });
}
