-- Góp ý kiến: một bảng chung cho mọi user, không lưu người gửi.
CREATE TABLE IF NOT EXISTS feedback (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  content varchar(1000) NOT NULL CHECK (btrim(content) <> ''),
  status varchar(20) NOT NULL DEFAULT 'TO DO'
    CHECK (status IN ('TO DO', 'IN PROGRESS', 'WAITING', 'CANCELLED', 'DONE')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;
