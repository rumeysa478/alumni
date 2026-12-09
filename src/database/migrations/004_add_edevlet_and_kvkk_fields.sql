-- Migration 004: e-Devlet Doğrulama, KVKK Uyumu ve Zenginleştirilmiş Kayıt Alanları
-- E-Devlet Belge Doğrulama (STUDENT_CERTIFICATE, GRADUATION_CERTIFICATE), Barkod ve KVKK

DO $$
BEGIN
    -- 1. users tablosuna yeni sütunların eklenmesi
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'full_name') THEN
        ALTER TABLE users ADD COLUMN full_name VARCHAR(200);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'student_number') THEN
        ALTER TABLE users ADD COLUMN student_number VARCHAR(50);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'verification_status') THEN
        ALTER TABLE users ADD COLUMN verification_status VARCHAR(50) DEFAULT 'PENDING_VERIFICATION';
        ALTER TABLE users ADD CONSTRAINT chk_users_verification_status 
            CHECK (verification_status IN ('PENDING_VERIFICATION', 'VERIFIED', 'REJECTED'));
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'document_type') THEN
        ALTER TABLE users ADD COLUMN document_type VARCHAR(50);
        ALTER TABLE users ADD CONSTRAINT chk_users_document_type 
            CHECK (document_type IS NULL OR document_type IN ('STUDENT_CERTIFICATE', 'GRADUATION_CERTIFICATE'));
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'edevlet_barcode') THEN
        ALTER TABLE users ADD COLUMN edevlet_barcode VARCHAR(100) UNIQUE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'verified_at') THEN
        ALTER TABLE users ADD COLUMN verified_at TIMESTAMP WITH TIME ZONE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'verified_by_admin_id') THEN
        ALTER TABLE users ADD COLUMN verified_by_admin_id INT REFERENCES users(id) ON DELETE SET NULL;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'kvkk_accepted') THEN
        ALTER TABLE users ADD COLUMN kvkk_accepted BOOLEAN NOT NULL DEFAULT FALSE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'kvkk_accepted_at') THEN
        ALTER TABLE users ADD COLUMN kvkk_accepted_at TIMESTAMP WITH TIME ZONE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'linkedin_url') THEN
        ALTER TABLE users ADD COLUMN linkedin_url VARCHAR(255);
    END IF;

    -- 2. alumni_profiles tablosuna current_position sütunu eklenmesi
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'alumni_profiles' AND column_name = 'current_position') THEN
        ALTER TABLE alumni_profiles ADD COLUMN current_position VARCHAR(150);
    END IF;

    -- 3. İndekslerin oluşturulması
    CREATE INDEX IF NOT EXISTS idx_users_edevlet_barcode ON users(edevlet_barcode);
    CREATE INDEX IF NOT EXISTS idx_users_verification_status ON users(verification_status);
END $$;
