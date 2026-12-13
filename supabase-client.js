import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { supabasePublishableKey, supabaseUrl } from './supabase-config.js';

export const supabaseReady = Boolean(supabaseUrl && supabasePublishableKey);
export const supabase = supabaseReady
    ? createClient(supabaseUrl, supabasePublishableKey)
    : null;
