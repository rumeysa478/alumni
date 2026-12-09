export interface UserModelUser {
  id: number;
  email: string;
  role: string;
  first_name?: string;
  last_name?: string;
  full_name?: string;
  fullName?: string;
  department?: string;
  graduation_year?: number;
  graduationYear?: number;
  student_number?: string;
  studentNumber?: string;
  is_verified?: boolean;
  isVerified?: boolean;
  is_active?: boolean;
  isActive?: boolean;
  password?: string;
  password_hash?: string;
  reset_password_token?: string | null;
  resetPasswordToken?: string | null;
  reset_password_expires?: string | null;
  resetPasswordExpires?: string | null;
  cv_url?: string | null;
  cvUrl?: string | null;
  avatar_url?: string | null;
  avatarUrl?: string | null;
  bio?: string | null;
  skills?: string[];
  educations?: any[];
  experiences?: any[];
}

export declare class UserModel {
  inMemoryUsers: UserModelUser[];
  getAll(): Promise<UserModelUser[]>;
  getById(id: number | string): Promise<UserModelUser | null>;
  getByEmail(email: string): Promise<UserModelUser | null>;
  getByResetToken(token: string): Promise<UserModelUser | null>;
  create(userData: any): Promise<UserModelUser>;
  patch(id: number | string, partialData: any): Promise<UserModelUser | null>;
}

declare const userModel: UserModel;
export default userModel;
