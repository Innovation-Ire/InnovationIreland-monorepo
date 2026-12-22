CREATE VIEW review_entries AS
SELECT a.event_slug, a.user_id, a.name, u.email, a.answer, a.applied_at, a.status,
	p.title, p.summary, p.repository, p.submitted_at
FROM application a
JOIN auth_user u ON u.id = a.user_id
LEFT JOIN project p ON p.event_slug = a.event_slug AND p.user_id = a.user_id;
