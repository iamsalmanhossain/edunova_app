export interface Institute {
  id: string;
  name: string;
  shortName?: string;
  code: string;
  division?: string;
  district?: string;
  address?: string | null;
  website?: string | null;
  logoUrl?: string;
  isActive?: boolean;
  studentCount?: number;
  teacherCount?: number;
  departments?: Array<{
    id: string;
    name: string;
    code: string;
  }>;
  createdAt?: string;
  updatedAt?: string;
}

export interface QueryInstitutesParams {
  page?: number;
  limit?: number;
  search?: string;
  division?: string;
  district?: string;
  isActive?: boolean;
}
