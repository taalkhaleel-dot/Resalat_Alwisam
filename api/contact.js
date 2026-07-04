// api/contact.js
// Vercel Serverless Function — يستقبل رسائل نموذج التواصل، يتحقق منها في الباك اند،
// ثم يرسلها عبر Gmail SMTP باستخدام Nodemailer.
//
// المتغيرات البيئية المطلوبة (تُضاف من لوحة تحكم Vercel > Settings > Environment Variables):
//   GMAIL_USER          -> إيميل Gmail المُرسِل (مثال: info@yourdomain.com او xxx@gmail.com)
//   GMAIL_APP_PASSWORD   -> App Password المكوّن من 16 حرف (وليس كلمة مرور الحساب)
//   CONTACT_RECEIVER     -> الإيميل الذي تصل إليه رسائل الفورم

const nodemailer = require('nodemailer');

// نفس قواعد التحقق المستخدمة في الفرونت اند، معاد تطبيقها هنا للأمان
const NAME_REGEX = /^[ء-ي٠-٩a-zA-Z\s]{2,60}$/;
const PHONE_REGEX = /^(05\d{8}|(?:\+?966)5\d{8})$/;
const MAX_MESSAGE_LENGTH = 1000;

function sanitize(str) {
  // إزالة أي وسوم HTML بسيطة لمنع حقن محتوى داخل الإيميل
  return String(str).replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// بعض أدوات إدارة متغيرات البيئة تُضيف BOM (U+FEFF) بداية القيمة بالخطأ
const BOM = String.fromCharCode(0xFEFF);
function cleanEnvVar(v) {
  v = v || '';
  if (v.charAt(0) === BOM) v = v.slice(1);
  return v.trim();
}

const GMAIL_USER = cleanEnvVar(process.env.GMAIL_USER);
const GMAIL_APP_PASSWORD = cleanEnvVar(process.env.GMAIL_APP_PASSWORD);
const CONTACT_RECEIVER = cleanEnvVar(process.env.CONTACT_RECEIVER);

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { name, phone, message } = req.body || {};

    // ===== التحقق في الباك اند =====
    if (!name || typeof name !== 'string' || !NAME_REGEX.test(name.trim())) {
      return res.status(400).json({ error: 'الاسم غير صالح. يجب أن يحتوي على أحرف فقط بدون أرقام أو رموز.' });
    }

    if (!phone || typeof phone !== 'string' || !PHONE_REGEX.test(phone.trim())) {
      return res.status(400).json({ error: 'رقم الجوال غير صالح. الرجاء إدخال رقم سعودي صحيح.' });
    }

    if (message && (typeof message !== 'string' || message.length > MAX_MESSAGE_LENGTH)) {
      return res.status(400).json({ error: 'الرسالة غير صالحة أو طويلة جدًا.' });
    }

    const cleanName = sanitize(name.trim());
    const cleanPhone = sanitize(phone.trim());
    const cleanMessage = message ? sanitize(message.trim()) : 'لا توجد رسالة إضافية';

    // ===== إرسال الإيميل عبر Gmail SMTP =====
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: GMAIL_USER,
        pass: GMAIL_APP_PASSWORD
      }
    });

    await transporter.sendMail({
      from: `"موقع رسالة الوسام العقارية" <${GMAIL_USER}>`,
      to: CONTACT_RECEIVER,
      replyTo: GMAIL_USER,
      subject: `رسالة جديدة من الموقع - ${cleanName}`,
      html: `
        <div dir="rtl" style="font-family: Tajawal, Arial, sans-serif; font-size: 15px; color: #1a2e4a;">
          <h2 style="color:#1a2e4a;">رسالة جديدة من نموذج التواصل</h2>
          <p><strong>الاسم:</strong> ${cleanName}</p>
          <p><strong>رقم التواصل:</strong> ${cleanPhone}</p>
          <p><strong>الرسالة:</strong></p>
          <p style="white-space:pre-wrap;">${cleanMessage}</p>
        </div>
      `
    });

    return res.status(200).json({ success: true });

  } catch (err) {
    console.error('Contact form error:', err);
    return res.status(500).json({ error: 'حدث خطأ في الخادم، الرجاء المحاولة لاحقًا.' });
  }
};
