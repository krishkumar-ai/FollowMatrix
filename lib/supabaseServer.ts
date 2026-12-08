import { createClient } from "@supabase/supabase-js";

// Service-role client — only ever imported inside app/api/** route handlers,
// never shipped to the browser.
export const supabaseServer = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);
