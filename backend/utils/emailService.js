const path = require('path');
const fs = require('fs');

const loadStaticDataUri = (relativePath) => {
  const fullPath = path.join(__dirname, relativePath);
  if (!fs.existsSync(fullPath)) return null;
  return `data:image/png;base64,${fs.readFileSync(fullPath).toString('base64')}`;
};

const CACHED_LOGO_URI = loadStaticDataUri('../assets/fitz1.png');
const CACHED_SIGN_URI = loadStaticDataUri('../assets/sign.png');

/**
 * Sends an email using Brevo's HTTP API (bypasses all SMTP ESOCKET/ETIMEDOUT issues).
 *
 * @param {string} subject - Email subject line
 * @param {string} htmlContent - Rich HTML body content
 * @param {string} toEmail - Recipient email address
 * @param {string} toName - Recipient name
 * @param {string} logPrefix - Log prefix for debugging
 * @param {Array} attachments - Optional mail attachments array (Nodemailer style)
 * @returns {Promise<boolean>} - Whether email sent successfully
 */
const sendEmail = async (
  subject,
  htmlContent,
  toEmail = 'kavinath50@gmail.com',
  toName = 'Admin',
  logPrefix = 'EMAIL',
  attachments = []
) => {
  const apiKey = process.env.BREVO_API_KEY;

  if (!apiKey) {
    console.warn(`⚠️ [${logPrefix}] BREVO_API_KEY not found in environment. Skipping email.`);
    return false;
  }

  try {
    // Build final attachments array for Brevo API
    const brevoAttachments = [];

    // 1. Process dynamic attachments (like Invoice PDF buffer)
    for (const att of attachments) {
      if (att.content && Buffer.isBuffer(att.content)) {
        brevoAttachments.push({
          name: att.filename,
          content: att.content.toString('base64')
        });
      }
    }

    // 2. Embed cached static logo & signature data URIs
    if (CACHED_LOGO_URI) {
      htmlContent = htmlContent.replace('cid:fitz1logo', CACHED_LOGO_URI);
    }
    if (CACHED_SIGN_URI) {
      htmlContent = htmlContent.replace('cid:fitz1sign', CACHED_SIGN_URI);
    }

    const payload = {
      sender: { name: 'Fitz1', email: process.env.SMTP_USER || 'kavinath50@gmail.com' },
      to: [{ email: toEmail, name: toName }],
      replyTo: { email: 'fitz1business@gmail.com', name: 'Fitz1 Support' },
      subject: subject,
      htmlContent: htmlContent
    };

    if (brevoAttachments.length > 0) {
      // Only include actual file attachments (like PDFs) in the attachment array
      // Since we embedded the logo/sign as base64 in HTML, we only need the PDF here.
      payload.attachment = brevoAttachments.filter(a => a.name.endsWith('.pdf'));
    }

    console.log(`🔄 [${logPrefix}] Sending email to ${toEmail} via Brevo HTTP API...`);
    
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'api-key': apiKey,
        'content-type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorData}`);
    }

    const data = await response.json();
    console.log(`✅ [${logPrefix}] Email delivered! MessageId: ${data.messageId}`);
    return true;

  } catch (error) {
    console.error(`❌ [${logPrefix}] HTTP API Error sending to ${toEmail}:`);
    console.error(`   Message: ${error.message}`);
    return false;
  }
};

module.exports = { sendEmail };
