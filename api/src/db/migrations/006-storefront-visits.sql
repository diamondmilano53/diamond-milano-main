CREATE TABLE storefront_visits(id BIGSERIAL PRIMARY KEY,session_id UUID NOT NULL,path TEXT NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE INDEX storefront_visits_date ON storefront_visits(created_at DESC);
