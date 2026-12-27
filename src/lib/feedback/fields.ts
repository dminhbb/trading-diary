export const FEEDBACK_STATUSES = ["TO DO", "IN PROGRESS", "WAITING", "CANCELLED", "DONE"] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

export const FEEDBACK_MAX_LENGTH = 1000;

export interface Feedback {
  id: number;
  content: string;
  status: FeedbackStatus;
  /** Ngày giờ gửi, dạng ISO. */
  createdAt: string;
}
