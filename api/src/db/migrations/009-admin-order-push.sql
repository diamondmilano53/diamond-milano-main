-- Device enrolment and an outbox survive application restarts and ephemeral disks.
CREATE TABLE admin_push_devices (
 id UUID PRIMARY KEY, admin_id INT NOT NULL REFERENCES admin_users(id),
 endpoint_hash TEXT NOT NULL UNIQUE, subscription JSONB NOT NULL,
 label TEXT NOT NULL DEFAULT 'Browser device', token_version INT NOT NULL,
 enabled BOOLEAN NOT NULL DEFAULT true, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), expires_at TIMESTAMPTZ NOT NULL DEFAULT NOW()+INTERVAL '30 days'
);
CREATE INDEX admin_push_devices_owner ON admin_push_devices(admin_id);
CREATE TABLE admin_push_outbox (
 id UUID PRIMARY KEY, event_key TEXT NOT NULL, device_id UUID NOT NULL REFERENCES admin_push_devices(id),
 order_id INT REFERENCES orders(id), kind TEXT NOT NULL CHECK(kind IN ('order-request','test')),
 status TEXT NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','sending','sent','cancelled','failed')),
 attempts INT NOT NULL DEFAULT 0, next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), lease_until TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), sent_at TIMESTAMPTZ,
 UNIQUE(event_key,device_id)
);
CREATE INDEX admin_push_outbox_pending ON admin_push_outbox(status,next_attempt_at);
