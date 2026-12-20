-- PostgreSQL Initialization Script for Production-Grade Judge0 Platform
CREATE DATABASE judge0;
CREATE DATABASE app_db;

\c app_db;

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(40) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    company VARCHAR(255) DEFAULT '',
    role VARCHAR(50) DEFAULT 'developer',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User Sessions
CREATE TABLE IF NOT EXISTS user_sessions (
    id VARCHAR(40) PRIMARY KEY,
    user_id VARCHAR(40) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) UNIQUE NOT NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    last_active_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- API Keys
CREATE TABLE IF NOT EXISTS api_keys (
    id VARCHAR(40) PRIMARY KEY,
    user_id VARCHAR(40) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    environment VARCHAR(20) DEFAULT 'live',
    key_prefix VARCHAR(25) NOT NULL,
    key_hash VARCHAR(255) UNIQUE NOT NULL,
    scopes TEXT[] NOT NULL DEFAULT ARRAY['executions:create', 'executions:read', 'test_suites:create', 'test_suites:read', 'batches:create', 'batches:read', 'requests:read', 'languages:read', 'usage:read'],
    rate_limit_rpm INT DEFAULT 120,
    rate_limit_rph INT DEFAULT 3600,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    last_used_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ
);

-- API Key Lifecycle Events
CREATE TABLE IF NOT EXISTS api_key_events (
    id VARCHAR(40) PRIMARY KEY,
    api_key_id VARCHAR(40) NOT NULL REFERENCES api_keys(id) ON DELETE CASCADE,
    event_type VARCHAR(50) NOT NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    details JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Unified Requests (Request Lineage & Idempotency)
CREATE TABLE IF NOT EXISTS requests (
    id VARCHAR(40) PRIMARY KEY,
    user_id VARCHAR(40) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    api_key_id VARCHAR(40) REFERENCES api_keys(id) ON DELETE SET NULL,
    idempotency_key VARCHAR(255),
    execution_type VARCHAR(30) NOT NULL, -- 'SINGLE' | 'TEST_SUITE' | 'BATCH'
    status VARCHAR(30) NOT NULL DEFAULT 'queued',
    request_payload JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours')
);

-- Single Executions
CREATE TABLE IF NOT EXISTS executions (
    id VARCHAR(40) PRIMARY KEY,
    request_id VARCHAR(40) NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
    user_id VARCHAR(40) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    api_key_id VARCHAR(40) REFERENCES api_keys(id) ON DELETE SET NULL,
    language_id INT NOT NULL,
    language_name VARCHAR(100) NOT NULL,
    judge0_token VARCHAR(64),
    source_code TEXT,
    stdin TEXT,
    expected_output TEXT,
    stdout TEXT,
    stderr TEXT,
    compile_output TEXT,
    message TEXT,
    status_id INT DEFAULT 1,
    status_description VARCHAR(64) DEFAULT 'In Queue',
    execution_time NUMERIC(10, 4),
    memory_used NUMERIC(12, 2),
    exit_code INT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours')
);

-- Test Suites
CREATE TABLE IF NOT EXISTS test_suites (
    id VARCHAR(40) PRIMARY KEY,
    request_id VARCHAR(40) NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
    user_id VARCHAR(40) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    api_key_id VARCHAR(40) REFERENCES api_keys(id) ON DELETE SET NULL,
    language_id INT NOT NULL,
    language_name VARCHAR(100) NOT NULL,
    source_code TEXT,
    total_test_cases INT NOT NULL DEFAULT 0,
    passed_test_cases INT NOT NULL DEFAULT 0,
    status VARCHAR(30) NOT NULL DEFAULT 'queued',
    aggregate_time NUMERIC(10, 4),
    peak_memory NUMERIC(12, 2),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours')
);

-- Test Cases for Test Suites
CREATE TABLE IF NOT EXISTS test_cases (
    id VARCHAR(40) PRIMARY KEY,
    test_suite_id VARCHAR(40) NOT NULL REFERENCES test_suites(id) ON DELETE CASCADE,
    stdin TEXT,
    expected_output TEXT,
    actual_output TEXT,
    stderr TEXT,
    compile_output TEXT,
    status VARCHAR(30) DEFAULT 'queued',
    execution_time NUMERIC(10, 4),
    memory_used NUMERIC(12, 2),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours')
);

-- Batches
CREATE TABLE IF NOT EXISTS batches (
    id VARCHAR(40) PRIMARY KEY,
    request_id VARCHAR(40) NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
    user_id VARCHAR(40) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    api_key_id VARCHAR(40) REFERENCES api_keys(id) ON DELETE SET NULL,
    total_items INT NOT NULL DEFAULT 0,
    completed_items INT NOT NULL DEFAULT 0,
    passed_items INT NOT NULL DEFAULT 0,
    status VARCHAR(30) NOT NULL DEFAULT 'queued',
    progress NUMERIC(5, 2) DEFAULT 0.0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours')
);

-- Batch Items
CREATE TABLE IF NOT EXISTS batch_items (
    id VARCHAR(40) PRIMARY KEY,
    batch_id VARCHAR(40) NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
    item_index INT NOT NULL,
    language_id INT NOT NULL,
    language_name VARCHAR(100),
    source_code TEXT,
    total_test_cases INT NOT NULL DEFAULT 1,
    passed_test_cases INT NOT NULL DEFAULT 0,
    status VARCHAR(30) DEFAULT 'queued',
    result JSONB DEFAULT '{}',
    execution_time NUMERIC(10, 4),
    memory_used NUMERIC(12, 2),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours')
);

-- Webhooks
CREATE TABLE IF NOT EXISTS webhooks (
    id VARCHAR(40) PRIMARY KEY,
    user_id VARCHAR(40) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    url TEXT NOT NULL,
    description VARCHAR(255),
    secret VARCHAR(255) NOT NULL,
    events TEXT[] NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Webhook Deliveries
CREATE TABLE IF NOT EXISTS webhook_deliveries (
    id VARCHAR(40) PRIMARY KEY,
    webhook_id VARCHAR(40) NOT NULL REFERENCES webhooks(id) ON DELETE CASCADE,
    event_type VARCHAR(100) NOT NULL,
    payload JSONB NOT NULL,
    response_status INT,
    response_body TEXT,
    delivery_duration_ms INT,
    status VARCHAR(30) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Usage Aggregates (Hourly rollups for long-term analytics)
CREATE TABLE IF NOT EXISTS usage_aggregates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id VARCHAR(40) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    api_key_id VARCHAR(40) REFERENCES api_keys(id) ON DELETE SET NULL,
    time_bucket TIMESTAMPTZ NOT NULL,
    total_requests INT DEFAULT 0,
    successful_requests INT DEFAULT 0,
    failed_requests INT DEFAULT 0,
    total_cpu_time NUMERIC(14, 4) DEFAULT 0,
    total_memory_kb NUMERIC(16, 2) DEFAULT 0,
    language_counts JSONB DEFAULT '{}',
    status_counts JSONB DEFAULT '{}',
    UNIQUE (user_id, api_key_id, time_bucket)
);

-- Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
    id VARCHAR(40) PRIMARY KEY,
    user_id VARCHAR(40) REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50) NOT NULL,
    resource_id VARCHAR(50),
    ip_address VARCHAR(45),
    details JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_token_hash ON user_sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_api_keys_user_id ON api_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_key_hash ON api_keys(key_hash);
CREATE INDEX IF NOT EXISTS idx_requests_user_id ON requests(user_id);
CREATE INDEX IF NOT EXISTS idx_requests_idempotency ON requests(user_id, idempotency_key);
CREATE INDEX IF NOT EXISTS idx_requests_created_at ON requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_requests_expires_at ON requests(expires_at);
CREATE INDEX IF NOT EXISTS idx_executions_request_id ON executions(request_id);
CREATE INDEX IF NOT EXISTS idx_executions_user_id ON executions(user_id);
CREATE INDEX IF NOT EXISTS idx_executions_api_key_id ON executions(api_key_id);
CREATE INDEX IF NOT EXISTS idx_executions_created_at ON executions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_executions_expires_at ON executions(expires_at);
CREATE INDEX IF NOT EXISTS idx_test_suites_user_id ON test_suites(user_id);
CREATE INDEX IF NOT EXISTS idx_test_suites_request_id ON test_suites(request_id);
CREATE INDEX IF NOT EXISTS idx_test_cases_suite_id ON test_cases(test_suite_id);
CREATE INDEX IF NOT EXISTS idx_batches_user_id ON batches(user_id);
CREATE INDEX IF NOT EXISTS idx_batches_request_id ON batches(request_id);
CREATE INDEX IF NOT EXISTS idx_batch_items_batch_id ON batch_items(batch_id);
CREATE INDEX IF NOT EXISTS idx_webhooks_user_id ON webhooks(user_id);
CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_webhook_id ON webhook_deliveries(webhook_id);
CREATE INDEX IF NOT EXISTS idx_usage_aggregates_user_time ON usage_aggregates(user_id, time_bucket DESC);
