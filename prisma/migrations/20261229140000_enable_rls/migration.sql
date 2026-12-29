-- Hosts such as Supabase can expose the public schema through a web API.
-- With row level security on and no policies, that API can read and write nothing.
-- The shop connects as the owner of these tables, which row level security does not restrict.
-- Every later migration that creates a table must enable it there too.
DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = current_schema() LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;
