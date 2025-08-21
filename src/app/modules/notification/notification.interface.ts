import { Types } from "mongoose";

export interface TNotification {
  userId: Types.ObjectId;
  subject: string;
  isSeen?: boolean; // Optional with potential default false
  isDeleted?: boolean; // Optional with potential default false
  notifyAdmin?: boolean;
  createdAt?: Date; // Optional with potential default false
}
