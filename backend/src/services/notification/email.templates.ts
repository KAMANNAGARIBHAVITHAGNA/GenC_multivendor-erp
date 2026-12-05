export const getRegistrationPaymentApprovedTemplate = (payload: {
  storeName: string;
  storeId: string;
  registrationPaymentStatus: string;
  registrationPaymentDate: string;
  isSyncEnabled: boolean;
}) => {
  const subject = `Store Registration Payment Approved - ${payload.storeName}`;
  const html = `
    <h2>Store Registration Payment Approved</h2>
    <p><strong>Store:</strong> ${payload.storeName}</p>
    <p><strong>Store ID:</strong> ${payload.storeId}</p>
    <p><strong>Payment Status:</strong> ${payload.registrationPaymentStatus}</p>
    <p><strong>Sync Status:</strong> ${payload.isSyncEnabled ? 'ENABLED' : 'DISABLED'}</p>
    <p><strong>Payment Date:</strong> ${payload.registrationPaymentDate}</p>
    <p>Customer Data synchronization is now enabled for this store.</p>
    <br/>
    <p><small>Timestamp: ${new Date().toISOString()}</small></p>
  `;
  const text = `
Store Registration Payment Approved

Store: ${payload.storeName}
Store ID: ${payload.storeId}
Payment Status: ${payload.registrationPaymentStatus}
Sync Status: ${payload.isSyncEnabled ? 'ENABLED' : 'DISABLED'}
Payment Date: ${payload.registrationPaymentDate}

Customer Data synchronization is now enabled for this store.
Timestamp: ${new Date().toISOString()}
  `;

  return { subject, html, text };
};

export const getCustomerDataSyncCompletedTemplate = (payload: {
  storeName: string;
  storeId: string;
  totalRecords: number;
  createdCount: number;
  updatedCount: number;
  failedCount: number;
  startedAt: string;
  completedAt: string;
}) => {
  const subject = `Customer Data Synchronization Completed - ${payload.storeName}`;
  const html = `
    <h2>Customer Data Synchronization Completed</h2>
    <p><strong>Store:</strong> ${payload.storeName}</p>
    <p><strong>Store ID:</strong> ${payload.storeId}</p>
    <p><strong>Status:</strong> SYNCED</p>
    <p><strong>Total Records:</strong> ${payload.totalRecords}</p>
    <p><strong>Created:</strong> ${payload.createdCount}</p>
    <p><strong>Updated:</strong> ${payload.updatedCount}</p>
    <p><strong>Failed:</strong> ${payload.failedCount}</p>
    <p><strong>Sync Started At:</strong> ${payload.startedAt}</p>
    <p><strong>Sync Completed At:</strong> ${payload.completedAt}</p>
    <br/>
    <p><small>Timestamp: ${new Date().toISOString()}</small></p>
  `;
  const text = `
Customer Data Synchronization Completed

Store: ${payload.storeName}
Store ID: ${payload.storeId}
Status: SYNCED
Total Records: ${payload.totalRecords}
Created: ${payload.createdCount}
Updated: ${payload.updatedCount}
Failed: ${payload.failedCount}
Sync Started At: ${payload.startedAt}
Sync Completed At: ${payload.completedAt}

Timestamp: ${new Date().toISOString()}
  `;

  return { subject, html, text };
};

export const getCustomerDataSyncFailedTemplate = (payload: {
  storeName: string;
  storeId: string;
  totalRecords: number;
  failedCount: number;
  startedAt: string;
  failedAt: string;
  failureReason: string;
}) => {
  const subject = `Customer Data Synchronization Failed - ${payload.storeName}`;
  const html = `
    <h2>Customer Data Synchronization Failed</h2>
    <p><strong>Store:</strong> ${payload.storeName}</p>
    <p><strong>Store ID:</strong> ${payload.storeId}</p>
    <p><strong>Status:</strong> FAILED</p>
    <p><strong>Total Records:</strong> ${payload.totalRecords}</p>
    <p><strong>Failed Count:</strong> ${payload.failedCount}</p>
    <p><strong>Error/Failure Remarks:</strong> ${payload.failureReason}</p>
    <p><strong>Sync Started At:</strong> ${payload.startedAt}</p>
    <p><strong>Sync Failed At:</strong> ${payload.failedAt}</p>
    <br/>
    <p><small>Timestamp: ${new Date().toISOString()}</small></p>
  `;
  const text = `
Customer Data Synchronization Failed

Store: ${payload.storeName}
Store ID: ${payload.storeId}
Status: FAILED
Total Records: ${payload.totalRecords}
Failed Count: ${payload.failedCount}
Error/Failure Remarks: ${payload.failureReason}
Sync Started At: ${payload.startedAt}
Sync Failed At: ${payload.failedAt}

Timestamp: ${new Date().toISOString()}
  `;

  return { subject, html, text };
};

export const getSupportTicketCreatedTemplate = (payload: {
  ticketId: string;
  ticketNumber: string;
  subject: string;
  priority: string;
  creatorName: string;
  creatorEmail: string;
  storeName?: string;
  createdAt: string;
}) => {
  const subject = `[${payload.ticketNumber}] New Support Ticket: ${payload.subject}`;
  const html = `
    <h2>New Support Ticket Created</h2>
    <p><strong>Ticket Number:</strong> ${payload.ticketNumber}</p>
    <p><strong>Subject:</strong> ${payload.subject}</p>
    <p><strong>Priority:</strong> ${payload.priority}</p>
    <p><strong>Created By:</strong> ${payload.creatorName} (${payload.creatorEmail})</p>
    ${payload.storeName ? `<p><strong>Store:</strong> ${payload.storeName}</p>` : ''}
    <p><strong>Created At:</strong> ${payload.createdAt}</p>
    <br/>
    <p><small>Timestamp: ${new Date().toISOString()}</small></p>
  `;
  const text = `
New Support Ticket Created

Ticket Number: ${payload.ticketNumber}
Subject: ${payload.subject}
Priority: ${payload.priority}
Created By: ${payload.creatorName} (${payload.creatorEmail})
${payload.storeName ? `Store: ${payload.storeName}` : ''}
Created At: ${payload.createdAt}

Timestamp: ${new Date().toISOString()}
  `;

  return { subject, html, text };
};

export const getSupportTicketRepliedTemplate = (payload: {
  ticketId: string;
  ticketNumber: string;
  subject: string;
  senderName: string;
  senderEmail: string;
  message: string;
  createdAt: string;
}) => {
  const subject = `[${payload.ticketNumber}] New Reply: ${payload.subject}`;
  const html = `
    <h2>New Reply on Support Ticket</h2>
    <p><strong>Ticket Number:</strong> ${payload.ticketNumber}</p>
    <p><strong>Subject:</strong> ${payload.subject}</p>
    <p><strong>Sender:</strong> ${payload.senderName} (${payload.senderEmail})</p>
    <p><strong>Message:</strong></p>
    <blockquote>${payload.message.replace(/\n/g, '<br/>')}</blockquote>
    <p><strong>Created At:</strong> ${payload.createdAt}</p>
    <br/>
    <p><small>Timestamp: ${new Date().toISOString()}</small></p>
  `;
  const text = `
New Reply on Support Ticket

Ticket Number: ${payload.ticketNumber}
Subject: ${payload.subject}
Sender: ${payload.senderName} (${payload.senderEmail})
Message:
${payload.message}

Created At: ${payload.createdAt}

Timestamp: ${new Date().toISOString()}
  `;

  return { subject, html, text };
};
