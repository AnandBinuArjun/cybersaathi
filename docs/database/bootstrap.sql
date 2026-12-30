-- CyberSaathi first install only. Generated from Alembic through b194ac810612.
-- Requires an empty target schema name. Never modify the public schema.
BEGIN;
CREATE SCHEMA cybersaathi;
REVOKE ALL ON SCHEMA cybersaathi FROM PUBLIC, anon, authenticated, service_role;
SET LOCAL search_path TO cybersaathi;


CREATE TABLE alembic_version (
    version_num VARCHAR(32) NOT NULL,
    CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num)
);

-- Running upgrade  -> 4507bc4eb7a8

CREATE TABLE assessment_feedback (
    id VARCHAR(36) NOT NULL,
    assessment_id VARCHAR(64) NOT NULL,
    user_id VARCHAR(128),
    is_helpful BOOLEAN NOT NULL,
    comment TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (id)
);

CREATE INDEX ix_assessment_feedback_assessment_id ON assessment_feedback (assessment_id);

CREATE INDEX ix_assessment_feedback_user_id ON assessment_feedback (user_id);

CREATE TABLE assistant_conversations (
    id VARCHAR(36) NOT NULL,
    user_id VARCHAR(128),
    title VARCHAR(160) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (id)
);

CREATE INDEX ix_assistant_conversations_user_id ON assistant_conversations (user_id);

CREATE TABLE audit_logs (
    id VARCHAR(36) NOT NULL,
    actor_id VARCHAR(128) NOT NULL,
    action VARCHAR(64) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (id)
);

CREATE INDEX ix_audit_logs_actor_id ON audit_logs (actor_id);

CREATE TABLE consent_records (
    id VARCHAR(36) NOT NULL,
    user_id VARCHAR(128) NOT NULL,
    consent_type VARCHAR(64) NOT NULL,
    granted BOOLEAN NOT NULL,
    recorded_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (id)
);

CREATE INDEX ix_consent_records_user_id ON consent_records (user_id);

CREATE TABLE emergency_resources (
    id VARCHAR(36) NOT NULL,
    region VARCHAR(8) NOT NULL,
    name VARCHAR(160) NOT NULL,
    contact VARCHAR(120) NOT NULL,
    url VARCHAR(512) NOT NULL,
    PRIMARY KEY (id)
);

CREATE INDEX ix_emergency_resources_region ON emergency_resources (region);

CREATE TABLE knowledge_sources (
    id VARCHAR(36) NOT NULL,
    organisation VARCHAR(160) NOT NULL,
    official_url VARCHAR(512) NOT NULL,
    country VARCHAR(8) NOT NULL,
    PRIMARY KEY (id)
);

CREATE TABLE notifications (
    id VARCHAR(36) NOT NULL,
    user_id VARCHAR(128) NOT NULL,
    title VARCHAR(160) NOT NULL,
    read BOOLEAN NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (id)
);

CREATE INDEX ix_notifications_user_id ON notifications (user_id);

CREATE TABLE privacy_requests (
    id VARCHAR(36) NOT NULL,
    user_id VARCHAR(128) NOT NULL,
    request_type VARCHAR(24) NOT NULL,
    status VARCHAR(24) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (id)
);

CREATE INDEX ix_privacy_requests_user_id ON privacy_requests (user_id);

CREATE TABLE profiles (
    id VARCHAR(36) NOT NULL,
    auth_user_id VARCHAR(128) NOT NULL,
    display_name VARCHAR(120),
    preferred_language VARCHAR(10) NOT NULL,
    preferred_region VARCHAR(8) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (id)
);

CREATE UNIQUE INDEX ix_profiles_auth_user_id ON profiles (auth_user_id);

CREATE TABLE saved_assessments (
    id VARCHAR(36) NOT NULL,
    user_id VARCHAR(128) NOT NULL,
    input_type VARCHAR(16) NOT NULL,
    risk_level VARCHAR(32) NOT NULL,
    confidence VARCHAR(16) NOT NULL,
    category VARCHAR(64) NOT NULL,
    redacted_preview TEXT,
    summary_en TEXT NOT NULL,
    resolved BOOLEAN NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (id)
);

CREATE INDEX ix_saved_assessments_user_id ON saved_assessments (user_id);

CREATE TABLE user_preferences (
    id VARCHAR(36) NOT NULL,
    user_id VARCHAR(128) NOT NULL,
    save_history_enabled BOOLEAN NOT NULL,
    simplified_mode BOOLEAN NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (id)
);

CREATE INDEX ix_user_preferences_user_id ON user_preferences (user_id);

CREATE TABLE user_security_progress (
    id VARCHAR(36) NOT NULL,
    user_id VARCHAR(128) NOT NULL,
    check_key VARCHAR(64) NOT NULL,
    status VARCHAR(24) NOT NULL,
    self_reported BOOLEAN NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (id)
);

CREATE INDEX ix_user_security_progress_user_id ON user_security_progress (user_id);

CREATE TABLE assessment_indicators (
    id VARCHAR(36) NOT NULL,
    assessment_id VARCHAR(36) NOT NULL,
    indicator_type VARCHAR(64) NOT NULL,
    severity VARCHAR(16) NOT NULL,
    description TEXT NOT NULL,
    PRIMARY KEY (id),
    FOREIGN KEY(assessment_id) REFERENCES saved_assessments (id) ON DELETE CASCADE
);

CREATE INDEX ix_assessment_indicators_assessment_id ON assessment_indicators (assessment_id);

CREATE TABLE assistant_messages (
    id VARCHAR(36) NOT NULL,
    conversation_id VARCHAR(36) NOT NULL,
    role VARCHAR(16) NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (id),
    FOREIGN KEY(conversation_id) REFERENCES assistant_conversations (id) ON DELETE CASCADE
);

