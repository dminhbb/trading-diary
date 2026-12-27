import type { Metadata } from "next";
import { CatalogManagement } from "@/components/catalogs/CatalogManagement";
import { PageHeader } from "@/components/ui/PageHeader";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Danh mục · Trading Diary" };

export default async function CatalogsPage() {
  const user = await getSessionUser();

  if (user?.role !== "ADMIN") {
    return (
      <>
        <PageHeader title="Không có quyền truy cập" />
        <p role="alert" className="card p-5">
          Trang này chỉ dành cho Admin.
        </p>
      </>
    );
  }

  return <CatalogManagement />;
}
