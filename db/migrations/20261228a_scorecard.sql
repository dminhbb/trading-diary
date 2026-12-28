-- Bảng chấm điểm (REQ-20261228-01).
CREATE TABLE IF NOT EXISTS scorecards (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  code char(5) NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9]{5}$'),
  entry_date date NOT NULL,
  -- Mã giao dịch và các ô của hai kịch bản; cấu trúc ở src/lib/scorecard/template.ts.
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS scorecards_user_date_idx ON scorecards (user_id, entry_date DESC, id DESC);

-- owner_id cho viewer_id xem toàn bộ bảng chấm điểm của mình.
CREATE TABLE IF NOT EXISTS scorecard_shares (
  owner_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  viewer_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_id, viewer_id),
  CHECK (owner_id <> viewer_id)
);

CREATE INDEX IF NOT EXISTS scorecard_shares_viewer_id_idx ON scorecard_shares (viewer_id);

ALTER TABLE scorecards ENABLE ROW LEVEL SECURITY;
ALTER TABLE scorecard_shares ENABLE ROW LEVEL SECURITY;
