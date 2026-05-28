-- Headcount Approval Portal — dev schema.
-- Tables map to lib/types.ts. Nested optional substructures (departure, decisionTree,
-- laborNeutral, history, hrTriggers) are stored as JSONB so the schema doesn't have
-- to evolve every time the TS types do. Top-level filter columns are extracted.
--
-- approval_audit DDL is verbatim from ENGINEERING-BRIEF-AUTH-AUDIT.md Story 3.
-- Append-only: the app role gets INSERT only — no UPDATE, no DELETE.

CREATE TABLE IF NOT EXISTS headcount_request (
  id                      VARCHAR(20)   PRIMARY KEY,
  request_type            VARCHAR(40)   NOT NULL,
  role_title              VARCHAR(255)  NOT NULL,
  department              VARCHAR(255)  NOT NULL,
  manager                 VARCHAR(255)  NOT NULL,
  justification           TEXT          NOT NULL,
  employment_type         VARCHAR(20)   NOT NULL,
  level                   VARCHAR(10)   NOT NULL,
  salary_min              INTEGER       NOT NULL,
  salary_max              INTEGER       NOT NULL,
  start_date              DATE          NOT NULL,
  urgency                 VARCHAR(10)   NOT NULL,
  status                  VARCHAR(40)   NOT NULL,
  created_at              TIMESTAMPTZ   NOT NULL,
  history                 JSONB         NOT NULL DEFAULT '[]'::jsonb,
  departure               JSONB,
  labor_neutral           JSONB,
  decision_tree           JSONB,
  decision_outcome        VARCHAR(40),
  hr_triggers             JSONB,
  override_justification  TEXT
);

CREATE TABLE IF NOT EXISTS out_of_process_request (
  id          VARCHAR(20)   PRIMARY KEY,
  type        VARCHAR(40)   NOT NULL,
  manager     VARCHAR(255)  NOT NULL,
  department  VARCHAR(255)  NOT NULL,
  subject     VARCHAR(255)  NOT NULL,
  context     TEXT          NOT NULL,
  status      VARCHAR(40)   NOT NULL,
  created_at  TIMESTAMPTZ   NOT NULL,
  reviewer    VARCHAR(255),
  review_note TEXT,
  reviewed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS approval_audit (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id  VARCHAR(20)  NOT NULL,
  stage       VARCHAR(50)  NOT NULL,
  actor_email VARCHAR(255) NOT NULL,
  actor_name  VARCHAR(255) NOT NULL,
  decision    VARCHAR(10)  NOT NULL,
  note        TEXT,
  created_at  TIMESTAMPTZ  DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_headcount_request_status  ON headcount_request (status);
CREATE INDEX IF NOT EXISTS idx_headcount_request_created ON headcount_request (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_approval_audit_request_id ON approval_audit (request_id);
CREATE INDEX IF NOT EXISTS idx_approval_audit_created_at ON approval_audit (created_at DESC);
