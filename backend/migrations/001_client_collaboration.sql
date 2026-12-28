-- Migration: Client Collaboration & Requirement Validation
-- Safe to run on PostgreSQL / Supabase (also auto-created on startup via SQLAlchemy Base.metadata.create_all)

CREATE TABLE IF NOT EXISTS review_links (
    id VARCHAR(36) PRIMARY KEY,
    project_id VARCHAR(36) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at VARCHAR(40),
    revoked_at VARCHAR(40),
    last_accessed_at VARCHAR(40),
    submission_count INTEGER NOT NULL DEFAULT 0,
    created_at VARCHAR(40) NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_review_links_project_id ON review_links (project_id);
CREATE INDEX IF NOT EXISTS ix_review_links_token_hash ON review_links (token_hash);

CREATE TABLE IF NOT EXISTS client_feedback (
    id VARCHAR(36) PRIMARY KEY,
    project_id VARCHAR(36) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    review_link_id VARCHAR(36) REFERENCES review_links(id) ON DELETE SET NULL,
    client_name VARCHAR(120) NOT NULL DEFAULT '',
    client_email VARCHAR(200) NOT NULL DEFAULT '',
    requirement_responses JSONB NOT NULL DEFAULT '[]'::jsonb,
    question_answers JSONB NOT NULL DEFAULT '[]'::jsonb,
    additional_requirements TEXT NOT NULL DEFAULT '',
    constraints_preferences TEXT NOT NULL DEFAULT '',
    overall_comment TEXT NOT NULL DEFAULT '',
    ai_analysis JSONB NOT NULL DEFAULT '{}'::jsonb,
    status VARCHAR(24) NOT NULL DEFAULT 'submitted',
    created_at VARCHAR(40) NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_client_feedback_project_id ON client_feedback (project_id);

CREATE TABLE IF NOT EXISTS feedback_suggestions (
    id VARCHAR(36) PRIMARY KEY,
    project_id VARCHAR(36) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    feedback_id VARCHAR(36) NOT NULL REFERENCES client_feedback(id) ON DELETE CASCADE,
    target_requirement_id VARCHAR(36),
    action_type VARCHAR(24) NOT NULL DEFAULT 'update',
    proposed_classification VARCHAR(20) NOT NULL DEFAULT 'Confirmed',
    original_description TEXT NOT NULL DEFAULT '',
    proposed_description TEXT NOT NULL,
    rationale TEXT NOT NULL DEFAULT '',
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    reviewed_at VARCHAR(40),
    created_at VARCHAR(40) NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_feedback_suggestions_project_id ON feedback_suggestions (project_id);
CREATE INDEX IF NOT EXISTS ix_feedback_suggestions_feedback_id ON feedback_suggestions (feedback_id);
