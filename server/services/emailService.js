import nodemailer from 'nodemailer';

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export class EmailService {
  static isConfigured() {
    return Boolean(
      process.env.SMTP_HOST &&
        process.env.SMTP_USER &&
        process.env.SMTP_PASS &&
        process.env.SMTP_PASS !== 'your_smtp_password_here'
    );
  }

  static createTransporter() {
    if (!this.isConfigured()) {
      return null;
    }

    const port = Number(process.env.SMTP_PORT || 587);
    const secure =
      process.env.SMTP_SECURE !== undefined
        ? process.env.SMTP_SECURE === 'true'
        : port === 465;

    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }

  /**
   * Sends a password reset email via configured SMTP provider, or falls back
   * cleanly to development console output when SMTP is unconfigured.
   */
  static async sendPasswordResetEmail({ toEmail, fullName, resetUrl }) {
    const fromAddress =
      process.env.EMAIL_FROM || process.env.SMTP_USER || 'CareerPilot <no-reply@careerpilot.local>';
    const safeName = escapeHtml(fullName || 'Candidate');
    const safeUrl = escapeHtml(resetUrl);

    const subject = 'Reset your CareerPilot password (expires in 15 minutes)';
    const text = [
      `Hello ${fullName || 'there'},`,
      '',
      'We received a request to reset your CareerPilot account password.',
      `Use the link below within 15 minutes to set a new password:`,
      resetUrl,
      '',
      'If you did not request this, you can safely ignore this email.'
    ].join('\n');

    const html = `
      <div style="font-family: Inter, system-ui, -apple-system, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0f172a; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="margin: 0 0 12px; color: #4F46E5;">CareerPilot Password Reset</h2>
        <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px;">
          Hello ${safeName},
        </p>
        <p style="font-size: 14px; line-height: 1.6; margin: 0 0 20px;">
          We received a request to reset your password. Click the button below to choose a new password. This link expires in <strong>15 minutes</strong>.
        </p>
        <p style="margin: 0 0 24px;">
          <a href="${safeUrl}" style="display: inline-block; padding: 12px 20px; background: #4F46E5; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; border-radius: 8px;">
            Reset Password
          </a>
        </p>
        <p style="font-size: 12px; color: #64748b; line-height: 1.5; margin: 0;">
          If the button does not work, copy and paste this URL into your browser:<br />
          <span style="word-break: break-all;">${safeUrl}</span>
        </p>
      </div>
    `;

    const transporter = this.createTransporter();
    if (!transporter || process.env.NODE_ENV === 'test') {
      console.log('----------------------------------------------------');
      console.log(`[PASSWORD RESET DEV LINK for ${toEmail}]:`);
      console.log(resetUrl);
      console.log('Token expires in 15 minutes.');
      console.log('----------------------------------------------------');
      return { delivered: false, fallback: 'console' };
    }

    const info = await transporter.sendMail({
      from: fromAddress,
      to: toEmail,
      subject,
      text,
      html
    });

    return { delivered: true, messageId: info.messageId };
  }
}
