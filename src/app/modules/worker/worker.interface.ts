import { Types } from "mongoose";
import { TAccountStatus } from "../../interface/global.interface";

export interface TWorker {
  inviteID: string;
  userId: Types.ObjectId;
  workerLevel: string;
  commistionActive: boolean;
  commisionPercent: number;
  accountStatus: TAccountStatus;
  isVerified: boolean;
  isDeleted: boolean;
}

export interface TWorkerReferralUser {
  userId: Types.ObjectId;
  accountOpenDate: string;
  totalCommission: string;
  referralUser: string;
  email: string;
  workerEmail?: string;
  workerFirstName?: string;
  workerLastName?: string;
}
