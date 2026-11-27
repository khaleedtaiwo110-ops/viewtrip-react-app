
import nodemailer from "nodemailer";

const createTransporter = () => {
  const emailUser = process.env.EMAIL_USER;
  const emailPassword = process.env.EMAIL_PASS;

  if (!emailUser || !emailPassword) {
    throw new Error("EMAIL_USER or EMAIL_PASS is missing.");
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: emailUser,
      pass: emailPassword
    }
  });
};

export const verifyMailer = async () => {
  try {
    await createTransporter().verify();
    console.log("Gmail SMTP connection successful.");
    return true;
  } catch (error) {
    console.error("Gmail SMTP connection failed:", error.message);
    return false;
  }
};

export const sendBookingEmails = async (booking) => {
  const emailUser = process.env.EMAIL_USER;
  const emailReceiver = process.env.EMAIL_RECEIVER;

  if (!emailReceiver) {
    throw new Error("EMAIL_RECEIVER is missing.");
  }

  const transporter = createTransporter();

  const safe = (value = "") =>
    String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);

  const name = safe(booking.name);
  const email = safe(booking.email);
  const type = safe(booking.type);
  const item = safe(booking.itemName);
  const phone = safe(booking.phone || "Not provided");
  const price = safe(booking.totalPrice || "To be confirmed");

  const details = `
    <p><strong>Booking type:</strong> ${type}</p>
    <p><strong>Selected service:</strong> ${item}</p>
    <p><strong>Customer:</strong> ${name}</p>
    <p><strong>Email:</strong> ${email}</p>
    <p><strong>Phone:</strong> ${phone}</p>
    <p><strong>Estimated price:</strong> ${price}</p>
  `;

  await transporter.sendMail({
    from: `"ViewTrip Travels" <${emailUser}>`,
    to: emailReceiver,
    replyTo: booking.email,
    subject: `New ${type} booking request - ${name}`,
    html: `<h2>New Booking Request</h2>${details}`
  });

  await transporter.sendMail({
    from: `"ViewTrip Travels" <${emailUser}>`,
    to: booking.email,
    subject: "We received your booking request - ViewTrip Travels",
    html: `
      <h2>Hello ${name},</h2>
      <p>Thank you for choosing ViewTrip Travels.</p>
      <p>We have received your booking request:</p>
      ${details}
      <p>Our team will contact you shortly about availability,
      final pricing and next steps.</p>
      <p>This confirms receipt of your request, not a confirmed reservation.</p>
      <p>Warm regards,<br/>ViewTrip Travels Team</p>
    `
  });

  return true;
};


export const sendBookingStatusEmail = async (booking, previousStatus) => {
  const emailUser = process.env.EMAIL_USER;

  if (!booking.email) {
    throw new Error("Customer email is missing.");
  }

  const transporter = createTransporter();

  const safe = (value = "") =>
    String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);

  const name = safe(booking.name);
  const reference = safe(booking.bookingReference);
  const item = safe(booking.itemName);
  const status = safe(booking.status);
  const oldStatus = safe(previousStatus);

  const statusMessages = {
    Pending: "Your booking request is awaiting review.",
    Processing: "Our team is currently processing your booking request.",
    Confirmed: "Your booking request has been marked as confirmed by our team.",
    Cancelled: "Your booking request has been marked as cancelled."
  };

  await transporter.sendMail({
    from: `"ViewTrip Travels" <${emailUser}>`,
    to: booking.email,
    subject: `Booking Update: ${booking.status} - ${booking.bookingReference}`,
    html: `
      <div style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
        <h2>Hello ${name},</h2>

        <p>There has been an update to your booking request with ViewTrip Travels.</p>

        <div style="background: #f5f7fa; padding: 20px; border-radius: 8px;">
          <p><strong>Booking reference:</strong> ${reference}</p>
          <p><strong>Service:</strong> ${item}</p>
          <p><strong>Previous status:</strong> ${oldStatus}</p>
          <p><strong>New status:</strong> ${status}</p>
        </div>

        <p>${statusMessages[booking.status] || "Your booking status has been updated."}</p>

        <p>If you have questions, please contact our team.</p>

        <p>Warm regards,<br/>ViewTrip Travels Team</p>
      </div>
    `
  });

  return true;
};

