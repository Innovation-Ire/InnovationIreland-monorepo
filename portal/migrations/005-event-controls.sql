DO $migration$
BEGIN
	ALTER TABLE event
		ADD COLUMN event_day date,
		ADD COLUMN applications_enabled boolean NOT NULL DEFAULT true,
		ADD COLUMN submissions_enabled boolean NOT NULL DEFAULT false,
		ADD COLUMN managed_in_portal boolean NOT NULL DEFAULT false,
		ADD COLUMN questions text NOT NULL DEFAULT '' CHECK (length(questions) <= 1200),
		ADD COLUMN revision integer NOT NULL DEFAULT 0;
	ALTER TABLE application ADD COLUMN responses jsonb NOT NULL DEFAULT '[]';
	ALTER TABLE project ADD COLUMN returned_at timestamptz;
	CREATE INDEX application_queue ON application(event_slug, status, applied_at);

	CREATE FUNCTION submission_window(day_of_event date, deadline timestamptz) RETURNS boolean
	LANGUAGE sql STABLE SET search_path = pg_catalog AS $window$
		SELECT day_of_event IS NOT NULL AND day_of_event = (now() AT TIME ZONE 'Europe/Dublin')::date
			AND (deadline IS NULL OR now() < deadline)
	$window$;

	CREATE VIEW event_access AS
	SELECT e.*, e.applications_enabled AND (e.apply_until IS NULL OR now() < e.apply_until) AS can_apply,
		submission_window(e.event_day, e.submit_until) AS on_day,
		e.submissions_enabled AND submission_window(e.event_day, e.submit_until) AS can_submit
	FROM event e;

	CREATE FUNCTION guard_event() RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog AS $guard$
	BEGIN
		IF NEW.event_day IS DISTINCT FROM OLD.event_day OR NEW.submit_until IS DISTINCT FROM OLD.submit_until THEN
			NEW.submissions_enabled = false;
		ELSIF NEW.submissions_enabled AND NOT public.submission_window(NEW.event_day, NEW.submit_until) THEN
			NEW.submissions_enabled = false;
		END IF;
		NEW.revision = OLD.revision + 1;
		RETURN NEW;
	END
	$guard$;
	CREATE TRIGGER event_controls BEFORE UPDATE ON event FOR EACH ROW EXECUTE FUNCTION guard_event();

	CREATE FUNCTION submit_project(slug_in text, user_in text, title_in text, repository_in text, summary_in text)
	RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog AS $submit$
		WITH saved AS (
			INSERT INTO public.project (event_slug, user_id, title, repository, summary)
			SELECT e.slug, a.user_id, title_in, repository_in, summary_in
			FROM public.event e JOIN public.application a ON e.slug = a.event_slug
			WHERE e.slug = slug_in AND a.user_id = user_in AND a.status = 'accepted'
				AND e.submissions_enabled AND public.submission_window(e.event_day, e.submit_until)
			FOR SHARE OF e, a
			ON CONFLICT (event_slug, user_id) DO UPDATE SET
				title = excluded.title, repository = excluded.repository,
				summary = excluded.summary, submitted_at = now(), returned_at = NULL
			WHERE project.returned_at IS NOT NULL
			RETURNING 1
		)
		SELECT EXISTS (SELECT FROM saved)
	$submit$;
	REVOKE ALL ON FUNCTION submit_project(text, text, text, text, text) FROM PUBLIC;
END
$migration$;