CREATE INDEX ix_assistant_messages_conversation_id ON assistant_messages (conversation_id);

CREATE TABLE knowledge_articles (
    id VARCHAR(36) NOT NULL,
    source_id VARCHAR(36),
    title VARCHAR(240) NOT NULL,
    country VARCHAR(8) NOT NULL,
    language VARCHAR(10) NOT NULL,
    content TEXT NOT NULL,
    review_status VARCHAR(32) NOT NULL,
    version INTEGER NOT NULL,
    verified_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (id),
    FOREIGN KEY(source_id) REFERENCES knowledge_sources (id)
);

INSERT INTO alembic_version (version_num) VALUES ('4507bc4eb7a8') RETURNING alembic_version.version_num;

-- Running upgrade 4507bc4eb7a8 -> 9bf5f23aa08f

CREATE TABLE device_revocations (
    id VARCHAR(36) NOT NULL,
    owner_id VARCHAR(128) NOT NULL,
    device_id VARCHAR(36) NOT NULL,
    revoked_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (id)
);

CREATE INDEX ix_device_revocations_device_id ON device_revocations (device_id);

CREATE INDEX ix_device_revocations_owner_id ON device_revocations (owner_id);

CREATE TABLE encrypted_assessments (
    id VARCHAR(36) NOT NULL,
    owner_id VARCHAR(128) NOT NULL,
    encrypted_payload TEXT NOT NULL,
    iv_b64 VARCHAR(64) NOT NULL,
    aad_b64 VARCHAR(128) NOT NULL,
    encryption_format_version VARCHAR(16) NOT NULL,
    ciphertext_size_bytes INTEGER NOT NULL,
    sync_version INTEGER NOT NULL,
    deleted BOOLEAN NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (id)
);

CREATE INDEX ix_encrypted_assessments_owner_id ON encrypted_assessments (owner_id);

CREATE TABLE encrypted_key_envelopes (
    id VARCHAR(36) NOT NULL,
    owner_id VARCHAR(128) NOT NULL,
    device_id VARCHAR(36),
    wrapped_key_b64 TEXT NOT NULL,
    salt_b64 VARCHAR(64) NOT NULL,
    format_version VARCHAR(16) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (id)
);

CREATE INDEX ix_encrypted_key_envelopes_device_id ON encrypted_key_envelopes (device_id);

CREATE INDEX ix_encrypted_key_envelopes_owner_id ON encrypted_key_envelopes (owner_id);

CREATE TABLE encrypted_recovery_material (
    id VARCHAR(36) NOT NULL,
    owner_id VARCHAR(128) NOT NULL,
    encrypted_recovery_blob TEXT NOT NULL,
    format_version VARCHAR(16) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (id)
);

CREATE UNIQUE INDEX ix_encrypted_recovery_material_owner_id ON encrypted_recovery_material (owner_id);

CREATE TABLE synchronisation_events (
    id VARCHAR(36) NOT NULL,
    owner_id VARCHAR(128) NOT NULL,
    device_id VARCHAR(36),
    object_count INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (id)
);

CREATE INDEX ix_synchronisation_events_owner_id ON synchronisation_events (owner_id);

CREATE TABLE user_devices (
    id VARCHAR(36) NOT NULL,
    owner_id VARCHAR(128) NOT NULL,
    device_name VARCHAR(120) NOT NULL,
    platform VARCHAR(32) NOT NULL,
    public_key_b64 TEXT,
    enrolled_at TIMESTAMP WITH TIME ZONE NOT NULL,
    last_sync_at TIMESTAMP WITH TIME ZONE,
    revoked_at TIMESTAMP WITH TIME ZONE,
    PRIMARY KEY (id)
);

CREATE INDEX ix_user_devices_owner_id ON user_devices (owner_id);

UPDATE alembic_version SET version_num='9bf5f23aa08f' WHERE alembic_version.version_num = '4507bc4eb7a8';

-- Running upgrade 9bf5f23aa08f -> 8c05f7dcf3de

ALTER TABLE encrypted_assessments ADD COLUMN client_object_id VARCHAR(64);

CREATE INDEX ix_encrypted_assessments_client_object_id ON encrypted_assessments (client_object_id);

UPDATE alembic_version SET version_num='8c05f7dcf3de' WHERE alembic_version.version_num = '9bf5f23aa08f';

-- Running upgrade 8c05f7dcf3de -> b194ac810612

CREATE TABLE community_contributions (
    month VARCHAR(7) NOT NULL,
    category VARCHAR(20) NOT NULL,
    contributor VARCHAR(64) NOT NULL,
    PRIMARY KEY (month, category, contributor)
);

UPDATE alembic_version SET version_num='b194ac810612' WHERE alembic_version.version_num = '8c05f7dcf3de';

REVOKE ALL ON ALL TABLES IN SCHEMA cybersaathi FROM PUBLIC, anon, authenticated, service_role;
DO $check$
DECLARE
    item record;
BEGIN
    IF (SELECT count(*) FROM pg_tables WHERE schemaname = 'cybersaathi') <> 23 THEN
        RAISE EXCEPTION 'Unexpected number of tables';
    END IF;
    FOR item IN SELECT tablename FROM pg_tables WHERE schemaname = 'cybersaathi' LOOP
        EXECUTE format('ALTER TABLE cybersaathi.%I ENABLE ROW LEVEL SECURITY', item.tablename);
    END LOOP;
END
$check$;
COMMIT;
SELECT version_num, (SELECT count(*) FROM pg_tables WHERE schemaname = 'cybersaathi' AND rowsecurity) AS protected_tables
FROM cybersaathi.alembic_version;
