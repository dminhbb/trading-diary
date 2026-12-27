-- Danh mục cho các dropdown của nhật ký giao dịch; cột catalog phân biệt từng danh mục.
CREATE TABLE IF NOT EXISTS catalog_items (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  catalog varchar(30) NOT NULL,
  name varchar(100) NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS catalog_items_name_key ON catalog_items (catalog, lower(name));

CREATE TABLE IF NOT EXISTS journal_entries (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  -- 1. Nhận diện
  entry_date date NOT NULL,
  symbol_id integer NOT NULL REFERENCES catalog_items (id),
  timeframe_id integer REFERENCES catalog_items (id),
  direction_id integer NOT NULL REFERENCES catalog_items (id),
  setup_id integer REFERENCES catalog_items (id),
  -- 2. Phân tích và kế hoạch
  trend_id integer REFERENCES catalog_items (id),
  price_position_id integer REFERENCES catalog_items (id),
  scenario text,
  confirmation text,
  entry_price numeric(20, 8),
  stop_loss numeric(20, 8),
  take_profit numeric(20, 8),
  capital numeric(20, 2),
  risk_percent numeric(6, 3) CHECK (risk_percent BETWEEN 0 AND 5),
  -- 3. Quản trị và thực thi
  result_r numeric(8, 4) CHECK (result_r BETWEEN -20 AND 20),
  plan_adherence_id integer REFERENCES catalog_items (id),
  decision_quality_id integer REFERENCES catalog_items (id),
  -- 4. Đánh giá và rút kinh nghiệm
  mistake_group_id integer REFERENCES catalog_items (id),
  mistake_detail text,
  emotion_id integer REFERENCES catalog_items (id),
  lesson text,
  insight text,
  realization text,
  next_action text,
  image_link text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- Khác NULL nghĩa là đang ở Thùng rác.
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS journal_entries_user_date_idx ON journal_entries (user_id, entry_date DESC, id DESC);

-- owner_id cho viewer_id xem toàn bộ nhật ký của mình.
CREATE TABLE IF NOT EXISTS journal_shares (
  owner_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  viewer_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_id, viewer_id),
  CHECK (owner_id <> viewer_id)
);

CREATE INDEX IF NOT EXISTS journal_shares_viewer_id_idx ON journal_shares (viewer_id);

ALTER TABLE catalog_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_shares ENABLE ROW LEVEL SECURITY;
