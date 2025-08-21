import httpStatus from "http-status";
import { AppError } from "../../errors/appErrors";
import { TSettings } from "./settings.interface";
import { Settings } from "./settings.model";

const GetSiteSettingsIntoDB = async () => {
  const result = await Settings.find();
  const siteSetitng = result[0];
  if (!result.length) {
    throw new AppError(httpStatus.NOT_FOUND, "Site settings not found");
  }
  return siteSetitng;
};

const CreateSiteSettingsIntoDB = async (payload: TSettings) => {
  const alradyExist = await Settings.find();
  if (alradyExist.length) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "You Can't Create Again Site Setttings"
    );
  }
  const result = await Settings.create(payload);
  return result;
};

// udate site setting

const updateSiteSettingsIntoDB = async (
  id: string,
  payload: Partial<TSettings>
) => {
  try {
    const result = await Settings.findOneAndUpdate({ _id: id }, payload, {
      new: true,
      runValidators: true,
    });

    if (!result) {
      console.error("No settings found with the given ID");
      throw new AppError(httpStatus.BAD_REQUEST, "Settings not found");
    }

    return result;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    console.error("Error updating settings:", error.message);
    throw new AppError(
      httpStatus.INTERNAL_SERVER_ERROR,
      error.message || "Update failed"
    );
  }
};

export const SiteSettingsServices = {
  GetSiteSettingsIntoDB,
  CreateSiteSettingsIntoDB,
  updateSiteSettingsIntoDB,
};
