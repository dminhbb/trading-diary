-- Supabase mở schema public qua Data API. Bật RLS mà không khai báo policy để chặn mọi truy cập qua API đó.
-- Ứng dụng kết nối bằng role sở hữu bảng nên không bị ảnh hưởng. Bảng mới về sau cũng phải bật RLS.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE schema_migrations ENABLE ROW LEVEL SECURITY;
