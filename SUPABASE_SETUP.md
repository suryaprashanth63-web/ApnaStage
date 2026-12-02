# ApnaStage — Free Supabase Setup Guide

Everything runs on Supabase's **Free Tier** (no credit card required).

## If You Already Ran `schema.sql` Earlier
1. Open your Supabase Dashboard → **SQL Editor** → **New query**.
2. Paste everything from `supabase/schema_v2.sql` and click **Run**.
   - This safely upgrades your existing database with Open Jams, Raw Drops, Mentor Co-Signs, Crews, Local Jam Venues, and Stage/Studio Chances!

## If Starting Fresh
1. Run `supabase/schema.sql` first in **SQL Editor**, then run `supabase/schema_v2.sql`.
2. Go to **Authentication** → **Sign In / Providers** → **Email** → turn **Confirm email** **OFF** → **Save**.
3. Copy **Project URL** & **Publishable / anon key** into `e:\App\.env`:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```
4. Start Expo:
   ```bash
   npx expo start -c
   ```
