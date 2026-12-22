DO $migration$
BEGIN
	ALTER TABLE application ALTER COLUMN answer DROP NOT NULL;
	ALTER TABLE event
		ALTER COLUMN apply_until DROP NOT NULL,
		ALTER COLUMN submit_until DROP NOT NULL,
		ADD COLUMN information text CHECK (length(information) BETWEEN 1 AND 4000);
	INSERT INTO event (slug, name, information)
	VALUES ('turas', 'Turas', 'Planned for Easter 2027 in Dublin. Free entry for ages 14–19.')
	ON CONFLICT (slug) DO NOTHING;
END
$migration$;
