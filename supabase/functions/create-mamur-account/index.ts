import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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

    const { contactName, contactPhone, unitId, ownerUserId } = await req.json();

    if (!contactName || !contactPhone || !unitId) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: contactName, contactPhone, unitId' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate phone number - must have at least 6 digits
    const phoneDigits = contactPhone.replace(/\D/g, '');
    if (phoneDigits.length < 6) {
      return new Response(
        JSON.stringify({ error: 'Phone number must have at least 6 digits' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate email from phone number
    const sanitizedPhone = phoneDigits;
    const email = `mamur_${sanitizedPhone}@tabligh.local`;
    
    // Password is last 6 digits of phone
    const password = phoneDigits.slice(-6);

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
          full_name: contactName, 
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

    return new Response(
      JSON.stringify({ 
        success: true, 
        userId,
        email,
        message: existingUser ? 'Contact linked to existing user' : 'New mamur account created'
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
