import { Resend } from 'resend';
import { createClient } from '@supabase/supabase-js';

const resend = new Resend(process.env.RESEND_API_KEY);

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    const { email } = JSON.parse(event.body || '{}');

    if (!email || !email.trim()) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: 'Email address is required'
        })
      };
    }

    const cleanEmail = email.trim().toLowerCase();

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // OTP valid for 5 minutes
    const expiresAt = new Date(
      Date.now() + 5 * 60 * 1000
    ).toISOString();

    // Remove any previous OTP for this email
    await supabase
      .from('email_otp_verifications')
      .delete()
      .eq('email', cleanEmail);

    // Store new OTP
    const { error: dbError } = await supabase
      .from('email_otp_verifications')
      .insert({
        email: cleanEmail,
        otp: otp,
        expires_at: expiresAt,
        verified: false
      });

    if (dbError) {
      console.error('Supabase database error:', dbError);

      return {
        statusCode: 500,
        body: JSON.stringify({
          error: 'Failed to store OTP'
        })
      };
    }

    // Send OTP email
    const { data, error: emailError } = await resend.emails.send({
      from: 'COVID-19 Impact Survey <onboarding@resend.dev>',
      to: [cleanEmail],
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

    if (emailError) {
      console.error('Resend error:', emailError);

      return {
        statusCode: 500,
        body: JSON.stringify({
          error: 'Failed to send OTP email'
        })
      };
    }

    console.log('OTP sent successfully to:', cleanEmail);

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