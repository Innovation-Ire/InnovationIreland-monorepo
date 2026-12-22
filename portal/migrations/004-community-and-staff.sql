DO $migration$
BEGIN
	DROP VIEW IF EXISTS review_entries;
	ALTER TABLE auth_user
		ADD COLUMN role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
		ADD COLUMN banned boolean NOT NULL DEFAULT false,
		ADD COLUMN ban_reason text,
		ADD COLUMN ban_expires timestamptz;
	CREATE FUNCTION guard_new_member() RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog AS $guard$
	BEGIN
		IF NEW.role <> 'user' THEN RAISE EXCEPTION 'New accounts must be members' USING ERRCODE = '42501'; END IF;
		RETURN NEW;
	END
	$guard$;
	CREATE TRIGGER member_registration BEFORE INSERT ON auth_user FOR EACH ROW EXECUTE FUNCTION guard_new_member();
	ALTER TABLE auth_session
		ADD COLUMN impersonated_by text,
		ADD COLUMN admin_until timestamptz;

	CREATE TABLE staff_factor (
		user_id text PRIMARY KEY REFERENCES auth_user ON DELETE CASCADE,
		secret text NOT NULL,
		setup_session text,
		created_at timestamptz NOT NULL DEFAULT now(),
		last_step bigint
	);

	CREATE TABLE staff_log (
		id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
		actor text NOT NULL,
		action text NOT NULL,
		subject text NOT NULL,
		event_slug text,
		created_at timestamptz NOT NULL DEFAULT now()
	);

	CREATE TABLE community_interest (
		user_id text PRIMARY KEY REFERENCES auth_user ON DELETE CASCADE,
		name text NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
		age smallint NOT NULL CHECK (age BETWEEN 10 AND 25),
		county text NOT NULL CHECK (length(county) BETWEEN 1 AND 32),
		community text NOT NULL CHECK (length(community) BETWEEN 1 AND 64),
		guardian boolean NOT NULL CHECK (age >= 16 OR guardian),
		status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'contacted', 'joined', 'closed')),
		updated_at timestamptz NOT NULL DEFAULT now()
	);
	CREATE INDEX community_interest_queue ON community_interest(status, updated_at);

	CREATE FUNCTION change_community() RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog AS $change$
	BEGIN
		IF NEW.community IS DISTINCT FROM OLD.community THEN NEW.status = 'pending'; END IF;
		RETURN NEW;
	END
	$change$;
	CREATE TRIGGER reset_interest BEFORE UPDATE OF community ON community_interest
		FOR EACH ROW EXECUTE FUNCTION change_community();
END
$migration$;
