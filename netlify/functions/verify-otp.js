import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({
        error: 'Method not allowed'
      })
    };
  }

  try {
    const { email, otp } = JSON.parse(event.body || '{}');

    if (!email || !email.trim() || !otp || !otp.trim()) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: 'Email and OTP are required'
        })
      };
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otp.trim();

    // Find the OTP record
    const { data, error: dbError } = await supabase
      .from('email_otp_verifications')
      .select('*')
      .eq('email', cleanEmail)
      .eq('otp', cleanOtp)
      .eq('verified', false)
      .maybeSingle();

    if (dbError) {
      console.error('Supabase lookup error:', dbError);

      return {
        statusCode: 500,
        body: JSON.stringify({
          error: 'Database error while verifying OTP'
        })
      };
    }

    // OTP doesn't exist or is incorrect
    if (!data) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: 'Invalid OTP'
        })
      };
    }

    // Check whether OTP has expired
    if (new Date(data.expires_at) < new Date()) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: 'OTP has expired'
        })
      };
    }

    // Mark email as verified
    const { error: updateError } = await supabase
      .from('email_otp_verifications')
      .update({
        verified: true
      })
      .eq('id', data.id);

    if (updateError) {
      console.error('Supabase update error:', updateError);

      return {
        statusCode: 500,
        body: JSON.stringify({
          error: 'Failed to verify email'
        })
      };
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'Email verified successfully'
      })
    };

  } catch (error) {
    console.error('Verification error:', error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        error: 'Something went wrong while verifying OTP'
      })
    };
  }
};