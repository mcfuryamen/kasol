// Vercel Function: POST /api/actions — handler yang sama dengan host
// lokal (server.mjs), otorisasi peran dari sesi server, proxy Supabase
// allowlist ketat dengan anon key publik dari env.
import { tanganiApi } from "../server.mjs";

export default tanganiApi;
