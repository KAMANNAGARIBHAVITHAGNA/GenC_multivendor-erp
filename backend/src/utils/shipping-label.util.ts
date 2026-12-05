import PDFDocument from 'pdfkit';

export const generateShippingLabelPDF = async (order: any): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A6', margin: 20 });
      const buffers: Buffer[] = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => {
        const pdfData = Buffer.concat(buffers);
        resolve(pdfData);
      });

      // --- Header (Store Info) ---
      doc
        .fontSize(14)
        .font('Helvetica-Bold')
        .text(order.store.name || 'Store', { align: 'center' });
      doc
        .fontSize(10)
        .font('Helvetica')
        .text(`Email: ${order.store.email || 'N/A'}`, { align: 'center' });
      doc.moveDown();

      doc
        .moveTo(20, doc.y)
        .lineTo(doc.page.width - 20, doc.y)
        .stroke();
      doc.moveDown();

      // --- Order Info ---
      doc.fontSize(12).font('Helvetica-Bold').text('Shipping Label');
      doc.fontSize(10).font('Helvetica');
      doc.text(`Order Number: ${order.orderNumber}`);
      doc.text(`Date: ${new Date(order.createdAt).toLocaleDateString()}`);
      doc.text(`Status: ${order.orderStatus}`);
      doc.moveDown();

      // --- Customer Info ---
      doc.fontSize(12).font('Helvetica-Bold').text('Ship To:');
      doc.fontSize(10).font('Helvetica');
      doc.text(order.customer.name || 'N/A');
      doc.text(`Phone: ${order.customer.phone || 'N/A'}`);

      // Address (if available in Customer schema)
      if (order.customer.address) doc.text(order.customer.address);
      if (order.customer.city || order.customer.state || order.customer.pincode) {
        const cityStatePin = [order.customer.city, order.customer.state, order.customer.pincode]
          .filter(Boolean)
          .join(', ');
        if (cityStatePin) doc.text(cityStatePin);
      }
      doc.moveDown();

      doc
        .moveTo(20, doc.y)
        .lineTo(doc.page.width - 20, doc.y)
        .stroke();
      doc.moveDown();

      // --- Items ---
      doc.fontSize(12).font('Helvetica-Bold').text('Items:');
      doc.fontSize(10).font('Helvetica');

      order.orderItems.forEach((item: any, index: number) => {
        const itemName = item.product?.name || 'Unknown Product';
        const sku = item.product?.sku || 'N/A';
        doc.text(`${index + 1}. ${itemName} (SKU: ${sku}) x ${item.quantity}`);
      });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};
