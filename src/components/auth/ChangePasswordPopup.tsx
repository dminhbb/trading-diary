"use client";

import { useId } from "react";
import { ContentPopup } from "@/components/ui/ContentPopup";
import { alertDialog } from "@/components/ui/dialogs";
import { ChangePasswordFields, useChangePassword } from "./ChangePasswordForm";

export function ChangePasswordPopup({ onClose }: { onClose: () => void }) {
  const formId = useId();
  const state = useChangePassword(() => {
    onClose();
    void alertDialog({ title: "Đổi mật khẩu", message: "Đã đổi mật khẩu. Các thiết bị khác đã bị đăng xuất." });
  });

  return (
    <ContentPopup
      title="Đổi mật khẩu"
      onClose={onClose}
      actions={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Hủy
          </button>
          <button type="submit" form={formId} disabled={state.busy} className="btn btn-primary">
            {state.busy ? "Đang lưu…" : "Đổi mật khẩu"}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={state.submit} className="space-y-4">
        <ChangePasswordFields state={state} />
      </form>
    </ContentPopup>
  );
}
