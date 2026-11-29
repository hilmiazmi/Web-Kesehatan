-- `admissions` dibuat di 0004, setelah 0001 memasang trigger set_updated_at
-- untuk tabel lain. Tanpa trigger ini, perubahan status oleh petugas tidak
-- menggeser updated_at, padahal tabel inbox lainnya melakukannya.
DROP TRIGGER IF EXISTS admissions_set_updated_at ON "admissions";--> statement-breakpoint
CREATE TRIGGER admissions_set_updated_at BEFORE UPDATE ON "admissions" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
