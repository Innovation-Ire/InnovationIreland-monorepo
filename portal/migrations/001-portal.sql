DO $migration$
BEGIN
	CREATE TABLE auth_user (
		id text PRIMARY KEY,
		name text NOT NULL,
		email text NOT NULL UNIQUE,
		email_verified boolean NOT NULL DEFAULT false,
		image text,
		created_at timestamptz NOT NULL DEFAULT now(),
		updated_at timestamptz NOT NULL DEFAULT now()
	);

	CREATE TABLE auth_session (
		id text PRIMARY KEY,
		user_id text NOT NULL REFERENCES auth_user ON DELETE CASCADE,
		token text NOT NULL UNIQUE,
		expires_at timestamptz NOT NULL,
		ip_address text,
		user_agent text,
		created_at timestamptz NOT NULL DEFAULT now(),
		updated_at timestamptz NOT NULL DEFAULT now()
	);
	CREATE INDEX auth_session_user ON auth_session(user_id);

	CREATE TABLE auth_account (
		id text PRIMARY KEY,
		provider_id text NOT NULL,
		account_id text NOT NULL,
		user_id text NOT NULL REFERENCES auth_user ON DELETE CASCADE,
		access_token text,
		refresh_token text,
		id_token text,
		access_token_expires_at timestamptz,
		refresh_token_expires_at timestamptz,
		scope text,
		password text,
		created_at timestamptz NOT NULL DEFAULT now(),
		updated_at timestamptz NOT NULL DEFAULT now(),
		UNIQUE (provider_id, account_id),
		UNIQUE (user_id, provider_id)
	);

	CREATE TABLE auth_verification (
		id text PRIMARY KEY,
		identifier text NOT NULL,
		value text NOT NULL,
		expires_at timestamptz NOT NULL,
		created_at timestamptz NOT NULL DEFAULT now(),
		updated_at timestamptz NOT NULL DEFAULT now()
	);
	CREATE INDEX auth_verification_identifier ON auth_verification(identifier);

	CREATE TABLE request_limit (
		key text PRIMARY KEY,
		hits integer NOT NULL,
		resets_at timestamptz NOT NULL
	);

	CREATE TABLE event (
		slug text PRIMARY KEY CHECK (slug ~ '^[a-z0-9][a-z0-9-]{0,62}$'),
		name text NOT NULL CHECK (length(name) BETWEEN 1 AND 120),
		apply_until timestamptz NOT NULL,
		submit_until timestamptz NOT NULL CHECK (submit_until >= apply_until)
	);

	CREATE TABLE application (
		event_slug text REFERENCES event,
		user_id text REFERENCES auth_user ON DELETE CASCADE,
		name text NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
		answer text NOT NULL CHECK (length(answer) BETWEEN 1 AND 1500),
		status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
		applied_at timestamptz NOT NULL DEFAULT now(),
		PRIMARY KEY (event_slug, user_id)
	);

	CREATE TABLE project (
		event_slug text,
		user_id text,
		title text NOT NULL CHECK (length(title) BETWEEN 1 AND 100),
		repository text NOT NULL CHECK (repository ~ '^https://github[.]com/[A-Za-z0-9-]{1,39}/[A-Za-z0-9_.-]{1,100}$'),
		summary text NOT NULL CHECK (length(summary) BETWEEN 1 AND 1000),
		submitted_at timestamptz NOT NULL DEFAULT now(),
		PRIMARY KEY (event_slug, user_id),
		FOREIGN KEY (event_slug, user_id) REFERENCES application ON DELETE CASCADE
	);
END
$migration$;
