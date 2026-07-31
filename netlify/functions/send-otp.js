import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export const handler = async (event) => {
  // Allow only POST requests
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({
        error: 'Method not allowed'
      })
    };
  }

  try {
    const { email } = JSON.parse(event.body || '{}');

    // Check email
    if (!email || !email.trim()) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: 'Email address is required'
        })
      };
    }

    // Generate a secure 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Send OTP email
    const { data, error } = await resend.emails.send({
      from: 'COVID-19 Impact Survey <onboarding@resend.dev>',
      to: [email.trim()],
      subject: 'Your COVID-19 Survey Verification Code',
      html: `
        <div style="font-family: Arial, sans-serif;">
          <h2>COVID-19 Impact Survey</h2>

          <p>Your email verification code is:</p>

          <h1 style="letter-spacing: 5px;">${otp}</h1>

          <p>This code is valid for 5 minutes.</p>

          <p>If you did not request this code, you can ignore this email.</p>
        </div>
      `
    });

    if (error) {
      console.error('Resend error:', error);

      return {
        statusCode: 500,
        body: JSON.stringify({
          error: 'Failed to send OTP email'
        })
      };
    }

    console.log('OTP email sent:', data);

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'OTP sent successfully'
      })
    };

  } catch (error) {
    console.error('Server error:', error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        error: 'Something went wrong'
      })
    };
  }
};