CREATE TABLE IF NOT EXISTS users (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username varchar(32) NOT NULL CHECK (username ~ '^[A-Za-z0-9]{3,32}$'),
  full_name varchar(100) NOT NULL,
  password_hash text NOT NULL,
  role varchar(10) NOT NULL CHECK (role IN ('ADMIN', 'USER')),
  is_active boolean NOT NULL DEFAULT true,
  must_change_password boolean NOT NULL DEFAULT false,
  failed_login_count integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower_key ON users (lower(username));

CREATE TABLE IF NOT EXISTS sessions (
  token_hash char(64) PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id);

CREATE TABLE IF NOT EXISTS audit_logs (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  action varchar(50) NOT NULL,
  actor_id integer REFERENCES users (id) ON DELETE SET NULL,
  target_id integer REFERENCES users (id) ON DELETE SET NULL,
  target_username varchar(32) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS audit_logs_actor_id_idx ON audit_logs (actor_id);
CREATE INDEX IF NOT EXISTS audit_logs_target_id_idx ON audit_logs (target_id);
