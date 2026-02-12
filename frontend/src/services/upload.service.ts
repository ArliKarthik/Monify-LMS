import apiClient from "./api.client";

export type IncomeSlipUploadResponse = {
  file_name: string;
  url: string;
};

export const UploadService = {
  async uploadIncomeSlip(file: File): Promise<IncomeSlipUploadResponse> {
    const form = new FormData();
    form.append("file", file);

    const res = await apiClient.post("/uploads/income-slip", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },
};
