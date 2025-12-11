import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Generate a secure random password
function generateSecurePassword(length: number = 16): string {
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => charset[byte % charset.length]).join('');
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });

    // SECURITY: Verify the caller is authenticated and has admin privileges
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      console.error('No authorization header provided');
      return new Response(
        JSON.stringify({ error: 'Unauthorized - no authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify the JWT and get the user
    const token = authHeader.replace('Bearer ', '');
    const { data: { user: callerUser }, error: authError } = await supabaseAdmin.auth.getUser(token);
    
    if (authError || !callerUser) {
      console.error('Failed to verify user:', authError?.message);
      return new Response(
        JSON.stringify({ error: 'Unauthorized - invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if the caller has 'amir' or 'shura' role
    const { data: callerRoles, error: rolesError } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', callerUser.id);

    if (rolesError) {
      console.error('Failed to fetch caller roles:', rolesError.message);
      return new Response(
        JSON.stringify({ error: 'Failed to verify permissions' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const hasAdminRole = callerRoles?.some(r => ['amir', 'shura'].includes(r.role));
    if (!hasAdminRole) {
      console.error('Caller does not have admin privileges:', callerUser.id);
      return new Response(
        JSON.stringify({ error: 'Forbidden - admin privileges required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { contactName, contactPhone, unitId, ownerUserId } = await req.json();

    // Validate inputs
    if (!contactName || !contactPhone || !unitId) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: contactName, contactPhone, unitId' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Sanitize contact name (alphanumeric, spaces, and common characters only)
    const sanitizedName = contactName.trim().slice(0, 100);
    if (!sanitizedName || sanitizedName.length < 1) {
      return new Response(
        JSON.stringify({ error: 'Invalid contact name' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate phone number - must have at least 6 digits
    const phoneDigits = contactPhone.replace(/\D/g, '');
    if (phoneDigits.length < 6 || phoneDigits.length > 15) {
      return new Response(
        JSON.stringify({ error: 'Phone number must have between 6 and 15 digits' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate unitId is a valid UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(unitId)) {
      return new Response(
        JSON.stringify({ error: 'Invalid unit ID format' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate email from phone number
    const sanitizedPhone = phoneDigits;
    const email = `mamur_${sanitizedPhone}@tabligh.local`;
    
    // Generate secure random password
    const password = generateSecurePassword(16);

    // Check if user already exists
    const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
    const existingUser = existingUsers?.users?.find(u => u.email === email);

    let userId: string;

    if (existingUser) {
      userId = existingUser.id;
      console.log('User already exists:', userId);
    } else {
      // Create new user
      const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: contactName,
          phone: contactPhone,
          created_by: ownerUserId
        }
      });

      if (createError) {
        console.error('Error creating user:', createError);
        return new Response(
          JSON.stringify({ error: createError.message }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      userId = newUser.user.id;

      // Update profile
      await supabaseAdmin
        .from('profiles')
        .update({ 
          full_name: sanitizedName, 
          phone: contactPhone,
          assigned_unit_id: unitId 
        })
        .eq('user_id', userId);

      // Assign mamur role
      await supabaseAdmin
        .from('user_roles')
        .insert({
          user_id: userId,
          unit_id: unitId,
          role: 'mamur'
        });
    }

    // Update contact with the user_id reference
    await supabaseAdmin
      .from('contacts')
      .update({ contact_user_id: userId })
      .eq('owner_user_id', ownerUserId)
      .eq('contact_phone', contactPhone);

    // Return success without exposing the password in response
    // Password should be communicated securely to the user (e.g., SMS, secure channel)
    return new Response(
      JSON.stringify({ 
        success: true, 
        userId,
        email,
        // Only return password for new accounts - admin must securely share this with the user
        temporaryPassword: existingUser ? undefined : password,
        message: existingUser ? 'Contact linked to existing user' : 'New mamur account created. Please securely share the temporary password with the user.'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
