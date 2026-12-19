export type StageResult = {
  category: string;
  finding: string;
  structure: string;
  next: string;
  caveat?: string;
};
export type ReviewStatus = "pending" | "approved";
export interface MedicalSource {
  protocol: string;
  version: string;
  edition: string;
  url: string;
  checked: string;
  pages: string;
  review: ReviewStatus;
  note?: string;
}
